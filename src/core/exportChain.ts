import type { TechniqueEvent } from './types';

export function evalTechniqueCurve(technique: TechniqueEvent, time: number): number {
  if (time <= technique.start) return 0;
  if (time >= technique.end) return 0;
  let angle: number;
  if (time <= technique.peak_at) {
    const span = technique.peak_at - technique.start;
    if (Math.abs(span) < 1e-12) return 0;
    angle = (-Math.PI * (technique.peak_at - time)) / span;
  } else {
    const span = technique.end - technique.peak_at;
    if (Math.abs(span) < 1e-12) return 0;
    angle = (Math.PI * (time - technique.peak_at)) / span;
  }
  let value = (1 + Math.cos(angle)) / 2;
  value = Math.pow(value, technique.sharp);
  return value * technique.peak;
}

export function applyAmplitudeEnvelope(
  samples: Float64Array,
  techniques: TechniqueEvent[] | undefined,
  sampleRate: number,
): Float64Array {
  const out = Float64Array.from(samples);
  if (!Array.isArray(techniques)) return out;
  for (const technique of techniques) {
    if (!technique || technique.type !== 'amplitude') continue;
    const startSample = Math.round(technique.start * sampleRate);
    const endSample = Math.round(technique.end * sampleRate);
    const first = Math.max(0, startSample);
    const last = Math.min(out.length - 1, endSample);
    const direction = technique.strength_increase === false ? -1 : 1;
    for (let index = first; index <= last; index += 1) {
      const value = evalTechniqueCurve(technique, index / sampleRate);
      out[index] *= 1 + direction * value;
    }
  }
  return out;
}

export function applyEcho(
  samples: Float64Array,
  techniques: TechniqueEvent[] | undefined,
  sampleRate: number,
): Float64Array {
  const out = Float64Array.from(samples);
  if (!Array.isArray(techniques)) return out;
  const source = Float64Array.from(samples);
  for (const technique of techniques) {
    if (!technique || technique.type !== 'echo') continue;
    const start = Math.round(technique.start * sampleRate);
    const end = Math.round(technique.end * sampleRate);
    const span = end - start + 1;
    if (span <= 0) continue;
    const delaySeconds = technique.echo_delay_seconds ?? 0;
    const durationSeconds = technique.echo_duration_seconds ?? 0;
    if (!(delaySeconds > 0)) continue;
    const delay = Math.round(delaySeconds * sampleRate);
    if (delay <= 0) continue;
    const taps = Math.round(durationSeconds / delaySeconds);
    if (!(taps > 0)) continue;
    const copy = new Float64Array(span);
    for (let offset = 0; offset < span; offset += 1) {
      const index = start + offset;
      if (index < 0 || index >= source.length) continue;
      copy[offset] = source[index] * evalTechniqueCurve(technique, index / sampleRate);
    }
    let base = start;
    for (let tap = 0; tap < taps; tap += 1) {
      const gain = 1 - (tap + 1) / (taps + 1);
      base += delay;
      if (base >= out.length) break;
      for (let offset = 0; offset < span; offset += 1) {
        const index = base + offset;
        if (index < 0) continue;
        if (index >= out.length) break;
        out[index] += copy[offset] * gain;
      }
    }
  }
  return out;
}

export function softLimitSample(value: number): number {
  const knee = 0.95;
  if (value > knee) {
    const x = (value - knee) / (1 - knee);
    return 1 - (1 - knee) * Math.exp(-x);
  }
  if (value < -knee) {
    const x = (value + knee) / (1 - knee);
    return -1 + (1 - knee) * Math.exp(x);
  }
  return value;
}
