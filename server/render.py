"""Standalone CPU singing renderer. Receives a trusted bank location and note timings."""
from functools import lru_cache
import io
import json
import math
import os
from pathlib import Path
import re
import sys
import struct

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from pypinyin import lazy_pinyin
from voicebanks import load, ONSET_TYPES
from ds_variance import DEFAULTS
from tensor_cache import load_phrase, phrase_key, run_cached, save_phrase


def syllable(text):
    if not text.strip():
        raise ValueError('Empty lyric')
    value = ''.join(lazy_pinyin(text.strip())).lower().replace('ü', 'v')
    return re.sub(r'[1-5]$', '', value)


def phones(text, vocab, dictionary=None, language='chinese', reading=''):
    raw = text.strip()
    mandarin = language in ('chinese', 'zh', 'zh-CN', 'mandarin')
    if dictionary:
        keys = [raw, raw.casefold()]
        if reading:
            keys.extend([reading, reading.casefold()])
            if mandarin:
                keys.append(re.sub(r'[1-5]$', '', reading.casefold()))
        if mandarin:
            keys.append(syllable(raw))
        for key in keys:
            if key in dictionary:
                return dictionary[key]
        if raw and all(p in vocab for p in raw.split()):
            return raw.split()
        raise ValueError(f'No dictionary pronunciation for {raw!r}')
    if text.strip() and all(p in vocab for p in text.split()):
        return text.split()
    if not mandarin:
        raise ValueError(f'No dictionary pronunciation for {raw!r}')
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


def apply_curve(f0, times, curve):
    if curve is None:
        return f0
    position = np.clip(times * 200, 0, curve.size - 1)
    left = position.astype(int)
    fraction = position - left
    midi = curve[left] + fraction * (curve[np.minimum(left + 1, curve.size - 1)] - curve[left])
    return np.where(f0 > 0, hz(midi), 0).astype(f0.dtype)


