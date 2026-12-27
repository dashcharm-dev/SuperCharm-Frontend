import { asDict } from './values';
import type { LocalSinger } from '../composables/useLocalSingers';

type Data = Record<string, unknown>;
export interface PhoneTiming {
  phones: string[];
  frames: number[];
  predicted: number[];
  frame_ms: number;
  source: 'model' | 'rule';
}

export function validTiming(value: unknown): value is PhoneTiming {
  const t = asDict(value);
  if (!Array.isArray(t.phones) || !t.phones.length || !t.phones.every(p => typeof p === 'string' && p)) return false;
  const count = t.phones.length;
  const sum = (a: unknown) => Array.isArray(a) && a.length === count && a.every(n => Number.isSafeInteger(n) && n > 0)
    ? a.reduce((x, y) => x + y, 0) : 0;
  return typeof t.frame_ms === 'number' && Number.isFinite(t.frame_ms) && t.frame_ms > 0
    && sum(t.frames) > 0 && sum(t.frames) === sum(t.predicted);
}

export function bankKey(singer: LocalSinger) {
  return JSON.stringify([singer.folder, singer.acoustic]);
}

function rawNote(row: Data, id: unknown) {
  const match = /^n(\d+)$/.exec(String(id));
  return match && Array.isArray(row.音符) ? asDict(row.音符[Number(match[1])]) : null;
}

export function timingPayload(row: Data, notes: unknown, singer: LocalSinger, inspect = false) {
  const bank = bankKey(singer);
  return {
    phoneme_mode: inspect ? 'inspect' : 'include',
    language: row.语种,
    notes: Array.isArray(notes) ? notes.map(note => {
      const raw = rawNote(row, note.id);
      const saved = asDict(raw?.DiffSinger);
      const input = { ...note, dictionary_reading: asDict(raw?.音节发音).原生表音法的音节 };
      if (saved.bank !== bank || saved.lyric !== note.lyric || !saved.manual || !validTiming(saved)) return input;
      return { ...input, phone_edit: { phones: saved.phones, frames: saved.frames } };
    }) : notes,
  };
}

export function storeTimings(row: Data, notes: unknown, singer: LocalSinger, timings: Record<string, PhoneTiming>, override: boolean) {
  let changed = false;
  if (!Array.isArray(notes)) return false;
  for (const note of notes) {
    const raw = rawNote(row, note.id);
    const timing = timings[note.id];
    if (!raw || !validTiming(timing)) continue;
    const saved = {
      bank: bankKey(singer), lyric: note.lyric, override,
      manual: timing.frames.some((n, i) => n !== timing.predicted[i]), ...timing,
    };
    if (JSON.stringify(raw.DiffSinger) === JSON.stringify(saved)) continue;
    raw.DiffSinger = saved;
    changed = true;
  }
  return changed;
}

export function clearTimings(row: Data, singer?: LocalSinger) {
  let changed = false;
  const key = singer?.kind === 'diffsinger' ? bankKey(singer) : null;
  if (Array.isArray(row.音符)) for (const note of row.音符) {
    if (note?.DiffSinger && note.DiffSinger.bank !== key) {
      delete note.DiffSinger;
      changed = true;
    }
  }
  return changed;
}

export function resizePair(frames: number[], index: number, wanted: number) {
  const next = frames.slice();
  const total = next[index] + next[index + 1];
  next[index] = Math.max(1, Math.min(total - 1, Math.round(wanted)));
  next[index + 1] = total - next[index];
  return next;
}
