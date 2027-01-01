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


def run_cached(session, model_path, output_names, feed, validate=None, *, allow_partial=False):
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
        if allow_partial:
            # The caller validates each channel. Never cache a partial result.
            return outputs
        raise ValueError('invalid inference output')
    _save(digest, outputs)
    return outputs


def phrase_key(bank, config, words, f0, performed, samples, edits=None):
    """Key unnormalized audio in model frames, independent of timeline placement."""
    symbols = [phone for seq, _, _ in words for phone in seq]
    models = [_model_signature(bank['vocoder'])]
    for role in ('duration', 'pitch', 'variance'):
        pair = bank.get(role)
        if pair and config.get('use_' + role, True):
            enc, pred, vocab, unit = pair
            models.append((role, _model_signature(enc), _model_signature(pred),
                           [vocab.get(p) for p in symbols], unit))
    meta = (edits, models, bank['settings']['sample_rate'], bank['settings']['hop_size'],
            bank['cfg'].get('max_depth'), samples, words,
            [bank['vocab'][p] for p in symbols],
            [bank.get('phone_types', {}).get(p) for p in symbols],
            {k: config.get(k) for k in ('steps', 'pitch_steps', 'variance_steps', 'depth', 'pitch_strength', 'use_duration',
                                         'use_pitch', 'use_variance', 'limit_onsets', 'stabilize_vowels')})
    feed = {'f0': f0}
    if performed is not None:
        feed['performed'] = performed
    return _cache_key(bank['model'], ['phrase-native-v4', repr(meta)], feed)


def load_phrase(key, samples, with_durations=False):
    cached = _load(key)
    if cached and len(cached) in (1, 2):
        clip = cached[0]
        if clip.shape == (samples,) and clip.dtype == np.float32 and np.isfinite(clip).all():
            if with_durations:
                return (clip, cached[1].tolist()) if len(cached) == 2 else None
            return clip
    return None


def save_phrase(key, clip, durations=None):
    _save(key, [clip] if durations is None else [clip, np.asarray(durations, np.int64)])
