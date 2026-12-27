"""List inference devices in the same order OpenUtau/DirectML indexes them."""
import ctypes
from ctypes import wintypes
import json
import os
import subprocess
import sys
import uuid


class GUID(ctypes.Structure):
    _fields_ = [
        ('Data1', wintypes.DWORD),
        ('Data2', wintypes.WORD),
        ('Data3', wintypes.WORD),
        ('Data4', ctypes.c_ubyte * 8),
    ]


class LUID(ctypes.Structure):
    _fields_ = [('LowPart', wintypes.DWORD), ('HighPart', wintypes.LONG)]


class DXGI_ADAPTER_DESC1(ctypes.Structure):
    _fields_ = [
        ('Description', wintypes.WCHAR * 128),
        ('VendorId', wintypes.UINT),
        ('DeviceId', wintypes.UINT),
        ('SubSysId', wintypes.UINT),
        ('Revision', wintypes.UINT),
        ('DedicatedVideoMemory', ctypes.c_size_t),
        ('DedicatedSystemMemory', ctypes.c_size_t),
        ('SharedSystemMemory', ctypes.c_size_t),
        ('AdapterLuid', LUID),
        ('Flags', wintypes.UINT),
    ]


def _guid(text):
    value = uuid.UUID(text)
    raw = value.bytes_le
    return GUID.from_buffer_copy(raw)


def _method(vtable, index, result_type, *arg_types):
    address = ctypes.cast(vtable, ctypes.POINTER(ctypes.c_void_p))[index]
    return ctypes.WINFUNCTYPE(result_type, ctypes.c_void_p, *arg_types)(address)


def directml_devices():
    if sys.platform != 'win32':
        return []
    try:
        dxgi = ctypes.WinDLL('dxgi')
        create = dxgi.CreateDXGIFactory1
        create.restype = ctypes.c_long
        create.argtypes = [ctypes.POINTER(GUID), ctypes.POINTER(ctypes.c_void_p)]
        iid = _guid('770aae78-f26f-4dba-a829-253c83d1b387')
        factory = ctypes.c_void_p()
        if create(ctypes.byref(iid), ctypes.byref(factory)) != 0 or not factory.value:
            return []
        factory_vtable = ctypes.cast(factory, ctypes.POINTER(ctypes.c_void_p)).contents.value
        enum_adapters = _method(factory_vtable, 12, ctypes.c_long, ctypes.c_uint, ctypes.POINTER(ctypes.c_void_p))
        release_factory = _method(factory_vtable, 2, ctypes.c_ulong)
        devices = []
        try:
            for index in range(16):
                adapter = ctypes.c_void_p()
                if enum_adapters(factory, index, ctypes.byref(adapter)) != 0 or not adapter.value:
                    break
                try:
                    adapter_vtable = ctypes.cast(adapter, ctypes.POINTER(ctypes.c_void_p)).contents.value
                    get_desc = _method(adapter_vtable, 10, ctypes.c_long, ctypes.POINTER(DXGI_ADAPTER_DESC1))
                    desc = DXGI_ADAPTER_DESC1()
                    if get_desc(adapter, ctypes.byref(desc)) == 0:
                        name = desc.Description
                        lower = name.lower()
                        if 'basic render' not in lower and 'basic display' not in lower:
                            devices.append({'id': index, 'name': name})
                finally:
                    adapter_vtable = ctypes.cast(adapter, ctypes.POINTER(ctypes.c_void_p)).contents.value
                    _method(adapter_vtable, 2, ctypes.c_ulong)(adapter)
        finally:
            release_factory(factory)
        return devices
    except Exception:
        return []


def cuda_devices():
    try:
        options = {'capture_output': True, 'text': True, 'timeout': 4}
        if sys.platform == 'win32':
            options['creationflags'] = subprocess.CREATE_NO_WINDOW
        result = subprocess.run(
            ['nvidia-smi', '--query-gpu=index,name', '--format=csv,noheader'],
            **options,
        )
        if result.returncode != 0:
            return []
        devices = []
        for line in result.stdout.splitlines():
            parts = [part.strip() for part in line.split(',', 1)]
            if len(parts) == 2 and parts[0].isdigit():
                devices.append({'id': int(parts[0]), 'name': parts[1]})
        return devices
    except Exception:
        return []


def main():
    payload = {
        'directml': directml_devices(),
        'cuda': cuda_devices(),
        'cpu_count': os.cpu_count() or 1,
    }
    print(json.dumps(payload))


if __name__ == '__main__':
    main()
