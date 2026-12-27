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


def session(file):
    import onnxruntime as ort
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 4
    # Several legacy ONNX exports crash ORT's graph optimizer during session creation.
    opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_DISABLE_ALL
    return ort.InferenceSession(str(file), opts, providers=['CPUExecutionProvider'])


@lru_cache(maxsize=1)
def models(acoustic, vocoder):
    return session(acoustic), session(vocoder)


def diffuse(bank, notes, pitches, length):
    acoustic, vocoder = models(bank['model'], bank['vocoder'])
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
        tokens, durations = [], []

        def add(phone, count):
            if count > 0:
                tokens.append(vocab[phone])
                durations.append(count)

        cursor = 0
        for start, end, midi, text in group:
            seq = phones(text, vocab)
            a = max(cursor, round((start - origin) / frame))
            b = max(a + len(seq), round((end - origin) / frame))
            add('SP', a - cursor)
            onset = max(1, min(6, (b - a) // len(seq)))
            for phone in seq[:-1]:
                add(phone, onset)
            add(seq[-1], b - a - onset * (len(seq) - 1))
            cursor = b
        add('SP', 8)
        times = origin + np.arange(cursor + 8) * frame
        f0 = pitch_curve(pitches, times).astype(np.float32)[None, :]
        depth = bank['cfg'].get('max_depth') or 1000
        inputs = dict(tokens=np.array([tokens], np.int64), durations=np.array([durations], np.int64),
                      f0=f0, gender=f0 * 0, velocity=np.ones_like(f0), energy=f0 * 0 - 12,
                      breathiness=f0 * 0 - 35, steps=np.array(12, np.int64),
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
