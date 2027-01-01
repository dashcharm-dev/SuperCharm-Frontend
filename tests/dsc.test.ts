import { makeBand } from '../src/core/timbreGrab';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createPhonemizerData } from '../src/core/phonemizer';
import { editableStages, interpretProject, parseDscText } from '../src/core/dsc';
import { addDefaultTone, importTips } from '../src/core/importTips';
import type { G2pTable, PhonemizerData } from '../src/core/types';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadData(): PhonemizerData {
  const g2p = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/data/mandarin-g2p.json'), 'utf8'),
  ) as G2pTable;
  const lexicon = JSON.parse(
    zlib
      .gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data/mandarin-lexicon.json.gz')))
      .toString('utf8'),
  ) as Record<string, unknown>;
  return createPhonemizerData(g2p, lexicon);
}

interface GoldenPlan {
  total_samples: number;
  requests: unknown[];
  warnings: string[];
}

describe('dsc standard-request conversion', () => {
  it('groups missing timbres without changing imported rows or unrelated warnings', () => {
    const data = loadData();
    const rows = Array.from({ length: 125 }, () => ({ 音符: [] }));
    const project = { 声乐曲: rows, 自定义: 'keep' };
    const before = JSON.stringify(project);
    const { warnings } = interpretProject(project, data);
    const tips = importTips([...warnings, 'other'], project, () => false);
    expect(tips.other).toEqual(['other']);
    expect(tips.missing.size).toBe(125);
    expect(tips.canAdd).toBe(true);
    expect(importTips(warnings, project, () => true).canAdd).toBe(false);
    expect(JSON.stringify(project)).toBe(before);
  });

  it('only fills blank native roles on request and preserves legacy fields', () => {
    const data = loadData();
    const project = parseDscText(JSON.stringify({
      文件签名: 'dscm', 主版本号: 1, 副版本号: 2, 音色: [], 自定义: 42,
      声乐曲: [
        { 角色: ['', '和声'], 音符: [] }, { 角色: ['原角色'], 音符: [] },
        { 音符: [], 外部: true }, { 纯音乐: true, 音符: [] },
      ],
    }));
    const { warnings } = interpretProject(project, data);
    const tips = importTips(warnings, project, row => !!row.外部);
    expect([...tips.missing]).toEqual([0, 1]);
    expect(addDefaultTone(project, tips.missing)).toBe(true);
    expect(project.声乐曲).toEqual([
      { 角色: ['女生1', '和声', '', '', ''], 音符: [] }, { 角色: ['原角色'], 音符: [] },
      { 音符: [], 外部: true }, { 纯音乐: true, 音符: [] },
    ]);
    expect(project).toMatchObject({ 文件签名: 'dscm', 主版本号: 1, 副版本号: 2, 自定义: 42 });
    expect(addDefaultTone(project, tips.missing)).toBe(false);
    expect(interpretProject(parseDscText(JSON.stringify(project)), data).warnings).toEqual([]);
  });

  it('reports missing curves separately without replacing a custom tone', () => {
    const project = { 音色: [{ 名称: 'Custom' }], 声乐曲: [{ 音符: [] }] };
    const { warnings } = interpretProject(project, loadData());
    const tips = importTips(warnings, project, () => false);
    expect(tips.incomplete.size).toBe(1);
    expect(tips.canAdd).toBe(false);
    expect(tips.other).toEqual([]);
    expect(importTips(warnings, project, () => true).incomplete.size).toBe(0);
  });

  it.each([
    ['日', 'ʐ', 'ʅ', 1000],
    ['人', 'ʐ', 'ɤ', 735],
    ['妈', 'm', 'a', 420],
  ] as const)('sustains a lone voiced consonant in %s (%s)', (lyric, key, vowel, duration) => {
    const stage: Record<string, unknown> = {
      类型: '浊辅音', 开始音标: key, 结束音标: key, 持续时间: duration, 继续: true,
    };
    const syllable = { 核心元音: vowel, 发音详细参数: { 核心发音小段数组: [stage] } };
    const row = { 音符: [
      { 歌词: '好', 时长: 1, 音高: 60 },
      { 歌词: lyric, 时长: 1, 音高: 59, 音节发音: syllable },
      { 歌词: '子', 时长: 1, 音高: 60 },
    ] };
    const data = loadData();
    const request = interpretProject({ 声乐曲: [row] }, data).requests[0];
    expect(request.phoneme_specs.n1).toEqual([expect.objectContaining({ role: 'N', sym: key })]);
    expect(request.baked_stages.n1.core).toMatchObject([{ start_key: key, duration, continues: true }]);
    expect(editableStages(lyric, syllable, data)).toEqual([stage]);
    expect(request.phoneme_specs.n2[0].role).toBe('O');

    // A separate vowel gives the onset its own timing again.
    syllable.发音详细参数.核心发音小段数组.push({
      ...stage, 类型: '普通声带音', 开始音标: vowel, 结束音标: vowel,
    });
    const separate = interpretProject({ 声乐曲: [row] }, data).requests[0];
    expect(separate.phoneme_specs.n1[0].role).toBe('O');
    expect(separate.phoneme_specs.n1.some(spec => spec.role === 'N')).toBe(true);
  });

  it('normalizes legacy plosive transitions without rewriting edited stages', () => {
    const stages = [
      { 类型: '爆破声带音', 开始音标: '釟', 结束音标: '夿', 持续时间: 97 },
      { 类型: '_9546', 开始音标: '夿', 结束音标: 'a', 持续时间: 159, 继续: true, 待续: true },
      { 类型: '普通声带音', 开始音标: 'a', 结束音标: 'i', 持续时间: 744 },
    ];
    const note = { 时长: 1, 音高: 64, 歌词: '白', 音节发音: {
      发音详细参数: { 核心发音小段数组: stages },
    } };
    const plan = interpretProject({ 声乐曲: [{ 音符: [note] }] }, loadData());
    expect(plan.requests[0].baked_stages.n0.core[1]).toMatchObject({
      type: 'voiced_plosive_to_vowel', start_key: '夿', end_key: 'a', duration: 159,
      continues: true, to_continue: true,
    });
    expect(stages[1].类型).toBe('_9546');
  });

  it('fills empty pronunciation details from templates while preserving transitions', () => {
    const data = loadData();
    data.stageTemplates = JSON.parse(fs.readFileSync(
      path.join(ROOT, 'public/data/mandarin-stage-templates.json'), 'utf8')).templates;
    const syllable = { 原生表音法的音节: 'gong1', 发音详细参数: {
      核心发音小段数组: [],
      后面的音节过度发音小段: { 用于过度时使能: true, 持续时间: 180, 开始音标: 'u', 结束音标: 'i' },
    } };
    const note = { 时长: 1, 音高: 64, 歌词: '公', 音节发音: syllable };
    const plan = interpretProject({ 声乐曲: [{ 音符: [note] }] }, data);
    expect(plan.requests[0].baked_stages.n0.core).toHaveLength(3);
    expect(plan.requests[0].following_transitions.n0).toMatchObject({ enabled: true, duration: 180 });
    expect(syllable.发音详细参数.核心发音小段数组).toEqual([]);
  });

  it('round-trips edited stage geometry and keeps the source template intact', () => {
    const data = loadData();
    data.stageTemplates = JSON.parse(fs.readFileSync(
      path.join(ROOT, 'public/data/mandarin-stage-templates.json'), 'utf8')).templates;
    const stages = editableStages('公', { 原生表音法的音节: 'gong1' }, data);
    expect(stages).toHaveLength(3);
    expect(stages[0].音量包络).toHaveProperty('中间位置x');
    stages[2].开始控制点时间 = .42;
    const syllable = JSON.parse(JSON.stringify({ 发音详细参数: { 核心发音小段数组: stages } }));
    expect(editableStages('公', syllable, data)[2].开始控制点时间).toBe(.42);
    expect(data.stageTemplates?.gong.stages[2].sct).toBe(.3);
  });

  it('matches the Python dsc_interpreter golden plan', () => {
    const data = loadData();
    const projectText = fs.readFileSync(
      path.join(ROOT, 'tests/fixtures/sample-project.json'),
      'utf8',
    );
    const golden = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'tests/fixtures/sample-plan.json'), 'utf8'),
    ) as GoldenPlan;
    const plan = interpretProject(parseDscText(projectText), data);
    expect(plan.totalSamples).toBe(golden.total_samples);
    expect(plan.totalSeconds).toBeCloseTo(golden.total_samples / 16000, 12);
    expect(plan.warnings).toEqual(golden.warnings);
    expect(plan.requests).toEqual(golden.requests);
  });

  it('converts technique times from beats to absolute seconds and keeps row-local clear flags', () => {
    const data = loadData();
    const projectText = fs.readFileSync(
      path.join(ROOT, 'tests/fixtures/sample-project.json'),
      'utf8',
    );
    const plan = interpretProject(parseDscText(projectText), data);
    const request = plan.requests[0];
    expect(request.notes[0].put_clear_in_previous_note).toBe(true);
    expect(request.notes[1].put_clear_in_previous_note).toBe(true);
    expect(request.techniques[0]).toMatchObject({
      type: 'trill',
      start: 0.05,
      end: 0.3,
      peak_at: 0.15,
    });
  });

  it('rejects projects without 声乐曲', () => {
    const data = loadData();
    expect(() => interpretProject({}, data)).toThrow('missing 声乐曲 array');
  });

  it('strips a UTF-8 BOM when parsing .dsc text', () => {
    const parsed = parseDscText('\uFEFF{"歌曲名称":"x"}');
    expect(parsed['歌曲名称']).toBe('x');
  });
});

