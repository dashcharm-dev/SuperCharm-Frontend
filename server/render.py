"""Standalone CPU singing renderer. Receives a trusted bank location and note timings."""
from functools import lru_cache
import io
import json
import math
from pathlib import Path
import re
import sys

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from pypinyin import lazy_pinyin
from voicebanks import load

RATE = 16000


def syllable(text):
    if not text.strip():
        raise ValueError('Empty lyric')
    value = ''.join(lazy_pinyin(text.strip())).lower().replace('ü', 'v')
    return re.sub(r'[1-5]$', '', value)


def phones(text, vocab):
    if text.strip() and all(p in vocab for p in text.split()):
        return text.split()
    word = syllable(text)
    if word in vocab:
        return [word]
    match = re.fullmatch(r'(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])(.+)', word)
    if match:
        head, tail = match.groups()
        if head in 'jqxy' and tail.startswith('u'):
            tail = 'v' + tail[1:]
        if tail == 'i' and head in ('z', 'c', 's', 'zh', 'ch', 'sh', 'r'):
            tail = 'i0' if head in ('z', 'c', 's') else 'ir'
        if head in vocab and tail in vocab:
            return [head, tail]
    raise ValueError('No phonemes for ' + text)


def select_sample(bank, text, midi):
    key = round(midi)
    pitch = 'C C# D D# E F F# G G# A A# B'.split()[key % 12] + str(key // 12 - 1)
    affixes = []
    for sub in bank['subbanks']:
        for span in sub.get('tone_ranges') or ['C0-B9']:
            def number(p):
                return (int(p[-1]) + 1) * 12 + 'C C# D D# E F F# G G# A A# B'.split().index(p[:-1])
            bounds = span.split('-')
            if number(bounds[0]) <= key <= number(bounds[-1]):
                affixes.append((sub.get('prefix') or '', sub.get('suffix') or ''))
    affixes.extend(bank['maps'].get(pitch, []))
    word = syllable(text)
    for left, right in affixes + [('', '')]:
        for value in (text, word, '- ' + word, word.capitalize()):
            sample = bank['aliases'].get(left + value + right)
            if sample:
                return sample
    raise ValueError('Missing oto alias / 缺少采样别名 ' + word)


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def pitch_curve(notes, times):
    result = np.zeros(len(times))
    for note in notes:
        a, b, midi = note
        result[(times >= a) & (times < b)] = hz(midi)
    return result


def classic(bank, notes, pitches, length):
    import pyworld as world
    output = np.zeros(length)
    for start, end, midi, text in notes:
        path, timing = select_sample(bank, text, midi)
        offset, consonant, cutoff, pre, overlap = np.array(timing) / 1000
        samples, rate = sf.read(path, always_2d=True)
        stop = len(samples) - round(cutoff * rate) if cutoff >= 0 else round((offset - cutoff) * rate)
        x = samples[max(0, round(offset * rate)):max(stop, 0)].mean(axis=1)
        if len(x) < rate * .015:
            raise ValueError('Short sample ' + path.name)
        # Preserve the onset and stretch the sustained part in WORLD frame space.
        f0, grid = world.dio(x, rate, f0_floor=60, f0_ceil=1100)
        f0 = world.stonemask(x, f0, grid, rate)
        spec = world.cheaptrick(x, f0, grid, rate)
        noise = world.d4c(x, f0, grid, rate)
        lead = min(max(pre, 0), .25, start)
        origin = start - lead
        span = end - origin
        fixed = max(0, min(consonant, grid[-1] * .85, span * .8))
        t = np.arange(0, span + .005, .005)
        pos = np.interp(t, [0, fixed, span], [max(0, pre - lead), fixed, grid[-1]])
        idx = np.minimum(np.round(pos / .005).astype(int), len(grid) - 1)
        target = pitch_curve(pitches, origin + t)
        target[target == 0] = hz(midi)
        target[f0[idx] == 0] = 0
        wave = world.synthesize(target, spec[idx], noise[idx], rate)
        wave = resample_poly(wave, RATE, rate)[:round(span * RATE)]
        fade = min(len(wave) // 2, round(RATE * max(.008, min(overlap, lead))))
        if fade:
            wave[:fade] *= np.linspace(0, 1, fade)
            wave[-fade:] *= np.linspace(1, 0, fade)
        a = round(origin * RATE)
        dest = output[a:a + len(wave)]
        dest += wave[:len(dest)]
    return output


def options():
    from voicebanks import read_yaml
    path = Path(__file__).resolve().parent.parent / 'config.yaml'
    return read_yaml(path).get('onnx') or {}


@lru_cache(maxsize=1)
def runtime():
    cfg = options()
    local = Path(__file__).resolve().parent.parent / '.runtime.local'
    if local.is_dir() and cfg.get('provider', 'auto').lower() in ('auto', 'directml'):
        sys.path.insert(0, str(local))
    import onnxruntime as ort
    return ort, cfg


def session(file, cpu=False):
    ort, cfg = runtime()
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 4
    opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_DISABLE_ALL
    providers = ['CPUExecutionProvider']
    requested = cfg.get('provider', 'auto').lower()
    for name, provider in [('cuda', 'CUDAExecutionProvider'), ('directml', 'DmlExecutionProvider')]:
        if not cpu and requested in ('auto', name) and provider in ort.get_available_providers():
            providers.insert(0, (provider, {'device_id': int(cfg.get('device_id', 0))}))
            if name == 'directml':
                opts.enable_mem_pattern = False
                opts.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
            break
    try:
        result = ort.InferenceSession(str(file), opts, providers=providers)
    except Exception:
        if len(providers) == 1:
            raise
        return session(file, True)
    print(file.name, result.get_providers()[0], file=sys.stderr, flush=True)
    return result


@lru_cache(maxsize=3)
def auxiliary_models(encoder, predictor):
    return session(encoder, True), session(predictor, True)


def allocate(words, pair, frame):
    # word_div groups phonemes by syllable. Keep every word boundary on the score.
    counts = [len(seq) for seq, _, _ in words]
    predicted = None
    if pair:
        encoder, predictor, vocab, unit = pair
        try:
            enc, dur = auxiliary_models(encoder, predictor)
            tokens = [vocab[p] for seq, _, _ in words for p in seq]
            word_dur = [max(1, round(n * frame / unit)) for _, n, _ in words]
            midi = [round(m) for seq, _, m in words for _ in seq]
            features = enc.run(None, dict(tokens=np.array([tokens], np.int64),
                word_div=np.array([counts], np.int64), word_dur=np.array([word_dur], np.int64)))
            inputs = dict(zip([i.name for i in enc.get_outputs()], features))
            inputs['ph_midi'] = np.array([midi], np.int64)
            predicted = dur.run(None, inputs)[0].reshape(-1)
            if len(predicted) != len(tokens) or not np.isfinite(predicted).all():
                raise ValueError('invalid predicted durations')
        except Exception as exc:
            print('Duration fallback:', exc, file=sys.stderr)
            predicted = None
    offset = 0
    durations = []
    for seq, n, _ in words:
        size = len(seq)
        if size == 1:
            durations.append(n)
        elif predicted is not None:
            weights = np.maximum(predicted[offset:offset + size], .001)
            cuts = np.rint(np.cumsum(weights) / weights.sum() * (n - size)).astype(int)
            durations.extend((1 + np.diff(np.r_[0, cuts])).tolist())
        else:
            # Fricatives and aspirated initials take longer than stops.
            onset = .105 if seq[0] in ('sh','ch','s','x','f','h','q','t','p','k','c') else .065
            count = max(1, min(round(onset / frame), n // size))
            durations.extend([count] * (size - 1) + [n - count * (size - 1)])
        offset += size
    return durations


@lru_cache(maxsize=1)
def models(acoustic, vocoder, cpu=False):
    return session(acoustic, cpu), session(vocoder, cpu)


def diffuse(bank, notes, pitches, length):
    acoustic, vocoder = models(bank['model'], bank['vocoder'])
    try:
        return synthesize_groups(bank, notes, pitches, length, acoustic, vocoder)
    except (ValueError, KeyError):
        raise
    except Exception as exc:
        if all(m.get_providers() == ['CPUExecutionProvider'] for m in (acoustic, vocoder)):
            raise
        print('GPU inference failed, retrying on CPU:', exc, file=sys.stderr)
        cpu = models(bank['model'], bank['vocoder'], True)
        return synthesize_groups(bank, notes, pitches, length, *cpu)


def predict(pair, words, durations, frame, midi, variance=False):
    encoder, predictor, vocab, unit = pair
    if not math.isclose(frame, unit):
        raise ValueError('auxiliary model frame rate differs from acoustic model')
    enc, model = auxiliary_models(encoder, predictor)
    tokens = [vocab[p] for seq, _, _ in words for p in seq]
    counts = [len(seq) for seq, _, _ in words]
    lengths = [n for _, n, _ in words]
    features = enc.run(['encoder_out'], dict(tokens=np.array([tokens], np.int64),
        word_div=np.array([counts], np.int64), word_dur=np.array([lengths], np.int64)))
    inputs = dict(encoder_out=features[0], ph_dur=np.array([durations], np.int64),
                  pitch=midi, steps=np.array(12, np.int64), speedup=np.array(10, np.int64))
    if variance:
        inputs.update(energy=np.full_like(midi, -12), breathiness=np.full_like(midi, -35),
                      retake=np.ones((*midi.shape, 2), bool))
    else:
        # A tied syllable can contain several different written pitches.
        cuts = np.flatnonzero(np.diff(midi[0])) + 1
        starts = np.unique(np.r_[0, cuts, np.cumsum(lengths)[:-1]])
        inputs.update(note_midi=midi[:, starts], note_dur=np.diff(np.r_[starts, midi.size])[None].astype(np.int64),
                      expr=np.ones_like(midi), retake=np.ones_like(midi, bool))
    feed = {}
    for item in model.get_inputs():
        value = inputs[item.name]
        feed[item.name] = value.reshape(1) if not value.ndim and item.shape == [1] else value
    names = ['energy_pred', 'breathiness_pred'] if variance else ['pitch_pred']
    out = model.run(names, feed)
    if any(v.shape != midi.shape or not np.isfinite(v).all() for v in out):
        raise ValueError('invalid predictor output')
    return out


def tune_pitch(score, curve, words, strength):
    # Remove drift within each note without flattening slides and vibrato.
    boundaries = np.cumsum([n for _, n, _ in words])
    cuts = np.unique(np.r_[0, boundaries, np.flatnonzero(np.diff(score[0])) + 1])
    residual = curve - score
    for start, end in zip(cuts, cuts[1:]):
        section = residual[0, start:end]
        section -= np.median(section)
    residual = np.clip(residual, -1.5, 1.5)
    smoothed = np.convolve(np.pad(residual[0], 1, mode='edge'), [.25, .5, .25], 'valid')
    return score + np.float32(strength) * smoothed.astype(np.float32)[None]


def expression(bank, words, durations, frame, f0, config):
    energy, breath = np.full_like(f0, -12), np.full_like(f0, -35)
    voiced = f0 > 0
    # Supply adjacent note values for silence tokens, then restore the rest mask.
    score = np.repeat([m for _, _, m in words], [n for _, n, _ in words]).astype(np.float32)[None]
    score[voiced] = 69 + 12 * np.log2(f0[voiced] / 440)
    midi = score
    if bank['pitch'] and config.get('use_pitch', True) and config.get('pitch_strength', .65) != 0:
        try:
            curve, = predict(bank['pitch'], words, durations, frame, score)
            strength = float(np.clip(config.get('pitch_strength', .65), 0, 1))
            if not np.isfinite(strength):
                raise ValueError('invalid pitch strength')
            midi = tune_pitch(score, curve, words, strength)
            f0 = np.where(voiced, 440 * np.exp2((midi - 69) / 12), 0).astype(np.float32)
        except Exception as exc:
            print('Pitch fallback:', exc, file=sys.stderr)
    if bank['variance'] and config.get('use_variance', True):
        try:
            energy, breath = predict(bank['variance'], words, durations, frame, midi, True)
        except Exception as exc:
            print('Variance fallback:', exc, file=sys.stderr)
    return f0, energy, breath


def synthesize_groups(bank, notes, pitches, length, acoustic, vocoder):
    settings, vocab = bank['settings'], bank['vocab']
    rate = int(settings['sample_rate'])
    frame = int(settings['hop_size']) / rate
    output = np.zeros(length)
    # Bound model memory and avoid generating long stretches of silence.
    groups = []
    for note in notes:
        if not groups or note[0] - groups[-1][-1][1] > .25 or note[1] - groups[-1][0][0] > 15:
            groups.append([])
        groups[-1].append(note)
    for group in groups:
        origin = group[0][0] - 8 * frame
        words = []

        cursor = 0
        for start, end, midi, text in group:
            seq = phones(text, vocab)
            a = max(cursor, round((start - origin) / frame))
            b = max(a + len(seq), round((end - origin) / frame))
            if a > cursor:
                words.append((['SP'], a - cursor, midi))
            words.append((seq, b - a, midi))
            cursor = b
        words.append((['SP'], 8, group[-1][2]))
        tokens = [vocab[p] for seq, _, _ in words for p in seq]
        durations = allocate(words, bank['duration'] if runtime()[1].get('use_duration', True) else None, frame)
        times = origin + np.arange(cursor + 8) * frame
        f0 = pitch_curve(pitches, times).astype(np.float32)[None, :]
        f0, energy, breath = expression(bank, words, durations, frame, f0, runtime()[1])
        depth = bank['cfg'].get('max_depth') or 1000
        inputs = dict(tokens=np.array([tokens], np.int64), durations=np.array([durations], np.int64),
                      f0=f0, gender=f0 * 0, velocity=np.ones_like(f0), energy=energy,
                      breathiness=breath, steps=np.array(12, np.int64),
                      speedup=np.array(10, np.int64))
        for item in acoustic.get_inputs():
            if item.name == 'depth':
                inputs['depth'] = np.array(depth, np.float32 if item.type == 'tensor(float)' else np.int64)
        mel = acoustic.run(None, {i.name: inputs[i.name] for i in acoustic.get_inputs()})[0]
        wave = vocoder.run(None, {'mel': mel, 'f0': f0})[0].reshape(-1)
        audio = resample_poly(wave, RATE, rate)
        a = round(group[0][0] * RATE)
        b = round(group[-1][1] * RATE)
        trim = round(8 * frame * RATE)
        clip = audio[trim:trim + b - a]
        fade = min(80, len(clip) // 2)
        if fade:
            clip[:fade] *= np.linspace(0, 1, fade)
            clip[-fade:] *= np.linspace(1, 0, fade)
        output[a:a + len(clip)] += clip
    return output


@lru_cache(maxsize=1)
def cached_bank(root, deps):
    return load(root, deps)


def render(root, deps, request):
    duration = float(request['total_seconds'])
    if not 0 < duration <= 900 or not 0 < len(request['notes']) <= 4000:
        raise ValueError('Invalid duration or note count')

    def timing(n):
        a, b, midi = map(float, (n['start_seconds'], n['end_seconds'], n['midi']))
        if not (0 <= a < b <= duration + .001 and 0 <= midi <= 127):
            raise ValueError('Invalid note timing or pitch')
        return a, min(b, duration), midi

    notes = sorted((*timing(n), n['lyric'].strip()) for n in request['notes'])
    if any(a >= b or not text or b - a > 60 for a, b, _, text in notes):
        raise ValueError('Invalid or excessively long syllable')
    pitches = [timing(n) for n in request.get('pitch_notes') or request['notes']]
    summary, bank = cached_bank(root, deps)
    engine = classic if summary['kind'] == 'classic' else diffuse
    wave = engine(bank, notes, pitches, math.ceil(duration * RATE))
    peak = np.max(np.abs(wave))
    if not np.isfinite(peak) or peak < 1e-7:
        raise ValueError('Empty or invalid audio')
    buf = io.BytesIO()
    sf.write(buf, wave * (.82 / peak), RATE, subtype='PCM_16', format='WAV')
    return buf.getvalue()


def worker(root, deps):
    # Requests are serialized by Node. A signed length frames PCM or UTF-8 errors.
    import struct
    for line in sys.stdin.buffer:
        try:
            data = render(root, deps, json.loads(line))
            size = len(data)
        except Exception as exc:
            data = (str(exc) or type(exc).__name__).encode('utf8')
            size = -len(data)
        sys.stdout.buffer.write(struct.pack('<i', size))
        sys.stdout.buffer.write(data)
        sys.stdout.buffer.flush()


if __name__ == '__main__':
    if sys.argv[1] == '--worker':
        worker(Path(sys.argv[2]), Path(sys.argv[3]))
        sys.exit(0)
    try:
        sys.stdout.buffer.write(render(Path(sys.argv[1]), Path(sys.argv[2]), json.load(sys.stdin)))
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)
