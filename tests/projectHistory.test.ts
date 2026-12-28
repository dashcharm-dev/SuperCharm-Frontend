import { describe, expect, it } from 'vitest';
import { ProjectHistory, normalizeProjectJson } from '../src/core/projectHistory';
import {
  parseCopiedScoreNotes,
  serializeCopiedScoreNotes,
} from '../src/core/noteClipboard';

describe('project history', () => {
  it('keeps imported audio independent of edits, replacement, removal and redo', () => {
    const history = new ProjectHistory();
    const project = { 全局音频: { 原始数据: 'AAAA', 音量: 1 }, n: 1 };
    history.reset(project);
    project.全局音频.音量 = 0.5;
    history.push(project);
    project.全局音频.原始数据 = 'BBBB';
    history.push(project);
    project.全局音频.原始数据 = '';
    history.push(project);
    expect(history.undo()).toMatchObject({ 全局音频: { 原始数据: 'BBBB', 音量: 0.5 } });
    expect(history.undo()).toMatchObject({ 全局音频: { 原始数据: 'AAAA', 音量: 0.5 } });
    expect(history.undo()).toMatchObject({ 全局音频: { 原始数据: 'AAAA', 音量: 1 } });
    history.redo();
    history.redo();
    expect(history.redo()).toEqual(project);
  });

  it('ignores timestamps, markers and comments when deciding duplicate snapshots', () => {
    const history = new ProjectHistory();
    const base = {
      声乐曲: [{ 音符: [{ 音高: 60, 注释: 'a', 标记: [1] }], 最后编辑时间: 100 }],
    };
    history.reset(base);
    history.push({
      声乐曲: [{ 音符: [{ 音高: 60, 注释: 'b', 标记: [2] }], 最后编辑时间: 200 }],
    });
    expect(history.canUndo).toBe(false);
    history.push({ 声乐曲: [{ 音符: [{ 音高: 62, 注释: 'b', 标记: [2] }], 最后编辑时间: 200 }] });
    expect(history.canUndo).toBe(true);
    const undone = history.undo() as { 声乐曲: Array<{ 音符: Array<{ 音高: number }> }> };
    expect(undone.声乐曲[0].音符[0].音高).toBe(60);
    expect(history.canRedo).toBe(true);
    const redone = history.redo() as { 声乐曲: Array<{ 音符: Array<{ 音高: number }> }> };
    expect(redone.声乐曲[0].音符[0].音高).toBe(62);
  });

  it('keeps at most 30 undo steps', () => {
    const history = new ProjectHistory();
    history.reset({ n: 0 });
    for (let i = 1; i <= 40; i += 1) history.push({ n: i });
    let steps = 0;
    while (history.undo()) steps += 1;
    expect(steps).toBe(29);
  });

  it('normalizes escaped comment strings', () => {
    const a = normalizeProjectJson('{"注释":"a\\"b","最后编辑时间":5}');
    const b = normalizeProjectJson('{"注释":"x","最后编辑时间":9}');
    expect(a).toBe(b);
  });
});

describe('score note clipboard', () => {
  it('round-trips the original four copied fields', () => {
    const text = serializeCopiedScoreNotes([
      {
        midi: 60.5,
        durationBeats: 0.5,
        transitionLeftSeconds: 0.09375,
        transitionRightSeconds: 0.125,
      },
    ]);
    expect(parseCopiedScoreNotes(text)).toEqual([
      {
        midi: 60.5,
        durationBeats: 0.5,
        leftTransition: 0.09375,
        rightTransition: 0.125,
      },
    ]);
  });

  it('rejects unrelated clipboard content', () => {
    expect(parseCopiedScoreNotes('hello')).toBeNull();
    expect(parseCopiedScoreNotes('{"type":"line"}')).toBeNull();
  });
});
