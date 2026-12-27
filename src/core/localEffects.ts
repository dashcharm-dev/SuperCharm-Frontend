import { evalTechniqueCurve } from './exportChain';
import type { RowView } from './rows';
import type { TechniqueEvent } from './types';

export function crossfadeVoice(samples: Int16Array, other: Int16Array, rate: number, event: TechniqueEvent) {
  const stop = Math.min(samples.length, other.length, Math.ceil(event.end * rate));
  for (let i = Math.max(0, Math.floor(event.start * rate)); i < stop; i++) {
    const mix = Math.max(0, Math.min(1, evalTechniqueCurve(event, i / rate)));
    samples[i] = Math.round(samples[i] * (1 - mix) + other[i] * mix);
  }
}

export function localDynamics(samples: Float64Array, rate: number, row: RowView) {
  for (const tech of row.techniques) {
    if (tech.type !== 'overdrive' && tech.type !== 'articulation_amp') continue;
    const scale = row.beatSeconds * rate;
    const end = Math.min(samples.length, Math.ceil(tech.end * scale));
    for (let i = Math.max(0, Math.floor(tech.start * scale)); i < end; i++) {
      const beat = i / scale;
      const distance = beat < tech.peakAt
        ? (beat - tech.start) / Math.max(1e-9, tech.peakAt - tech.start)
        : (tech.end - beat) / Math.max(1e-9, tech.end - tech.peakAt);
      const env = Math.pow((1 - Math.cos(Math.PI * distance)) / 2, Math.max(0, tech.sharp)) * tech.peak;
      if (tech.type === 'articulation_amp') {
        samples[i] *= Math.max(0, 1 + (tech.increase ? env : -env));
      } else {
        const limit = Math.max(.001, 1 - env);
        const x = samples[i] * tech.driveGain;
        const hard = Math.max(-limit, Math.min(limit, x));
        const soft = limit * Math.tanh(x / limit);
        samples[i] = soft + tech.driveSharp * (hard - soft);
      }
    }
  }
}

export function echoLength(length: number, rate: number, events: TechniqueEvent[]) {
  let result = length;
  for (const event of events) {
    if (event.type !== 'echo') continue;
    const delay = event.echo_delay_seconds ?? 0;
    const duration = event.echo_duration_seconds ?? 0;
    if (delay <= 0 || duration <= 0) continue;
    const end = Math.min(length, Math.round(event.end * rate) + 1);
    const tail = Math.round(duration / delay) * Math.round(delay * rate);
    result = Math.max(result, end + Math.min(tail, 60 * rate));
  }
  return result;
}
