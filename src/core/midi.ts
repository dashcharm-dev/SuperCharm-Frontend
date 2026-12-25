import type {
  InstrumentNotePlan,
  InstrumentRowPlan,
  InstrumentSlotPlan,
  InstrumentTechniquePlan,
} from './types';

type Dict = Record<string, unknown>;

export const MIDI_SAMPLE_RATE = 16000;
const DEFAULT_BPM = 120;
const DEFAULT_ROW_VOLUME = 0.84;
const TIMIDITY_BOOST = 5.5;

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function parseInstrumentSlots(raw: unknown): InstrumentSlotPlan[] {
  const list = Array.isArray(raw) ? raw.slice(0, 5) : typeof raw === 'string' ? [raw] : [];
  const slots: InstrumentSlotPlan[] = [];
  for (let slotIndex = 0; slotIndex < list.length; slotIndex += 1) {
    const text = list[slotIndex];
    if (typeof text !== 'string' || text.length === 0) continue;
    const star = text.lastIndexOf('✾');
    if (star < 0) continue;
    const tail = text.slice(star + 1);
    const match = /^\s*(-?\d+)?\s*(?:,\s*(-?\d+)?)?\s*$/.exec(tail);
    if (!match) continue;
    const program = match[1] !== undefined ? Number(match[1]) : 0;
    const pitch = match[2] !== undefined ? Number(match[2]) : null;
    slots.push({
      slot_index: slotIndex,
      program: Number.isFinite(program) ? program : 0,
      pitch_override: pitch !== null && Number.isFinite(pitch) ? pitch : null,
    });
  }
  return slots;
}

export function instrumentRowFromRaw(
  rawRow: Dict,
  rowIndex: number,
  startSeconds: number,
  totalSeconds: number,
): InstrumentRowPlan | null {
  const bpmRaw = num(rawRow['每分钟拍数'], DEFAULT_BPM);
  const bpm = bpmRaw > 0 ? bpmRaw : DEFAULT_BPM;
  const beatToSec = 60 / bpm;
  const rawNotes = Array.isArray(rawRow['音符']) ? rawRow['音符'] : [];
  const simplifiedRow = rawNotes.some((note) => !isDict(note) || !isDict(note['音节发音']));
  const restOf = (note: Dict): boolean => {
    const syl = note['音节发音'];
    return (isDict(syl) && syl['休止符'] === true) || note['休止符'] === true;
  };
  const notes: InstrumentNotePlan[] = [];
  for (const note of rawNotes) {
    if (!isDict(note)) continue;
    if (simplifiedRow && restOf(note)) continue;
    notes.push({
      midi: num(note['音高'], 60),
      duration_beats: Math.max(0, num(note['时长'])),
      rest: restOf(note),
      early_end_beats: Math.max(0, num(note['右侧吐字提前结束'])),
    });
  }

  const slots = parseInstrumentSlots(rawRow['乐器']);
  if (slots.length === 0) slots.push({ slot_index: 0, program: 0, pitch_override: null });

  const techniques: InstrumentTechniquePlan[] = [];
  const rawTechniques = Array.isArray(rawRow['技巧']) ? rawRow['技巧'] : [];
  for (const technique of rawTechniques) {
    if (!isDict(technique)) continue;
    const type = typeof technique['类型'] === 'string' ? technique['类型'] : '';
    if (!type) continue;
    const strength = technique['强度增加'];
    techniques.push({
      type,
      start: num(technique['开始']) * beatToSec,
      peak_at: num(technique['峰的时间']) * beatToSec,
      end: num(technique['结束']) * beatToSec,
      peak: num(technique['峰值']),
      sharp: num(technique['峰尖锐'], 1),
      strength_increase: strength === undefined || strength === null ? null : strength === true,
      echo_delay_seconds: num(technique['回音延迟']) * beatToSec,
      echo_duration_seconds: num(technique['回音持续']) * beatToSec,
      echo_start_freq: num(technique['回音开始频率'], -1),
      echo_end_freq: num(technique['回音结束频率'], -1),
      echo_shape: num(technique['回音形状']),
    });
  }

  return {
    row_index: rowIndex,
    start_seconds: startSeconds,
    total_seconds: Math.max(0, totalSeconds),
    bpm,
    volume: num(rawRow['声乐曲音量'], DEFAULT_ROW_VOLUME),
    slots,
    notes,
    techniques,
  };
}

export function evalTechniqueCurve(technique: InstrumentTechniquePlan, timeSeconds: number): number {
  if (timeSeconds <= technique.start || timeSeconds >= technique.end) return 0;
  let x: number;
  if (timeSeconds <= technique.peak_at) {
    const span = technique.peak_at - technique.start;
    x = Math.abs(span) < 1e-12 ? 0 : (-Math.PI * (technique.peak_at - timeSeconds)) / span;
  } else {
    const span = technique.end - technique.peak_at;
    x = Math.abs(span) < 1e-12 ? 0 : (Math.PI * (timeSeconds - technique.peak_at)) / span;
  }
  let value = (1 + Math.cos(x)) * 0.5;
  value = Math.pow(Math.max(0, value), technique.sharp);
  return value * technique.peak;
}