def classic(bank, notes, pitches, duration, curve=None):
    import pyworld as world
    sources = [select_sample(bank, text, midi) for _, _, midi, text in notes]
    output_rate = max(sf.info(path).samplerate for path in {path for path, _ in sources})
    output = np.zeros(math.ceil(duration * output_rate))
    for (start, end, midi, _), (path, timing) in zip(notes, sources):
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
        target = apply_curve(target, origin + t, curve)
        target[f0[idx] == 0] = 0
        wave = world.synthesize(target, spec[idx], noise[idx], rate)
        wave = resample_poly(wave, output_rate, rate)[:round(span * output_rate)]
        fade = min(len(wave) // 2, round(output_rate * max(.008, min(overlap, lead))))
        if fade:
            wave[:fade] *= np.linspace(0, 1, fade)
            wave[-fade:] *= np.linspace(1, 0, fade)
        a = round(origin * output_rate)
        dest = output[a:a + len(wave)]
        dest += wave[:len(dest)]
    return output, output_rate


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


# Set once a GPU provider fails in this worker; later sessions go straight to CPU.
GPU_FAILED = False


class GpuProviderError(RuntimeError):
    """The user selected a GPU provider and it failed; never fall back to CPU silently."""


def gpu_failure_detail(exc):
    text = str(exc).strip()
    if '887A0006' in text or '887A0005' in text:
        return 'GPU device removed (DXGI 887A0006 / Windows TDR timeout)'
    return text or type(exc).__name__


def _tensor_value(graph, name):
    for item in graph.initializer:
        if item.name == name:
            return item
    for node in graph.node:
        if node.op_type == 'Constant' and name in node.output:
            for attr in node.attribute:
                if attr.name == 'value':
                    return attr.t
    return None


def _chunked_cumsum(model):
    # CUDA EP runs CumSum serially over the axis; chunking long resampled axes keeps it parallel.
    from onnx import helper, numpy_helper, TensorProto
    graph = model.graph
    opset = max((item.version for item in model.opset_import if item.domain in ('', 'ai.onnx')), default=0)
    if opset < 13:
        return None
    producers = {out: node for node in graph.node for out in node.output}
    targets = []
    for node in graph.node:
        if node.op_type != 'CumSum' or len(node.input) < 2:
            continue
        axis = _tensor_value(graph, node.input[1])
        if axis is None:
            continue
        axes = numpy_helper.to_array(axis).reshape(-1).tolist()
        if axes != [1]:
            continue
        cursor = node.input[0]
        resize = None
        for _ in range(8):
            parent = producers.get(cursor)
            if parent is None:
                break
            if parent.op_type == 'Resize':
                resize = parent
                break
            cursor = parent.input[0] if parent.input else ''
        if resize is None:
            continue
        chunk = 512
        if len(resize.input) > 2:
            scales = _tensor_value(graph, resize.input[2])
            if scales is not None:
                values = numpy_helper.to_array(scales).reshape(-1).tolist()
                factors = [int(round(v)) for v in values if v > 1]
                if factors and float(factors[-1]) == max(values):
                    chunk = factors[-1]
        if chunk < 2:
            continue
        targets.append((node, chunk))
    if not targets:
        return None
    nodes = []
    for index, (node, chunk) in enumerate(targets):
        base = node.name or ('cumsum_%d' % index)
        p = base + '_chunk'
        graph.initializer.extend([
            numpy_helper.from_array(np.array([0], np.int64), p + '_ax0'),
            numpy_helper.from_array(np.array([1], np.int64), p + '_ax1'),
            numpy_helper.from_array(np.array([2], np.int64), p + '_ax2'),
            numpy_helper.from_array(np.array(chunk, np.int64), p + '_chunk'),
            numpy_helper.from_array(np.array([-1], np.int64), p + '_last'),
            numpy_helper.from_array(np.array([2147483647], np.int64), p + '_end'),
            numpy_helper.from_array(np.array([1], np.int64), p + '_lead'),
        ])
        new = [
            helper.make_node('Shape', [node.input[0]], [p + '_shape']),
            helper.make_node('Gather', [p + '_shape', p + '_ax1'], [p + '_h'], axis=0),
            helper.make_node('Gather', [p + '_shape', p + '_ax2'], [p + '_c'], axis=0),
            helper.make_node('Div', [p + '_h', p + '_chunk'], [p + '_parts']),
            helper.make_node('Unsqueeze', [p + '_chunk', p + '_ax0'], [p + '_step']),
            helper.make_node('Concat', [p + '_lead', p + '_parts', p + '_step', p + '_c'], [p + '_pattern'], axis=0),
            helper.make_node('Reshape', [node.input[0], p + '_pattern'], [p + '_folded']),
            helper.make_node('CumSum', [p + '_folded', p + '_ax2'], [p + '_local']),
            helper.make_node('Slice', [p + '_local', p + '_last', p + '_end', p + '_ax2'], [p + '_tail']),
            helper.make_node('Squeeze', [p + '_tail', p + '_ax2'], [p + '_sums']),
            helper.make_node('CumSum', [p + '_sums', p + '_ax1'], [p + '_inclusive']),
            helper.make_node('Sub', [p + '_inclusive', p + '_sums'], [p + '_offsets']),
            helper.make_node('Unsqueeze', [p + '_offsets', p + '_ax2'], [p + '_lifted']),
            helper.make_node('Add', [p + '_local', p + '_lifted'], [p + '_staged']),
            helper.make_node('Reshape', [p + '_staged', p + '_shape'], [node.output[0]]),
        ]
        for position, item in enumerate(new):
            item.name = '%s_node_%d' % (p, position)
        nodes.extend(new)
    rebuilt = []
    replacements = {id(node): True for node, _ in targets}
    for node in graph.node:
        if id(node) in replacements:
            rebuilt.extend(nodes[:15])
            for item in nodes[:15]:
                nodes.remove(item)
        else:
            rebuilt.append(node)
    del graph.node[:]
    graph.node.extend(rebuilt)
    return model


@lru_cache(maxsize=4)
def cuda_model_bytes(file):
    try:
        import onnx
        model = onnx.load(str(file))
        if _chunked_cumsum(model) is None:
            return None
        return model.SerializeToString()
    except Exception as exc:
        print('CUDA graph patch skipped:', file.name, exc, file=sys.stderr, flush=True)
        return None


PROVIDER_ALIASES = {
    'cpu': 'cpu',
    'cpuexecutionprovider': 'cpu',
    'cuda': 'cuda',
    'cudaexecutionprovider': 'cuda',
    'directml': 'directml',
    'dml': 'directml',
    'dmlexecutionprovider': 'directml',
}


def normalize_provider(value):
    key = str(value or 'auto').strip().lower().replace(' ', '')
    if key in ('auto', 'gpu'):
        return key
    return PROVIDER_ALIASES.get(key, 'auto')


def provider_plan(role='acoustic'):
    cfg = options()
    requested = normalize_provider(cfg.get('provider', 'auto'))
    roles = cfg.get('roles') if isinstance(cfg.get('roles'), dict) else {}
    choice = normalize_provider(roles.get(role, 'auto'))
    strict = requested in ('cuda', 'directml')
    if choice == 'auto':
        if requested == 'cpu':
            return 'cpu', False
        # DirectML's watchdog can silently corrupt long single-kernel models; keep
        # the small duration and long vocoder passes on CPU unless overridden.
        if requested == 'directml' and role in ('duration', 'vocoder'):
            return 'cpu', False
        return requested, strict
    if choice == 'gpu':
        return (requested if requested in ('cuda', 'directml') else 'auto'), strict
    return choice, choice in ('cuda', 'directml')


def role_target(role='acoustic', cpu=False):
    global GPU_FAILED
    if cpu:
        return 'cpu', 0, False
    ort, cfg = runtime()
    requested, strict = provider_plan(role)
    if GPU_FAILED and requested != 'cpu':
        if strict:
            raise GpuProviderError(f'{requested} provider is unavailable after an earlier GPU failure')
        requested = 'cpu'
    available = ort.get_available_providers()
    device = max(0, int(cfg.get('device_id', 0) or 0))
    if requested == 'cpu':
        return 'cpu', 0, False
    if requested == 'auto' and role in ('duration', 'vocoder'):
        if 'CUDAExecutionProvider' not in available and 'DmlExecutionProvider' in available:
            return 'cpu', 0, False
    if requested in ('cuda', 'directml'):
        needed = 'CUDAExecutionProvider' if requested == 'cuda' else 'DmlExecutionProvider'
        if needed not in available:
            raise GpuProviderError(f'{requested} is not available in this runtime: {available}')
        return requested, device, strict
    for name, needed in (('cuda', 'CUDAExecutionProvider'), ('directml', 'DmlExecutionProvider')):
        if needed in available:
            return name, device, strict
    return 'cpu', 0, strict


@lru_cache(maxsize=32)
def _session(path, target, device, strict):
    global GPU_FAILED
    file = Path(path)
    ort, cfg = runtime()
    opts = ort.SessionOptions()
    opts.add_session_config_entry('session.intra_op.allow_spinning', '0')
    cpu_count = os.cpu_count() or 4
    threads = int(cfg.get('threads', 6) or 6)
    opts.intra_op_num_threads = max(1, min(threads, cpu_count))
    opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    providers = ['CPUExecutionProvider']
    if target == 'cuda':
        providers.insert(0, ('CUDAExecutionProvider', {'device_id': device}))
    elif target == 'directml':
        providers.insert(0, ('DmlExecutionProvider', {'device_id': device}))
        opts.enable_mem_pattern = False
        opts.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    else:
        # Full optimizations crash this ORT build on some diffusion graphs under CPU EP.
        opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
    source = file
    if target == 'cuda':
        patched = cuda_model_bytes(file)
        if patched is not None:
            source = patched
    try:
        result = ort.InferenceSession(source if isinstance(source, bytes) else str(file), opts, providers=providers)
    except Exception as exc:
        if target == 'cpu':
            raise
        print('GPU session creation failed:', file.name, repr(exc), file=sys.stderr, flush=True)
        if strict:
            raise GpuProviderError(f'{target} session creation failed for {file.name}: {exc}') from exc
        return _session(path, 'cpu', 0, False)
    if target != 'cpu' and result.get_providers()[0] == 'CPUExecutionProvider':
        message = f'{target} did not provide a GPU session for {file.name}, got {result.get_providers()}'
        print(message, file=sys.stderr, flush=True)
        if strict:
            raise GpuProviderError(message)
        GPU_FAILED = True
        return _session(path, 'cpu', 0, False)
    print(file.name, result.get_providers()[0], file=sys.stderr, flush=True)
    return result


def session(file, cpu=False, role=None):
    if cpu:
        target, device, strict = 'cpu', 0, False
    else:
        target, device, strict = role_target(role or 'acoustic')
    return _session(str(Path(file).resolve()), target, device, strict)


def auxiliary_models(encoder, predictor, cpu=False, role='pitch'):
    return session(encoder, cpu, role), session(predictor, cpu, role)


def limit_onset(seq, lengths, frame, types):
    # Only adjust a predicted consonant-vowel pair identified by the bank.
    if (types and len(seq) == 2 and types.get(seq[1]) == 'vowel'
            and types.get(seq[0]) in ONSET_TYPES):
        total = sum(lengths)
        onset = min(lengths[0], max(1, round(.16 / frame)), total // 2)
        return [onset, total - onset]
    return lengths


def allocate(words, pair, frame, types=None, fallbacks=None):
    global GPU_FAILED
    # word_div groups phonemes by syllable. Keep every word boundary on the score.
    counts = [len(seq) for seq, _, _ in words]
    predicted = None
    if pair:
        encoder, predictor, vocab, unit = pair
        for attempt in range(2):
            try:
                enc, dur = auxiliary_models(encoder, predictor, False, 'duration')
                tokens = [vocab[p] for seq, _, _ in words for p in seq]
                word_dur = [max(1, round(n * frame / unit)) for _, n, _ in words]
                midi = [round(m) for seq, _, m in words for _ in seq]
                features = run_cached(enc, encoder, None, dict(tokens=np.array([tokens], np.int64),
                    word_div=np.array([counts], np.int64), word_dur=np.array([word_dur], np.int64)), validate=finite_tensor)
                inputs = dict(zip([i.name for i in enc.get_outputs()], features))
                inputs['ph_midi'] = np.array([midi], np.int64)
                predicted = run_cached(dur, predictor, None, inputs, validate=finite_tensor)[0].reshape(-1)
                if len(predicted) != len(tokens) or not np.isfinite(predicted).all():
                    raise ValueError('invalid predicted durations')
                break
            except GpuProviderError:
                raise
            except Exception as exc:
                target, _, strict = role_target('duration')
                if target != 'cpu':
                    if strict:
                        detail = gpu_failure_detail(exc)
                        print('GPU duration inference failed:', detail, file=sys.stderr, flush=True)
                        raise GpuProviderError(f'{target} duration inference failed: {detail}') from exc
                    if attempt == 0 and not GPU_FAILED:
                        print('GPU auxiliary inference failed, retrying on CPU:', exc, file=sys.stderr)
                        GPU_FAILED = True
                        continue
                if fallbacks is not None:
                    fallbacks.append('duration')
                print('Duration fallback:', exc, file=sys.stderr)
                predicted = None
                break
    offset = 0
    durations = []
    for seq, n, _ in words:
        size = len(seq)
        if size == 1:
            durations.append(n)
        elif predicted is not None:
            weights = np.maximum(predicted[offset:offset + size], .001)
            cuts = np.rint(np.cumsum(weights) / weights.sum() * (n - size)).astype(int)
            lengths = (1 + np.diff(np.r_[0, cuts])).tolist()
            durations.extend(limit_onset(seq, lengths, frame, types))
        else:
            # Fricatives and aspirated initials take longer than stops.
            onset = .105 if seq[0] in ('sh','ch','s','x','f','h','q','t','p','k','c') else .065
            count = max(1, min(round(onset / frame), n // size))
            durations.extend([count] * (size - 1) + [n - count * (size - 1)])
        offset += size
    return durations


def finite_tensor(outputs):
    for value in outputs:
        array = np.asarray(value)
        if not np.isfinite(array).all() or np.max(np.abs(array), initial=0) > 1e4:
            return False
    return True


def valid_waveform(outputs, rate):
    wave = np.asarray(outputs[0]).reshape(-1)
    if wave.size == 0 or not np.isfinite(wave).all():
        return False
    peak = float(np.max(np.abs(wave)))
    if peak < 1e-4 or peak > 10:
        return False
    spectrum = np.abs(np.fft.rfft(wave)) ** 2
    total = float(spectrum.sum())
    if not np.isfinite(total) or total <= 0:
        return False
    freqs = np.fft.rfftfreq(wave.size, 1 / rate)
    high = float(spectrum[freqs > 4000].sum() / total)
    return not (high > 0.75 and peak < 0.15)


def models(acoustic, vocoder, cpu=False):
    return session(acoustic, cpu, 'acoustic'), session(vocoder, cpu, 'vocoder')


def diffuse(bank, notes, pitches, length, curve=None, config=None):
    global GPU_FAILED
    sessions = None

    def get_models():
        nonlocal sessions
        if sessions is None:
            sessions = models(bank['model'], bank['vocoder'], GPU_FAILED)
        return sessions

    try:
        return synthesize_groups(bank, notes, pitches, length, curve, get_models, config)
    except (ValueError, KeyError):
        raise
    except GpuProviderError:
        raise
    except Exception as exc:
        requested = runtime()[1].get('provider', 'auto').lower()
        gpu_in_use = sessions and any(m.get_providers()[0] != 'CPUExecutionProvider' for m in sessions)
        if requested in ('cuda', 'directml') and gpu_in_use:
            print('GPU inference failed:', exc, file=sys.stderr, flush=True)
            raise GpuProviderError(f'{requested} inference failed: {exc}') from exc
        if not gpu_in_use or GPU_FAILED:
            raise
        print('GPU inference failed, retrying on CPU:', exc, file=sys.stderr)
        GPU_FAILED = True
        sessions = None
        return synthesize_groups(bank, notes, pitches, length, curve, get_models, config)


def legacy_stride(depth, steps):
    # Legacy ONNX graphs iterate Range(0, depth, speedup).
    return max(1, depth // steps)


def diffusion_steps(config, role=None):
    override = config.get(role + '_steps') if role else None
    return max(1, min(100, int(override or config.get('steps') or 12)))


def fixed_stride(steps):
    # Fixed 1000-step legacy graphs require an exact divisor. Stay within the budget.
    count = max(n for n in range(1, steps + 1) if 1000 % n == 0)
    return 1000 // count


class UnsupportedPredictor(ValueError):
    """A graph contract mismatch should not trigger GPU retry or worker shutdown."""


def variance_inputs(model, midi, requested):
    outputs = {item.name for item in model.get_outputs()}
    available = [k for k in DEFAULTS if k + '_pred' in outputs]
    channels = [k for k in available if k in requested]
    if not channels:
        return {}, []
    specs = {item.name: item for item in model.get_inputs()}
    inputs = {k: np.full_like(midi, v) for k, v in DEFAULTS.items() if k in specs}
    if 'retake' in specs:
        shape = specs['retake'].shape
        # The mask covers the full predictor even when the acoustic graph uses a subset.
        count = len(available)
        if shape and len(shape) == 3 and isinstance(shape[-1], int):
            count = shape[-1]
            if not 1 <= count <= 64:
                raise UnsupportedPredictor('invalid variance mask width')
        inputs['retake'] = np.ones(midi.shape if shape and len(shape) == 2 else (*midi.shape, count), bool)
    return inputs, channels


def predict(pair, words, durations, frame, midi, variance=None, role=None, steps=12):
    encoder, predictor, vocab, unit = pair
    role = role or ('variance' if variance else 'pitch')
    if not math.isclose(frame, unit):
        raise UnsupportedPredictor('auxiliary model frame rate differs from acoustic model')
    enc, model = auxiliary_models(encoder, predictor, GPU_FAILED, role)
    if variance:
        conditioning, channels = variance_inputs(model, midi, variance)
        if not channels:
            return {}
        unsupported = {item.name for item in model.get_inputs()} - conditioning.keys() - {
            'encoder_out', 'ph_dur', 'pitch', 'steps', 'speedup'}
        if unsupported:
            raise UnsupportedPredictor(f'unsupported variance inputs: {sorted(unsupported)}')
    tokens = [vocab[p] for seq, _, _ in words for p in seq]
    counts = [len(seq) for seq, _, _ in words]
    lengths = [n for _, n, _ in words]
    features = run_cached(enc, encoder, ['encoder_out'], dict(tokens=np.array([tokens], np.int64),
        word_div=np.array([counts], np.int64), word_dur=np.array([lengths], np.int64)), validate=finite_tensor)
    inputs = dict(encoder_out=features[0], ph_dur=np.array([durations], np.int64),
                  pitch=midi, steps=np.array(steps, np.int64),
                  speedup=np.array(fixed_stride(steps), np.int64))
    if variance:
        inputs.update(conditioning)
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
    names = [k + '_pred' for k in channels] if variance else ['pitch_pred']
    if variance:
        out = run_cached(model, predictor, names, feed,
                         validate=lambda vs: finite_tensor(vs) and all(v.shape == midi.shape for v in vs),
                         allow_partial=True)
        return dict(zip(channels, out))
    out = run_cached(model, predictor, names, feed, validate=finite_tensor)
    if any(v.shape != midi.shape or not np.isfinite(v).all() for v in out):
        raise ValueError('invalid predictor output')
    return out


def predict_retry(pair, words, durations, frame, midi, variance=None, label='auxiliary', steps=12):
    global GPU_FAILED
    role = label if label in ('pitch', 'variance') else ('variance' if variance else 'pitch')
    try:
        return predict(pair, words, durations, frame, midi, variance, role, steps)
    except (GpuProviderError, UnsupportedPredictor, KeyError):
        raise
    except Exception as exc:
        target, _, strict = role_target(role)
        if target == 'cpu':
            raise
        if strict:
            detail = gpu_failure_detail(exc)
            print(f'GPU {label} inference failed:', detail, file=sys.stderr, flush=True)
            raise GpuProviderError(f'{target} {label} inference failed: {detail}') from exc
        if GPU_FAILED:
            raise
        print('GPU auxiliary inference failed, retrying on CPU:', exc, file=sys.stderr)
        GPU_FAILED = True
        return predict(pair, words, durations, frame, midi, variance, role, steps)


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


def stabilize_vowels(words, durations, frame, voiced, energy, breath, types):
    """Keep weak voiced regions audible only on dictionary-declared vowels."""
    if not types:
        return energy, breath
    energy = energy.copy()
    if breath is not None:
        breath = breath.copy()
    end = 0
    phones = (phone for seq, _, _ in words for phone in seq)
    for phone, length in zip(phones, durations):
        end += length
        if types.get(phone) != 'vowel':
            continue
        region = slice(end - length, end)
        # Fade the correction over 35 ms at both phoneme boundaries.
        t = np.arange(length) + .5
        weight = np.minimum(1, np.minimum(t, length - t) * frame / .035)
        e = energy[:, region]
        mix = weight * voiced[:, region] * np.clip((-22 - e) / 10, 0, 1)
        e += mix * np.maximum(-24 - e, 0)
        if breath is not None:
            b = breath[:, region]
            b -= mix * np.maximum(b + 48, 0)
    return energy, breath


def expression(bank, words, durations, frame, f0, config, performed=None, fallbacks=None,
               required=('energy', 'breathiness')):
    curves = {k: np.full_like(f0, DEFAULTS[k]) for k in required}
    voiced = f0 > 0
    # Supply adjacent note values for silence tokens, then restore the rest mask.
    score = np.repeat([m for _, _, m in words], [n for _, n, _ in words]).astype(np.float32)[None]
    score[voiced] = 69 + 12 * np.log2(f0[voiced] / 440)
    midi = score
    if bank['pitch'] and config.get('use_pitch', True) and config.get('pitch_strength', .65) != 0:
        try:
            curve, = predict_retry(bank['pitch'], words, durations, frame, score, label='pitch',
                                   steps=diffusion_steps(config, 'pitch'))
            strength = float(np.clip(config.get('pitch_strength', .65), 0, 1))
            if not np.isfinite(strength):
                raise ValueError('invalid pitch strength')
            midi = tune_pitch(score, curve, words, strength)
            f0 = np.where(voiced, 440 * np.exp2((midi - 69) / 12), 0).astype(np.float32)
        except GpuProviderError:
            raise
        except Exception as exc:
            if fallbacks is not None:
                fallbacks.append('pitch')
            print('Pitch fallback:', exc, file=sys.stderr)
    if performed is not None:
        # Preserve explicit bends and vibrato even with pitch prediction disabled.
        delta = midi - score
        f0 = (performed * np.exp2(delta / 12)).astype(np.float32)
        midi = midi.copy()
        midi[voiced] = 69 + 12 * np.log2(f0[voiced] / 440)
    if required and bank['variance'] and config.get('use_variance', True):
        try:
            predicted = predict_retry(bank['variance'], words, durations, frame, midi, required,
                                      label='variance', steps=diffusion_steps(config, 'variance'))
            for name, values in list(predicted.items()):
                if values.shape != f0.shape or not finite_tensor([values]):
                    if fallbacks is not None:
                        fallbacks.append(name)
                    del predicted[name]
            if 'energy' in predicted and config.get('stabilize_vowels'):
                energy, breath = stabilize_vowels(
                    words, durations, frame, voiced, predicted['energy'],
                    predicted.get('breathiness'), bank.get('phone_types'))
                predicted['energy'] = energy
                if breath is not None:
                    predicted['breathiness'] = breath
            curves.update(predicted)
        except GpuProviderError:
            raise
        except Exception as exc:
            if fallbacks is not None:
                fallbacks.append('variance')
            print('Variance fallback:', exc, file=sys.stderr)
    return f0, curves


def apply_phone_edits(words, durations, note_words, config, frame, source):
    """Map model frames back to score note IDs. Padding and internal SP have no ID."""
    records = config.get('_phone_results')
    edits = config.get('_phone_edits', {})
    result = list(durations)
    offset = 0
    for index, (seq, size, _) in enumerate(words):
        end = offset + len(seq)
        if index in note_words:
            key = note_words[index]
            default = durations[offset:end]
            edit = edits.get(key)
            if edit and edit.get('phones') == seq:
                frames = edit.get('frames')
                if (isinstance(frames, list) and len(frames) == len(seq)
                        and all(type(n) is int and n > 0 for n in frames) and sum(frames) == size):
                    result[offset:end] = frames
            if records is not None:
                records[key] = dict(phones=seq, frames=result[offset:end], predicted=default,
                                    frame_ms=frame * 1000, source=source)
        offset = end
    return result


def synthesize_groups(bank, notes, pitches, length, curve, get_models, config=None):
    config = config if config is not None else runtime()[1]
    settings, vocab = bank['settings'], bank['vocab']
    rate = int(settings['sample_rate'])
    frame = int(settings['hop_size']) / rate
    output = np.zeros(length)
    # Bound model memory and avoid generating long stretches of silence.
    try:
        max_span = float(config.get('group_span_seconds', 8) or 8)
    except (TypeError, ValueError):
        max_span = 8
    try:
        max_gap = float(config.get('group_gap_seconds', 1.0) or 1.0)
    except (TypeError, ValueError):
        max_gap = 1.0
    if not math.isfinite(max_span):
        max_span = 8
    if not math.isfinite(max_gap):
        max_gap = 1.0
    max_span = max(1.0, min(60.0, max_span))
    max_gap = max(0.05, min(30.0, max_gap))
    groups = []
    for note in notes:
        if not groups or note[0] - groups[-1][-1][1] > max_gap or note[1] - groups[-1][0][0] > max_span:
            groups.append([])
        groups[-1].append(note)
    note_ids = config.get('_note_ids', [])
    position = 0
    for group in groups:
        note_words = {}
        origin = group[0][0] - 8 * frame
        words = []

        cursor = 0
        for start, end, midi, text in group:
            reading = config['_readings'][position] if '_readings' in config else ''
            seq = phones(text, vocab, bank.get('dictionary'), config.get('_language', 'chinese'), reading)
            a = max(cursor, round((start - origin) / frame))
            b = max(a + len(seq), round((end - origin) / frame))
            if a > cursor:
                words.append((['SP'], a - cursor, midi))
            if note_ids:
                note_words[len(words)] = note_ids[position]
            position += 1
            words.append((seq, b - a, midi))
            cursor = b
        words.append((['SP'], 8, group[-1][2]))
        times = origin + np.arange(cursor + 8) * frame
        f0 = pitch_curve(pitches, times).astype(np.float32)[None, :]
        performed = apply_curve(f0, times, curve) if curve is not None else None
        a = round(group[0][0] * rate)
        b = round(group[-1][1] * rate)
        edits = config.get('_phone_edits', {})
        signature = [(idx, edits[key]) for idx, key in note_words.items() if key in edits]
        key = phrase_key(bank, config, words, f0, performed, b - a, signature or None)
        inspect = config.get('_inspect', False)
        report = '_phone_results' in config
        cached = None if inspect else load_phrase(key, b - a, with_durations=report)
        pair = bank.get('duration') if config.get('use_duration', True) else None
        source = 'model' if pair else 'rule'
        if cached is not None:
            if report:
                clip, original = cached
                apply_phone_edits(words, original, note_words, config, frame, source)
            else:
                clip = cached
            output[a:b] += clip
            continue
        fallbacks = []
        tokens = [vocab[p] for seq, _, _ in words for p in seq]
        original = allocate(words, pair, frame,
                            bank.get('phone_types') if config.get('limit_onsets') else None, fallbacks)
        durations = apply_phone_edits(words, original, note_words, config, frame,
                                      'rule' if fallbacks else source)
        if inspect:
            continue
        acoustic, vocoder = get_models()
        specs = acoustic.get_inputs()
        required = tuple(item.name for item in specs if item.name in DEFAULTS)
        f0, curves = expression(bank, words, durations, frame, f0, config, performed, fallbacks, required)
        steps = diffusion_steps(config)
        depth_ratio = config.get('depth', 1.0)
        try:
            depth_ratio = float(depth_ratio)
        except (TypeError, ValueError):
            depth_ratio = 1.0
        depth_ratio = min(1.0, max(0.0, depth_ratio)) if math.isfinite(depth_ratio) else 1.0
        depth = (bank['cfg'].get('max_depth') or 1000) * depth_ratio
        inputs = dict(tokens=np.array([tokens], np.int64), durations=np.array([durations], np.int64),
                      f0=f0, gender=f0 * 0, velocity=np.ones_like(f0), **curves,
                      steps=np.array(steps, np.int64),
                      speedup=np.array(legacy_stride(round(depth), steps), np.int64))
        if not any(item.name == 'depth' for item in specs):
            inputs['speedup'] = np.array(fixed_stride(steps), np.int64)
        for item in specs:
            if item.name == 'depth':
                if item.type == 'tensor(float)':
                    inputs['depth'] = np.array(depth, np.float32)
                else:
                    stride = inputs['speedup'].item()
                    inputs['depth'] = np.array(min(steps, round(depth) // stride) * stride, np.int64)
            if item.shape == [1] and inputs[item.name].ndim == 0:
                inputs[item.name] = inputs[item.name].reshape(1)
        mel = run_cached(acoustic, bank['model'], None,
            {i.name: inputs[i.name] for i in specs}, validate=finite_tensor)[0]
        wave = run_cached(vocoder, bank['vocoder'], None, {'mel': mel, 'f0': f0},
            validate=lambda outputs: valid_waveform(outputs, rate))[0].reshape(-1)
        trim = 8 * int(settings['hop_size'])
        clip = wave[trim:trim + b - a].copy()
        fade = min(round(.005 * rate), len(clip) // 2)
        if fade:
            clip[:fade] *= np.linspace(0, 1, fade)
            clip[-fade:] *= np.linspace(1, 0, fade)
        if not fallbacks and len(clip) == b - a and clip.size:
            save_phrase(key, clip, original)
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

    ordered = sorted(request['notes'], key=lambda n: (*timing(n), n['lyric'].strip()))
    notes = [(*timing(n), n['lyric'].strip()) for n in ordered]
    if any(a >= b or not text or b - a > 60 for a, b, _, text in notes):
        raise ValueError('Invalid or excessively long syllable')
    pitches = [timing(n) for n in request.get('pitch_notes') or request['notes']]
    summary, bank = cached_bank(root, deps)
    curve = request.get('midi_curve_200hz')
    if curve is not None:
        curve = np.asarray(curve, np.float64)
        if (curve.shape != (math.ceil(duration * 200) + 1,) or not np.isfinite(curve).all()):
            raise ValueError('Invalid pitch curve')
        curve = np.clip(curve, 0, 127)
    report = request.get('phoneme_mode') in ('inspect', 'include')
    inspect = request.get('phoneme_mode') == 'inspect'
    if report and summary['kind'] != 'diffsinger':
        raise ValueError('Expected a DiffSinger voicebank')
    if summary['kind'] == 'classic':
        wave, rate = classic(bank, notes, pitches, duration, curve)
    else:
        config = dict(options())
        config['_language'] = request.get('language') or 'chinese'
        config['_readings'] = [str(n.get('dictionary_reading') or '').strip() for n in ordered]
        overrides = request.get('diff_settings')
        if isinstance(overrides, dict):
            for key in ('steps', 'pitch_steps', 'variance_steps', 'depth', 'pitch_strength', 'use_pitch', 'use_variance', 'use_duration',
                        'stabilize_vowels', 'limit_onsets'):
                if key in overrides:
                    config[key] = overrides[key]
        if report:
            ids = [str(n.get('id', i)) for i, n in enumerate(ordered)]
            if len(set(ids)) != len(ids):
                raise ValueError('Duplicate note IDs')
            config.update(_inspect=inspect, _phone_results={}, _note_ids=ids,
                          _phone_edits={key: n['phone_edit'] for key, n in zip(ids, ordered)
                                        if isinstance(n.get('phone_edit'), dict)})
        rate = int(bank['settings']['sample_rate'])
        wave = diffuse(bank, notes, pitches, math.ceil(duration * rate), curve, config)
    peak = np.max(np.abs(wave))
    if not inspect and (not np.isfinite(peak) or peak < 1e-7):
        raise ValueError('Empty or invalid audio')
    buf = io.BytesIO()
    sf.write(buf, wave[:0] if inspect else wave * (.82 / peak), rate, subtype='PCM_16', format='WAV')
    wav = buf.getvalue()
    if report:
        # A private RIFF chunk keeps alignment and PCM together through both caches.
        payload = json.dumps(config['_phone_results'], ensure_ascii=False).encode('utf8')
        chunk = b'dsph' + struct.pack('<I', len(payload)) + payload + bytes(len(payload) % 2)
        wav = wav[:4] + struct.pack('<I', len(wav) - 8 + len(chunk)) + wav[8:36] + chunk + wav[36:]
    return wav


def worker(root, deps):
    # Requests are serialized by Node. A signed length frames PCM or UTF-8 errors.
    import struct
    for line in sys.stdin.buffer:
        fatal = False
        try:
            data = render(root, deps, json.loads(line))
            size = len(data)
        except GpuProviderError as exc:
            data = (gpu_failure_detail(exc)).encode('utf8')
            size = -len(data)
            fatal = True
        except Exception as exc:
            data = (str(exc) or type(exc).__name__).encode('utf8')
            size = -len(data)
        sys.stdout.buffer.write(struct.pack('<i', size))
        sys.stdout.buffer.write(data)
        sys.stdout.buffer.flush()
        if fatal:
            break


if __name__ == '__main__':
    if sys.argv[1] == '--worker':
        worker(Path(sys.argv[2]), Path(sys.argv[3]))
        sys.exit(0)
    try:
        sys.stdout.buffer.write(render(Path(sys.argv[1]), Path(sys.argv[2]), json.load(sys.stdin)))
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)
