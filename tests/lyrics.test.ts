import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createPhonemizerData } from '../src/core/phonemizer';
import { applyLyricToRow, createBlankProject, createBlankRow } from '../src/core/lyrics';
import { buildRowViews } from '../src/core/rows';
import { autoComposeProject } from '../src/core/autocompose';
import { interpretProject } from '../src/core/dsc';
import type { G2pTable, PhonemizerData, StageTemplate } from '../src/core/types';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readGzipJson<T>(relative: string): T {
  return JSON.parse(
    zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data', relative))).toString('utf8'),
  ) as T;
}

let segmentitLoaded = false;
function loadSegmentit(): void {
  if (segmentitLoaded) return;
  const source = fs.readFileSync(path.join(ROOT, 'public/vendor/segmentit.js'), 'utf8');
  const context: Record<string, unknown> = {};
  context.self = context;
  vm.createContext(context);
  vm.runInContext(source, context);
  (globalThis as unknown as Record<string, unknown>).Segmentit = context.Segmentit;
  segmentitLoaded = true;
}

let legacyPronunciationLoaded = false;
function loadLegacyPronunciation(): void {
  if (legacyPronunciationLoaded) return;
  const source = fs.readFileSync(
    path.join(ROOT, 'public/vendor/legacy-pronunciation.js'),
    'utf8',
  );
  const context: Record<string, unknown> = { console };
  context.self = context;
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(source, context);
  (globalThis as unknown as Record<string, unknown>).LegacyPronunciation =
    context.LegacyPronunciation;
  legacyPronunciationLoaded = true;
}

function loadData(): PhonemizerData {
  loadSegmentit();
  loadLegacyPronunciation();
  const g2p = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/data/mandarin-g2p.json'), 'utf8'),
  ) as G2pTable;
  const lexicon = JSON.parse(
    zlib
      .gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data/mandarin-lexicon.json.gz')))
      .toString('utf8'),
  ) as Record<string, unknown>;
  const data = createPhonemizerData(g2p, lexicon);
  const templates = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/data/mandarin-stage-templates.json'), 'utf8'),
  ) as { templates?: Record<string, StageTemplate> };
  data.stageTemplates = templates.templates;
  data.pinyin = {
    pinyinDict: readGzipJson('pinyin-dict.json.gz'),
    pinyinPhrases: readGzipJson('pinyin-phrases.json.gz'),
    chineseSimplified: readGzipJson('chinese-simplified.json.gz'),
  };
  const englishEntries = readGzipJson<Array<[string, import('../src/core/types').EnglishWordSyllable[]]>>(
    'english-word-map.json.gz',
  );
  const englishExtraEntries = readGzipJson<Array<[string, import('../src/core/types').EnglishWordSyllable[]]>>(
    'english-word-map-extra.json.gz',
  );
  const englishWords = new Map(englishExtraEntries);
  for (const entry of englishEntries) englishWords.set(entry[0], entry[1]);
  data.englishWords = englishWords;
  const cantoneseEntries = readGzipJson<Array<[string, string]>>('cantonese-word-map.json.gz');
  data.cantoneseWords = new Map(cantoneseEntries);
  return data;
}

