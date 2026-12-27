"""Inspect DiffSinger ONNX channel names without loading weights or starting ORT."""
import mmap

# Fallback conditioning for channels required by the acoustic graph.
DEFAULTS = {'energy': -12., 'breathiness': -35., 'voicing': -12., 'tension': 0.}


def _varint(data, pos, end):
    value = 0
    for shift in range(0, 64, 7):
        if pos >= end:
            break
        byte = data[pos]
        pos += 1
        value |= (byte & 127) << shift
        if byte < 128:
            return value, pos
    raise ValueError('invalid protobuf integer')


def _messages(data, pos, end, field):
    # Skip protobuf payloads (notably TensorProto.raw_data) by length.
    while pos < end:
        tag, pos = _varint(data, pos, end)
        wire = tag & 7
        if wire == 0:
            _, pos = _varint(data, pos, end)
        elif wire in (1, 5):
            pos += 8 if wire == 1 else 4
        elif wire == 2:
            size, pos = _varint(data, pos, end)
            if pos + size > end:
                raise ValueError('truncated protobuf field')
            if tag >> 3 == field:
                yield pos, pos + size
            pos += size
        else:
            raise ValueError('unsupported protobuf wire type')
        if pos > end:
            raise ValueError('truncated protobuf')


def io_names(path, outputs=False):
    """None means unreadable metadata. Runtime session descriptors remain authoritative."""
    try:
        with path.open('rb') as file, mmap.mmap(file.fileno(), 0, access=mmap.ACCESS_READ) as data:
            # ModelProto.graph -> GraphProto.input/output -> ValueInfoProto.name
            graph = next(_messages(data, 0, len(data), 7))
            names = set()
            for start, end in _messages(data, *graph, 12 if outputs else 11):
                a, b = next(_messages(data, start, end, 1))
                if b - a > 4096:
                    return None
                names.add(data[a:b].decode('utf8'))
            return names
    except (OSError, ValueError, OverflowError, StopIteration):
        return None


def capabilities(model, pair):
    if not pair:
        return []
    inputs = io_names(model)
    if inputs is not None and not inputs.intersection(DEFAULTS):
        return []
    outputs = io_names(pair[1], outputs=True)
    if inputs is None or outputs is None:
        return None
    return [name for name in DEFAULTS if name in inputs and name + '_pred' in outputs]
