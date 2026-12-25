import { describe, expect, it } from 'vitest';
import {
  STAFF_HEIGHT,
  STAFF_SCROLL_MAX_ROW,
  STAFF_SCROLL_ROW_DEFAULT,
  buildRowViews,
  karaokeProgress,
  pitchRowIndex,
  pitchToStaffY,
  pitchToStaffYFloat,
  pitchToViewY,
  viewYToPitch,
} from '../src/core/rows';
import { parseDscText } from '../src/core/dsc';
import sampleProject from './fixtures/sample-project.json';

describe('rows view model', () => {
  it('builds one entry per vocal row with notes and timing', () => {
    const project = parseDscText(JSON.stringify(sampleProject));
    const doc = buildRowViews(project);
    expect(doc.rows.length).toBeGreaterThan(0);
    const row = doc.rows[0];
    expect(row.notes.length).toBeGreaterThan(0);
    expect(row.summary.length).toBeGreaterThan(0);
    expect(row.endSeconds).toBeGreaterThan(row.startSeconds);
    expect(row.notes[0].startSeconds).toBeGreaterThanOrEqual(row.startSeconds);
    expect(row.notes[row.notes.length - 1].endSeconds).toBeLessThanOrEqual(row.endSeconds + 1e-9);
    expect(typeof row.followPrevious).toBe('boolean');
  });

  it('maps pitches to the original 14px staff rows', () => {
    expect(pitchToStaffY(76)).toBe(14);
    expect(pitchToStaffY(59)).toBe(294);
    expect(pitchToStaffY(53)).toBe(378);
    expect(pitchToStaffYFloat(59.5)).toBeLessThan(pitchToStaffY(59));
    expect(pitchToStaffYFloat(59.5)).toBeGreaterThan(pitchToStaffY(60));
    expect(pitchToStaffY(90)).toBe(pitchToStaffY(76));
    expect(pitchToStaffY(30)).toBe(pitchToStaffY(53));
    expect(STAFF_HEIGHT).toBe(393);
  });

  it('scrolls the pitch window across the full 103-row keyboard', () => {
    expect(STAFF_SCROLL_ROW_DEFAULT).toBe(38);
    expect(STAFF_SCROLL_MAX_ROW).toBe(76);
    expect(pitchRowIndex(108)).toBe(0);
    expect(pitchRowIndex(21)).toBe(102);
    expect(pitchToViewY(76, 38)).toBe(14);
    expect(pitchToViewY(53, 38)).toBe(378);
    expect(pitchToViewY(21, 76)).toBe(378);
    expect(viewYToPitch(378, 38)).toBe(53);
    expect(viewYToPitch(pitchToViewY(60, 38), 38)).toBe(60);
    expect(viewYToPitch(14, 76)).toBe(43);
  });

  it('masks pure music lyrics with X while keeping punctuation', () => {
    const project = parseDscText(
      JSON.stringify({
        声乐曲: [
          {
            每分钟拍数: 120,
            纯音乐: true,
            乐器: ['MidiInstrument✾defalult✾0'],
            音符: [
              { 音高: 60, 时长: 1, 音节发音: { 休止符: false, 音符显示: '存' } },
              { 音高: 60, 时长: 1, 音节发音: { 休止符: false, 音符显示: '款' } },
              { 音高: 60, 时长: 1, 音节发音: { 休止符: false, 音符显示: '，' } },
              { 音高: 60, 时长: 1, 音节发音: { 休止符: false, 音符显示: '。' } },
            ],
          },
        ],
      }),
    );
    const row = buildRowViews(project).rows[0];
    expect(row.summary).toBe('XX，。');
    expect(row.notes.map((note) => note.display)).toEqual(['X', 'X', '，', '。']);
  });

  it('advances karaoke progress across notes', () => {
    const project = parseDscText(JSON.stringify(sampleProject));
    const row = buildRowViews(project).rows[0];
    expect(karaokeProgress(row, row.startSeconds)).toBe(0);
    expect(karaokeProgress(row, row.endSeconds)).toBe(1);
    expect(karaokeProgress(row, (row.startSeconds + row.endSeconds) / 2)).toBeGreaterThan(0);
  });
});
