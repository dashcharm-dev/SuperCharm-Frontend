import { describe, expect, it } from 'vitest';
import { PITCH_GRID, pitchFunction } from '../src/core/pitchCurve';
import { buildRowViews } from '../src/core/rows';

function rowWithNotes(count: number) {
  const notes = Array.from({ length: count }, (_, i) => ({
    时长: 1, 音高: 60 + i % 12, 左侧过度时长: 0, 右侧过度时长: 0,
  }));
  return buildRowViews({ 声乐曲: [{ 音符: notes }] }).rows[0];
}

describe('pitch curve lookup', () => {
  it('does not reread reactive note fields for every pixel on a long row', () => {
    const row = rowWithNotes(903);
    let reads = 0;
    row.notes = row.notes.map(note => ({
      ...note,
      get startBeats() { reads++; return note.startBeats; },
      get endBeats() { reads++; return note.endBeats; },
    }));
    const at = pitchFunction(row);
    const initial = reads;
    for (let i = 0; i < row.notes.length; i++) expect(at(i + .5)).toBe(60 + i % 12);
    expect(reads).toBe(initial);
  });

  it('keeps the last overlapping transition even when handles span earlier notes', () => {
    const row = rowWithNotes(4);
    row.notes[1].transitionLeftSeconds = 3;
    row.notes[2].transitionRightSeconds = 2.5;
    const at = pitchFunction(row);
    // Last transition starts at beat 0.5 and ends at beat 3.
    expect(at(.5 + 1 / PITCH_GRID)).toBeCloseTo(62, 10);
    expect(at(3)).toBeGreaterThan(62.99);
    // Beyond that endpoint the first transition is still active.
    expect(at(3.5)).toBeLessThan(61);
    expect(at(5)).toBe(63);
    expect(at(-1)).toBe(60);
  });

  it('selects the last simultaneous note and handles empty rows', () => {
    const row = rowWithNotes(3);
    row.notes[1].endBeats = row.notes[2].startBeats = 1;
    expect(pitchFunction(row)(1.1)).toBe(62);
    expect(pitchFunction({ ...row, notes: [] })(0)).toBe(60);
  });
});
