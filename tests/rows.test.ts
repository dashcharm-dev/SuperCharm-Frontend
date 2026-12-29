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
  viewYToPitchExact,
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

  it('defaults missing note transitions to 0.09375 beats but keeps explicit zeros', () => {
    const project = parseDscText(
      JSON.stringify({
        声乐曲: [
          {
            每分钟拍数: 120,
            音符: [
              { 音高: 60, 时长: 1, 连音: false, 休止符: false, 歌词: '就' },
              {
                音高: 62,
                时长: 1,
                连音: false,
                休止符: false,
                歌词: '是',
                左侧过度时长: 0,
                右侧过度时长: 0,
              },
            ],
          },
        ],
      }),
    );
    const notes = buildRowViews(project).rows[0].notes;
    expect(notes[0].transitionLeftSeconds).toBeCloseTo(0.09375, 12);
    expect(notes[0].transitionRightSeconds).toBeCloseTo(0.09375, 12);
    expect(notes[1].transitionLeftSeconds).toBe(0);
    expect(notes[1].transitionRightSeconds).toBe(0);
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

  it('parses original row markers and inverts continuous staff coordinates', () => {
    const project = parseDscText(
      JSON.stringify({
        声乐曲: [
          {
            每分钟拍数: 120,
            标记: [
              {
                时间: 1.25,
                音高: 60.5,
                图标: '旗子',
                不透明: 0.75,
                色相: -0.5,
                内容: '高潮',
              },
            ],
            音符: [],
          },
        ],
      }),
    );
    const row = buildRowViews(project).rows[0];
    expect(row.markers).toEqual([
      {
        rawIndex: 0,
        time: 1.25,
        pitch: 60.5,
        icon: '旗子',
        opacity: 0.75,
        hue: -0.5,
        content: '高潮',
      },
    ]);
    const y = pitchToViewY(60.5, STAFF_SCROLL_ROW_DEFAULT);
    expect(viewYToPitchExact(y, STAFF_SCROLL_ROW_DEFAULT)).toBeCloseTo(60.5, 9);
  });

  it('holds subtitle progress across silent gaps and refreshes cached text widths', () => {
    const row = buildRowViews(parseDscText(JSON.stringify(sampleProject))).rows[0];
    const note = row.notes[0];
    row.startSeconds = 0;
    row.endSeconds = 3;
    row.summary = 'ab';
    row.notes = [
      { ...note, display: 'a', summaryStart: 0, summaryEnd: 1, startSeconds: 0, endSeconds: 1 },
      { ...note, display: '', summaryStart: 1, summaryEnd: 1, startSeconds: 1, endSeconds: 2 },
      { ...note, display: 'b', summaryStart: 1, summaryEnd: 2, startSeconds: 2, endSeconds: 3 },
    ];
    expect(karaokeProgress(row, 1.5)).toBeCloseTo(0.5);
    row.summary = '字b';
    expect(karaokeProgress(row, 1.5)).toBeCloseTo(1 / 1.55);
    row.summary = '🍎b';
    row.notes[0].summaryEnd = 2;
    row.notes[2].summaryStart = 2;
    row.notes[2].summaryEnd = 3;
    expect(karaokeProgress(row, 2.5)).toBeCloseTo(0.75);
  });

  it('advances karaoke progress across notes', () => {
    const project = parseDscText(JSON.stringify(sampleProject));
    const row = buildRowViews(project).rows[0];
    expect(karaokeProgress(row, row.startSeconds)).toBe(0);
    expect(karaokeProgress(row, row.endSeconds)).toBe(1);
    expect(karaokeProgress(row, (row.startSeconds + row.endSeconds) / 2)).toBeGreaterThan(0);
  });
});
