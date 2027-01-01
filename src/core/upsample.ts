import type { DecodedWav } from './wav';

// Only lower-rate sources need conversion. Cache the windowed sinc coefficients
// for each fractional phase (e.g. 160 phases for 44.1 -> 48 kHz).
export function upsample(input: Float64Array, from: number, to: number): Float64Array {
  if (from === to) return input;
  if (to < from) throw new RangeError('Mix rate below source rate');
  const output = new Float64Array(Math.round(input.length * to / from));
  const radius = 24;
  const phases = new Map<number, Float64Array>();
  for (let i = 0; i < output.length; i++) {
    const center = Math.floor(i * from / to);
    const phase = (i * from) % to;
    if (!phase) {
      output[i] = input[center];
      continue;
    }
    let weights = phases.get(phase);
    if (!weights) {
      weights = new Float64Array(radius * 2);
      let total = 0;
      for (let j = 0; j < weights.length; j++) {
        const x = Math.PI * (j - radius + 1 - phase / to);
        weights[j] = Math.sin(x) / x * (0.5 + 0.5 * Math.cos(x / radius));
        total += weights[j];
      }
      for (let j = 0; j < weights.length; j++) weights[j] /= total;
      phases.set(phase, weights);
    }
    const start = center - radius + 1;
    const end = Math.min(weights.length, input.length - start);
    let value = 0;
    for (let j = Math.max(0, -start); j < end; j++) value += input[start + j] * weights[j];
    output[i] = value;
  }
  return output;
}

// Local singer banks return mono PCM.
export function upsampleSinger(wav: DecodedWav, rate: number): DecodedWav {
  if (wav.sampleRate === rate) return wav;
  const data = upsample(Float64Array.from(wav.samples), wav.sampleRate, rate);
  const samples = Int16Array.from(data, x => Math.max(-32768, Math.min(32767, Math.round(x))));
  return { ...wav, samples, sampleRate: rate };
}
