import { describe, expect, it } from 'vitest';
import { buildMidiFile, buildMidiString } from '../src/core/midiExport';
import { buildSimplifiedProject } from '../src/core/simpleExport';
import { buildUfdata } from '../src/core/ufdata';

interface TestNote {
  音高: number;
  时长: number;
  连音: boolean;
  音节发音: Record<string, unknown>;
}

interface TestRow {
  语种: string;
  纯音乐?: boolean;
  调号: number;
  每分钟拍数: number;
  乐器?: string[];
  音符: TestNote[];
  [key: string]: unknown;
}

type TestProject = Record<string, unknown> & { 声乐曲: TestRow[] };

function makeProject(): TestProject {
  return {
    文件签名: 'dscm',
    主版本号: 1,
    副版本号: 2,
    歌曲名称: '测试歌',
    文件名: 'test',
    作者: 'a',
    组织: 'b',
    说明: 'c',
    采样频率: 16000,
    正在编辑的行的索引: 0,
    声乐曲: [
      {
        语种: 'chinese',
        调号自动: false,
        调号: 60,
        每分钟拍数: 88,
        说唱: false,
        纯音乐: false,
        角色: ['女生1', '', '', '', ''],
        技巧: [{ 类型: '频率' }],
        歌词之外的字段: 1,
        音符: [
          {
            音高: 60.4,
            时长: 0.5,
            连音: false,
            音节发音: {
              休止符: false,
              音符显示: '你',
              原文: '你',
              原生表音法的音节: 'ni3',
              左附属辅音: 'n',
              核心元音: 'i',
            },
          },
          {
            音高: 62,
            时长: 0.5,
            连音: false,
            音节发音: {
              休止符: true,
              音符显示: '，',
              原文: '，',
              原生表音法的音节: '',
            },
          },
        ],
      },
      {
        语种: 'chinese',
        纯音乐: true,
        乐器: ['MidiInstrument'],
        调号: 62,
        每分钟拍数: 120,
        角色: ['钢琴', '', '', '', ''],
        音符: [{ 音高: 72, 时长: 1, 连音: false, 音节发音: { 休止符: false, 音符显示: 'x' } }],
      },
    ],
    音色: [{ 名称: '女生1' }],
    打节拍: {},
    编曲: {},
    字典: {},
    谱曲: {},
    全局音频: {},
  };
}

describe('simplified project export', () => {
  it('keeps only original _9701 fields and skips pure instrumental rows', () => {
    const out = buildSimplifiedProject(makeProject());
    expect(Object.keys(out)).toEqual([
      '文件签名',
      '主版本号',
      '副版本号',
      '歌曲名称',
      '文件名',
      '作者',
      '组织',
      '说明',
      '正在编辑的行的索引',
      '声乐曲',
      '音色',
    ]);
    const outRows = out['声乐曲'] as Array<Record<string, unknown>>;
    expect(outRows).toHaveLength(1);
    const row = outRows[0];
    expect(Object.keys(row)).toEqual([
      '语种',
      '调号自动',
      '调号',
      '每分钟拍数',
      '说唱',
      '角色',
      '技巧',
      '音符',
    ]);
    expect(row.音符).toEqual([
      { 音高: 60, 时长: 0.5, 连音: false, 休止符: false, 发音: 'ni3', 歌词: '你' },
      { 音高: 62, 时长: 0.5, 连音: false, 休止符: true, 发音: '', 歌词: '，' },
    ]);
  });

  it('uses language specific flattened fields', () => {
    const project = makeProject();
    project.声乐曲[0].语种 = 'japanese';
    project.声乐曲[0].音符 = [
      {
        音高: 60,
        时长: 1,
        连音: false,
        音节发音: { 休止符: false, 音符显示: 'か', 原文: 'か', 分身: 0 },
      },
      {
        音高: 62,
        时长: 1,
        连音: false,
        音节发音: { 休止符: false, 音符显示: '漢', 原文: '漢', 分身: 1 },
      },
    ];
    const simplified = buildSimplifiedProject(project) as {
      声乐曲: Array<{ 音符: Array<Record<string, unknown>> }>;
    };
    const row = simplified.声乐曲[0];
    expect(row.音符[0]).toEqual({
      音高: 60,
      时长: 1,
      连音: false,
      休止符: false,
      歌词: 'か',
      分身: 0,
    });
    expect(row.音符[1]).toEqual({
      音高: 62,
      时长: 1,
      连音: false,
      休止符: false,
      歌词: '漢',
      分身: 1,
    });
  });
});

describe('ufdata export', () => {
  it('writes the original format with pinyin phoneme splitting', () => {
    const text = buildUfdata(makeProject());
    expect(text).toContain('"name": "测试歌"');
    expect(text).toContain(
      '            "key": 60,\r\n            "tickOn": 0,\r\n            "tickOff": 240,\r\n            "lyric": "你",\r\n            "phoneme": "n i"\r\n',
    );
    expect(text).not.toContain('"key": 62');
    expect(JSON.parse(text).project.tempos[0].bpm).toBe(120);
  });

  it('handles japanese kanji and kana', () => {
    const project = makeProject();
    project.声乐曲[0].语种 = 'japanese';
    project.声乐曲[0].音符 = [
      {
        音高: 60,
        时长: 0.5,
        连音: false,
        音节发音: { 休止符: false, 音符显示: 'か', 原文: 'か', 分身: 0, 原生表音法的音节: 'か' },
      },
      {
        音高: 62,
        时长: 0.5,
        连音: false,
        音节发音: { 休止符: false, 音符显示: '漢', 原文: '漢', 分身: 1, 原生表音法的音节: 'かん' },
      },
    ];
    const text = buildUfdata(project);
    expect(text).toContain('"lyric": "か"');
    expect(text).toContain('"phoneme": "k a"');
    expect(text).toContain('"lyric": "漢@1"');
  });
});

describe('midi export', () => {
  it('builds the legacy midi string across rows with rests, ties and rap', () => {
    const project = makeProject();
    const string = buildMidiString(project);
    expect(string).toBe(
      "midi_string_1_0'88" +
        "'0;60;0.5;1;0" +
        "'0;-1;0.5;1;0.5" +
        "'MidiInstrument;74;0.7333333333333333;1;1",
    );
  });

  it('wraps MIDI file header and tempo', () => {
    const bytes = buildMidiFile(makeProject());
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('MThd');
    expect(String.fromCharCode(...bytes.slice(14, 18))).toBe('MTrk');
  });
});
