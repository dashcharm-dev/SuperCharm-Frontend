import { expect, it } from 'vitest';
import { clearTimings, resizePair, storeTimings, timingPayload, type PhoneTiming } from '../src/core/diffTiming';
import type { LocalSinger } from '../src/composables/useLocalSingers';

const bank = { kind: 'diffsinger', id: 2, folder: 'demo', acoustic: 'ac.onnx' } as LocalSinger;
const notes = [{ id: 'n1', lyric: '要' }];
const timing: PhoneTiming = { phones: ['y', 'ao'], frames: [14, 15], predicted: [9, 20], frame_ms: 11.61, source: 'model' };

it('keeps edited frames with the right note across rests and project reloads', () => {
  const row = { 语种: 'chinese', 音符: [{ 休止符: true }, { 音节发音: { 原生表音法的音节: 'yao4' } }] };
  const original = JSON.stringify(row);
  expect(storeTimings(row, notes, bank, { n1: timing }, true)).toBe(true);
  const saved = JSON.parse(JSON.stringify(row));
  expect(saved.音符[0].DiffSinger).toBeUndefined();
  expect(saved.音符[1].DiffSinger.manual).toBe(true);
  expect(timingPayload(saved, notes, bank)).toMatchObject({
    language: 'chinese', notes: [{ dictionary_reading: 'yao4', phone_edit: { frames: [14, 15] } }],
  });
  expect(timingPayload(saved, notes, { ...bank, folder: 'another' }).notes).not.toEqual(timingPayload(saved, notes, bank).notes);
  expect(clearTimings(saved, bank)).toBe(false);
  expect(clearTimings(saved)).toBe(true);
  expect(JSON.stringify(saved)).toEqual(original);
});

it('keeps derived predictions editable and clears manual overrides after reset', () => {
  const row = { 音符: [{}, {}] };
  storeTimings(row, notes, bank, { n1: timing }, false);
  storeTimings(row, notes, bank, { n1: { ...timing, frames: timing.predicted } }, false);
  expect(timingPayload(row, notes, bank).notes).toEqual(notes);
});

it('resizes only adjacent phones and never creates an empty one', () => {
  expect(resizePair([10, 12, 8], 1, 50)).toEqual([10, 19, 1]);
  expect(resizePair([10, 12, 8], 0, -5)).toEqual([1, 21, 8]);
});
