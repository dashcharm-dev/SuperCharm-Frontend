import hashlib
import os
from pathlib import Path

import numpy as np

CACHE_DIR = Path(__file__).resolve().parent.parent / '.runtime.local' / 'tensor-cache'
MAX_BYTES = 512 * 1024 * 1024
_writes = 0


def _model_signature(model_path):
    path = Path(model_path)
    stat = path.stat()
    return f'{path.resolve()}|{stat.st_size}|{stat.st_mtime_ns}'


def _cache_key(model_path, output_names, feed):
    digest = hashlib.sha256()
    digest.update(b'tensor-cache-v1\0')
    digest.update(_model_signature(model_path).encode('utf-8'))
    digest.update(b'\0outputs\0')
    for name in output_names:
        digest.update(str(name).encode('utf-8'))
        digest.update(b'\0')
    for name in sorted(feed):
        value = np.asarray(feed[name])
        contiguous = np.ascontiguousarray(value)
        digest.update(str(name).encode('utf-8'))
        digest.update(b'\0')
        digest.update(str(contiguous.dtype).encode('utf-8'))
        digest.update(b'\0')
        digest.update(str(contiguous.shape).encode('utf-8'))
        digest.update(b'\0')
        digest.update(contiguous.tobytes(order='C'))
        digest.update(b'\0')
    return digest.hexdigest()


def _load(digest):
    path = CACHE_DIR / f'{digest}.npz'
    if not path.is_file():
        return None
    try:
        with np.load(path) as data:
            keys = sorted(data.files, key=lambda name: int(name.split('_')[-1]))
            return [np.array(data[name]) for name in keys]
    except Exception:
        try:
            path.unlink(missing_ok=True)
        except OSError:
            pass
        return None


def _prune():
    try:
        files = []
        total = 0
        for item in CACHE_DIR.iterdir():
            if not item.name.endswith('.npz'):
                continue
            stat = item.stat()
            files.append((item, stat.st_size, stat.st_mtime))
            total += stat.st_size
        if total <= MAX_BYTES:
            return
        files.sort(key=lambda entry: entry[2])
        target = MAX_BYTES * 0.8
        for item, size, _ in files:
            if total <= target:
                break
            item.unlink(missing_ok=True)
            total -= size
    except OSError:
        pass


def _save(digest, outputs):
    global _writes
    try:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        target = CACHE_DIR / f'{digest}.npz'
        temp = CACHE_DIR / f'{digest}.{os.getpid()}.{os.urandom(4).hex()}.tmp.npz'
        with open(temp, 'wb') as handle:
            np.savez(handle, **{f'out_{index}': np.asarray(value) for index, value in enumerate(outputs)})
        os.replace(temp, target)
        _writes += 1
        if _writes % 16 == 0:
            _prune()
    except OSError:
        pass


def run_cached(session, model_path, output_names, feed, validate=None):
    names = list(output_names) if output_names is not None else [item.name for item in session.get_outputs()]
    digest = _cache_key(model_path, names, feed)
    cached = _load(digest)
    if cached is not None and len(cached) == len(names):
        if validate is None or validate(cached):
            return cached
        try:
            (CACHE_DIR / f'{digest}.npz').unlink(missing_ok=True)
        except OSError:
            pass
    outputs = session.run(names, feed)
    if validate is not None and not validate(outputs):
        raise ValueError('invalid inference output')
    _save(digest, outputs)
    return outputs