it('keeps captured recordings separate from synthesized curves', () => {
  const project = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/sample-project.json'), 'utf8'));
  const tone = project.音色[0];
  tone.类型 = '攫取';
  tone.音色 = { 采样频率: 16000, 原始数据: 'AA==', N倍频数组: [makeBand(4, 2003, 220)] };
  const before = JSON.stringify(project);
  const request = interpretProject(project, loadData()).requests[0];
  expect(request.timbre).toBeUndefined();
  expect(request.recording?.regions[0]).toMatchObject({
    start: 4, end: 2003, start_hz: 220, end_hz: 220, multiplier: 1,
  });
  expect(request.recording?.regions[0].enabled).toEqual(Array(50).fill(true));
  expect(JSON.stringify(project)).toBe(before);
});

it('does not silently substitute a computed voice for invalid thickness data', () => {
  const project = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/sample-project.json'), 'utf8'));
  const tone = project.音色[0];
  tone.类型 = '厚度';
  tone.音色 = { 数据: 'AA==' };
  const request = interpretProject(project, loadData()).requests[0];
  expect(request.unsupportedThickness).toBe(tone.名称);
  expect(request.timbre).toBeUndefined();
});

it('defaults missing transition durations to 0.09375 beats in the request', () => {
  const project = {
    声乐曲: [
      {
        每分钟拍数: 120,
        音符: [
          {
            音高: 60,
            时长: 1,
            连音: false,
            歌词: '就',
            音节发音: {
              休止符: false,
              音符显示: '就',
              核心元音: 'o',
              发音详细参数: {
                核心发音小段数组: [
                  {
                    类型: '普通声带音',
                    开始音标: 'o',
                    结束音标: 'o',
                    持续时间: 1000,
                    继续: true,
                    待续: false,
                  },
                ],
                后面的音节过度发音小段: null,
              },
            },
          },
        ],
      },
    ],
  };
  const request = interpretProject(project, loadData()).requests[0];
  expect(request.notes[0].transition_left_seconds).toBeCloseTo(0.046875, 12);
  expect(request.notes[0].transition_right_seconds).toBeCloseTo(0.046875, 12);
});