function buildTimbreWeights(row: InstrumentRowPlan, length: number): Float64Array[] {
  const weights = Array.from({ length: 5 }, () => new Float64Array(length));
  for (const technique of row.techniques) {
    if (!technique.type.startsWith('timbre_switch_')) continue;
    const index = Number(technique.type.slice('timbre_switch_'.length));
    if (!Number.isInteger(index) || index < 0 || index > 4) continue;
    const target = weights[index];
    const start = Math.max(0, Math.round(technique.start * MIDI_SAMPLE_RATE));
    const end = Math.min(length - 1, Math.round(technique.end * MIDI_SAMPLE_RATE));
    for (let i = start; i <= end; i += 1) {
      target[i] = evalTechniqueCurve(technique, i / MIDI_SAMPLE_RATE);
    }
  }
  for (let i = 0; i < length; i += 1) {
    let sum = 0;
    for (let slot = 1; slot < 5; slot += 1) sum += weights[slot][i];
    if (sum > 1) {
      for (let slot = 1; slot < 5; slot += 1) weights[slot][i] /= sum;
      sum = 1;
    }
    weights[0][i] = 1 - sum;
  }
  return weights;
}

function buildAmplitudeEnvelope(row: InstrumentRowPlan, length: number): Float64Array {
  const envelope = new Float64Array(length);
  envelope.fill(1);
  for (const technique of row.techniques) {
    if (technique.type !== 'amplitude') continue;
    const start = Math.max(0, Math.round(technique.start * MIDI_SAMPLE_RATE));
    const end = Math.min(length - 1, Math.round(technique.end * MIDI_SAMPLE_RATE));
    const increase = technique.strength_increase !== false;
    for (let i = start; i <= end; i += 1) {
      const value = evalTechniqueCurve(technique, i / MIDI_SAMPLE_RATE);
      envelope[i] *= increase ? 1 + value : 1 - value;
    }
  }
  return envelope;
}

function applyEcho(row: InstrumentRowPlan, samples: Float64Array): Float64Array {
  const echoTechniques = row.techniques.filter(
    (technique) =>
      technique.type === 'echo' &&
      technique.echo_delay_seconds > 0 &&
      technique.echo_duration_seconds > 0,
  );
  if (echoTechniques.length === 0) return samples;
  const source = new Float64Array(samples);
  for (const technique of echoTechniques) {
    const start = Math.round(technique.start * MIDI_SAMPLE_RATE);
    const end = Math.round(technique.end * MIDI_SAMPLE_RATE);
    const span = end - start + 1;
    if (span <= 0) continue;
    const delay = Math.round(technique.echo_delay_seconds * MIDI_SAMPLE_RATE);
    if (delay <= 0) continue;
    const taps = Math.round(technique.echo_duration_seconds / technique.echo_delay_seconds);
    if (taps <= 0) continue;
    const copy = new Float64Array(span);
    for (let k = 0; k < span; k += 1) {
      const sourceIndex = start + k;
      if (sourceIndex < 0 || sourceIndex >= source.length) continue;
      copy[k] = source[sourceIndex] * evalTechniqueCurve(technique, sourceIndex / MIDI_SAMPLE_RATE);
    }
    for (let tap = 0; tap < taps; tap += 1) {
      const gain = 1 - (tap + 1) / (taps + 1);
      const base = start + (tap + 1) * delay;
      for (let k = 0; k < span; k += 1) {
        const index = base + k;
        if (index < 0 || index >= samples.length) break;
        samples[index] += copy[k] * gain;
      }
    }
  }
  return samples;
}

function applyDictionGate(row: InstrumentRowPlan, samples: Float64Array) {
  const beatToSec = 60 / row.bpm;
  let cursor = 0;
  for (const note of row.notes) {
    const duration = note.duration_beats * beatToSec;
    if (!note.rest && note.early_end_beats > 0) {
      const early = note.early_end_beats * beatToSec;
      let gateStart = Math.round((cursor + duration - early) * MIDI_SAMPLE_RATE);
      let gateEnd = Math.round((cursor + duration) * MIDI_SAMPLE_RATE);
      gateStart = Math.max(0, gateStart);
      gateEnd = Math.min(samples.length, gateEnd);
      for (let i = gateStart; i < gateEnd; i += 1) samples[i] = 0;
    }
    cursor += duration;
  }
}

export function mixInstrumentRow(
  row: InstrumentRowPlan,
  rawBySlot: Array<Int16Array | null | undefined>,
): Float64Array {
  const length = Math.max(0, Math.round(row.total_seconds * MIDI_SAMPLE_RATE));
  const mixed = new Float64Array(length);
  if (length === 0 || row.notes.length === 0) return mixed;
  const weights = buildTimbreWeights(row, length);
  const amplitude = buildAmplitudeEnvelope(row, length);
  const gain = TIMIDITY_BOOST / 32767;
  for (const slot of row.slots) {
    const raw = rawBySlot[slot.slot_index];
    if (!raw) continue;
    const weight = weights[slot.slot_index];
    const count = Math.min(length, raw.length);
    for (let i = 0; i < count; i += 1) {
      mixed[i] += raw[i] * gain * weight[i];
    }
  }
  for (let i = 0; i < length; i += 1) mixed[i] *= amplitude[i];
  applyEcho(row, mixed);
  applyDictionGate(row, mixed);
  for (let i = 0; i < length; i += 1) mixed[i] *= row.volume;
  return mixed;
}