describe('lyric input parsing', () => {
  const data = loadData();

  it('creates the original fresh project/row defaults', () => {
    const project = createBlankProject({ language: 'chinese', title: 'demo', now: 123 });
    expect(project['歌曲名称']).toBe('demo');
    expect(project['正在编辑的行的索引']).toBe(0);
    const rows = project['声乐曲'] as Array<Record<string, unknown>>;
    expect(rows).toHaveLength(1);
    const row = rows[0];
    expect(row['语种']).toBe('chinese');
    expect(row['每分钟拍数']).toBe(88);
    expect(row['角色']).toEqual(['女生1', '', '', '', '']);
    expect((row['自动谱曲'] as Record<string, unknown>)['自然段开始']).toBe(true);
    expect((row['自动谱曲'] as Record<string, unknown>)['眼睛曲线名称']).toBe('单眼最高点偏左');
  });

  it('turns Chinese lyrics into one note per syllable and rests for punctuation', () => {
    const row = createBlankRow('chinese', true, 0);
    const text = '今天我老公回家，累了一天。';
    applyLyricToRow(row, text, 'chinese', data);
    const notes = row['音符'] as Array<Record<string, unknown>>;
    expect(notes).toHaveLength(13);
    const displays = notes.map((note) => (note['音节发音'] as Record<string, unknown>)['音符显示']);
    expect(displays.join('')).toBe(text);
    const rests = notes.map((note) => (note['音节发音'] as Record<string, unknown>)['休止符']);
    expect(rests).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      false,
      true,
    ]);
    for (const note of notes) {
      expect(note['音高']).toBe(60);
      expect(note['时长']).toBe(0.5);
      expect(note['左侧过度时长']).toBe(0.09375);
      expect(note['右侧过度时长']).toBe(0.09375);
      expect(note['左侧吐字自动']).toBe(true);
      expect(note['右侧吐字自动']).toBe(true);
    }
    const first = notes[0]['音节发音'] as Record<string, unknown>;
    expect(first['发音详细参数']).toBeTruthy();
    expect(first['原生表音法的音节']).toBe('jin1');
    expect(first['左核心辅音']).toBe('tɕ');
    expect(first['核心元音']).toBe('i');
    expect(first['右核心辅音']).toBe('n');
    expect(first['原文']).toBe('今');
    expect(first['词的结束']).toBe(false);
    expect((notes[1]['音节发音'] as Record<string, unknown>)['词的结束']).toBe(true);
    expect((notes[1]['音节发音'] as Record<string, unknown>)['原文重复序号']).toBe(1);
    expect((notes[11]['音节发音'] as Record<string, unknown>)['原文重复序号']).toBe(2);
    expect((notes[2]['音节发音'] as Record<string, unknown>)['词的结束']).toBe(true);
    expect((notes[3]['音节发音'] as Record<string, unknown>)['词的结束']).toBe(false);
    expect((notes[4]['音节发音'] as Record<string, unknown>)['词的结束']).toBe(true);
    const rest = notes[7]['音节发音'] as Record<string, unknown>;
    expect(rest['音符显示']).toBe('，');
    expect(rest['原文']).toBe('，');
    expect(rest['左核心辅音']).toBe('');
    expect(notes[7]['自动谱曲']).toMatchObject({ 节拍结束: false });
  });

  it('clears notes for empty lyrics and handles punctuation-only lyrics', () => {
    const row = createBlankRow('chinese', true, 0);
    applyLyricToRow(row, '今天', 'chinese', data);
    applyLyricToRow(row, '', 'chinese', data);
    expect(row['音符']).toEqual([]);

    applyLyricToRow(row, '今天', 'chinese', data);
    applyLyricToRow(row, '。', 'chinese', data);
    const notes = row['音符'] as Array<Record<string, unknown>>;
    expect(notes).toHaveLength(1);
    expect((notes[0]['音节发音'] as Record<string, unknown>)['休止符']).toBe(true);
    expect((notes[0]['音节发音'] as Record<string, unknown>)['音符显示']).toBe('。');

    const restNote = notes[0];
    restNote['音高'] = 64;
    applyLyricToRow(row, '，。', 'chinese', data);
    const reused = row['音符'] as Array<Record<string, unknown>>;
    expect(reused).toHaveLength(1);
    expect(reused[0]['音高']).toBe(64);
    expect((reused[0]['音节发音'] as Record<string, unknown>)['音符显示']).toBe('，。');
  });

  it('creates tied notes for the tie marker', () => {
    const row = createBlankRow('chinese', true, 0);
    applyLyricToRow(row, '今⌒天', 'chinese', data);
    const notes = row['音符'] as Array<Record<string, unknown>>;
    expect(notes).toHaveLength(3);
    expect((notes[0]['音节发音'] as Record<string, unknown>)['后面连音数量']).toBe(1);
    expect(notes[1]['连音']).toBe(true);
    expect((notes[1]['音节发音'] as Record<string, unknown>)['音符显示']).toBe('');
    expect((notes[2]['音节发音'] as Record<string, unknown>)['音符显示']).toBe('天');
    expect((notes[2]['音节发音'] as Record<string, unknown>)['后面连音数量']).toBe(0);

    applyLyricToRow(row, '今⌒⌒天', 'chinese', data);
    const doubleTied = row['音符'] as Array<Record<string, unknown>>;
    expect(doubleTied).toHaveLength(4);
    expect((doubleTied[0]['音节发音'] as Record<string, unknown>)['后面连音数量']).toBe(2);
    expect(doubleTied[1]['连音']).toBe(true);
    expect(doubleTied[2]['连音']).toBe(true);
  });

  it('keeps existing note melody and durations for unchanged syllables when editing lyrics', () => {
    const row = createBlankRow('chinese', true, 0);
    applyLyricToRow(row, '买房', 'chinese', data);
    const initial = row['音符'] as Array<Record<string, unknown>>;
    initial[0]['音高'] = 65;
    initial[0]['时长'] = 1;
    initial[1]['音高'] = 67;
    initial[1]['时长'] = 2;
    initial[1]['注释'] = 'keep me';

    applyLyricToRow(row, '买房不要', 'chinese', data);
    const notes = row['音符'] as Array<Record<string, unknown>>;
    expect(notes).toHaveLength(4);
    expect(notes[0]['音高']).toBe(65);
    expect(notes[0]['时长']).toBe(1);
    expect(notes[1]['音高']).toBe(67);
    expect(notes[1]['时长']).toBe(2);
    expect(notes[1]['注释']).toBe('keep me');
    expect(notes[2]['音高']).toBe(60);
    expect(notes[2]['时长']).toBe(0.5);
  });

  it('handles non-Chinese lyric languages without losing the input text', () => {
    const row = createBlankRow('english', true, 0);
    applyLyricToRow(row, 'hello world', 'english', data);
    let notes = row['音符'] as Array<Record<string, unknown>>;
    expect(notes).toHaveLength(3);
    expect(notes.map((note) => (note['音节发音'] as Record<string, unknown>)['音符显示'])).toEqual([
      'hel',
      'lo',
      'world',
    ]);
    expect(notes.map((note) => (note['音节发音'] as Record<string, unknown>)['原文'])).toEqual([
      'hello',
      'hello',
      'world',
    ]);
    expect(row['语种']).toBe('english');

    applyLyricToRow(row, 'こんにちは', 'japanese', data);
    notes = row['音符'] as Array<Record<string, unknown>>;
    expect(notes).toHaveLength(5);
    expect(row['语种']).toBe('japanese');
  });

  it('fills English words missing from the legacy short map with complete pronunciation', () => {
    const row = createBlankRow('english', true, 0);
    applyLyricToRow(row, 'this is a test', 'english', data);
    const notes = row['音符'] as Array<Record<string, unknown>>;
    expect(notes).toHaveLength(4);
    const syllables = notes.map((note) => note['音节发音'] as Record<string, unknown>);
    expect(syllables.map((syllable) => syllable['音符显示'])).toEqual([
      'this',
      'is',
      'a',
      'test',
    ]);
    expect(syllables[0]['左核心辅音']).toBe('ð');
    expect(syllables[0]['核心元音']).toBe('i');
    expect(syllables[0]['右附属辅音']).toBe('s');
    expect(syllables[3]['左核心辅音']).toBe('tʰ');
    expect(syllables[3]['核心元音']).toBe('ɛ');
    expect(syllables[3]['右附属辅音']).toBe('stʰ');
    for (const syllable of syllables) {
      expect(syllable['发音详细参数']).toBeTruthy();
    }
    const plan = interpretProject({ 声乐曲: [row] }, data);
    for (let index = 0; index < 4; index += 1) {
      expect(plan.requests[0]?.baked_stages[`n${index}`]?.core.length).toBeGreaterThan(0);
    }
    const rowView = buildRowViews({ 声乐曲: [row] }).rows[0];
    expect(rowView.summary).toBe('this is a test');
  });

  it('matches the original English syllable fields from the genuine fixture', () => {
    const fixture = JSON.parse(
      zlib
        .gunzipSync(
          fs.readFileSync(path.join(ROOT, 'tests/fixtures/autocompose/genuine-try.input.json.gz')),
        )
        .toString('utf8'),
    ) as { 声乐曲: Array<Record<string, unknown>> };
    const expectedNotes = fixture['声乐曲'][0]['音符'] as Array<Record<string, unknown>>;
    const row = createBlankRow('english', true, 0);
    applyLyricToRow(row, 'Would you, just give it a chance', 'english', data);
    const actualNotes = row['音符'] as Array<Record<string, unknown>>;
    expect(actualNotes).toHaveLength(expectedNotes.length);
    for (let index = 0; index < expectedNotes.length; index += 1) {
      const actual = actualNotes[index]['音节发音'] as Record<string, unknown>;
      const expected = expectedNotes[index]['音节发音'] as Record<string, unknown>;
      for (const key of [
        '休止符',
        '左附属辅音',
        '左核心辅音',
        '核心元音',
        '右核心辅音',
        '右附属辅音',
        '原生表音法的音节',
        '音符显示',
        '辅助显示',
        '原文',
        '分身',
        '原文重复序号',
        '句子中的位置',
        '词的结束',
      ]) {
        expect(actual[key], `note ${index} ${key}`).toEqual(expected[key]);
      }
    }
    const rowView = buildRowViews({ 声乐曲: [row] }).rows[0];
    expect(rowView.summary).toBe('Would you, just give it a chance');
  });

  it('regenerates the original detailed pronunciation parameters from a stripped fixture', () => {
    const fixture = JSON.parse(
      zlib
        .gunzipSync(
          fs.readFileSync(path.join(ROOT, 'tests/fixtures/autocompose/genuine-try.expected.json.gz')),
        )
        .toString('utf8'),
    ) as { 声乐曲: Array<Record<string, unknown>> };
    const stripped = JSON.parse(JSON.stringify(fixture)) as { 声乐曲: Array<Record<string, unknown>> };
    for (const row of stripped['声乐曲']) {
      for (const note of (row['音符'] as Array<Record<string, unknown>>) ?? []) {
        const syllable = note['音节发音'] as Record<string, unknown>;
        delete syllable['发音详细参数'];
      }
    }
    const legacy = (globalThis as unknown as {
      LegacyPronunciation: { attachToRow: (row: Record<string, unknown>) => void };
    }).LegacyPronunciation;
    for (const row of stripped['声乐曲']) legacy.attachToRow(row);
    expect(stripped['声乐曲'].map((row) => row['音符'])).toEqual(
      fixture['声乐曲'].map((row) => row['音符']),
    );
  });

  it('produces a renderable and synthesizable project after lyric commit', () => {
    const project = createBlankProject({ language: 'chinese', title: '', now: 0 });
    const row = (project['声乐曲'] as Array<Record<string, unknown>>)[0];
    const text = '今天我老公回家，累了一天。';
    applyLyricToRow(row, text, 'chinese', data);
    const view = buildRowViews(project);
    expect(view.rows).toHaveLength(1);
    expect(view.rows[0].summary).toBe(text);
    expect(view.rows[0].notes).toHaveLength(13);
    expect(view.rows[0].notes[7].rest).toBe(true);
    expect(view.rows[0].totalBeats).toBe(6.5);
    const plan = interpretProject(project, data);
    expect(plan.requests).toHaveLength(1);
    expect(plan.requests[0].notes).toHaveLength(11);
    expect(plan.totalSeconds).toBeGreaterThan(0);
    const baked = plan.requests[0].baked_stages;
    expect(Object.keys(baked)).toHaveLength(11);
    expect(baked['n0'].core.map((segment) => segment.type)).toEqual([
      'clear_fricative',
      'voiced_consonant_after_voiceless',
      'voiced_core',
      'voiced_consonant',
    ]);
    expect(baked['n0'].core.every((segment) => segment.duration > 0)).toBe(true);
    expect(baked['n0'].core[0].volume_envelope?.length).toBe(3);

    const composed = autoComposeProject(project, 0);
    expect(composed.warnings).toEqual([]);
    expect(composed.success).toBe(true);
    expect(buildRowViews(project).rows.length).toBeGreaterThan(0);
  });
});