it('extends a tied syllable across following tie notes and keeps their pitch track', () => {
  const syllable = (display: string, nucleus: string, toContinue: boolean) => ({
    休止符: false,
    音符显示: display,
    核心元音: nucleus,
    发音详细参数: {
      核心发音小段数组: [
        {
          类型: '普通声带音',
          开始音标: nucleus,
          结束音标: nucleus,
          持续时间: 1000,
          继续: true,
          待续: toContinue,
        },
      ],
      后面的音节过度发音小段: null,
    },
  });
  const project = {
    声乐曲: [
      {
        每分钟拍数: 120,
        音符: [
          {
            音高: 60,
            时长: 1,
            连音: false,
            左侧过度时长: 0,
            右侧过度时长: 0.05,
            音节发音: syllable('一', 'i', false),
          },
          {
            音高: 64,
            时长: 0.5,
            连音: true,
            左侧过度时长: 0.05,
            右侧过度时长: 0,
            音节发音: { 休止符: false, 音符显示: '', 原文: '' },
          },
          {
            音高: 62,
            时长: 0.5,
            连音: false,
            左侧过度时长: 0,
            右侧过度时长: 0,
            音节发音: syllable('二', 'a', false),
          },
        ],
      },
    ],
  };
  const request = interpretProject(project, loadData()).requests[0];
  expect(request.notes.map((note) => note.id)).toEqual(['n0', 'n2']);
  expect(request.notes[0].start_seconds).toBe(0);
  expect(request.notes[0].end_seconds).toBeCloseTo(0.75, 12);
  expect(request.notes[1].start_seconds).toBeCloseTo(0.75, 12);
  expect(request.notes[1].end_seconds).toBeCloseTo(1, 12);
  expect(request.pitch_notes).toEqual([
    {
      midi: 60,
      start_seconds: 0,
      end_seconds: 0.5,
      transition_left_seconds: 0,
      transition_right_seconds: 0.025,
    },
    {
      midi: 64,
      start_seconds: 0.5,
      end_seconds: 0.75,
      transition_left_seconds: 0.025,
      transition_right_seconds: 0,
    },
    {
      midi: 62,
      start_seconds: 0.75,
      end_seconds: 1,
      transition_left_seconds: 0,
      transition_right_seconds: 0,
    },
  ]);
});
