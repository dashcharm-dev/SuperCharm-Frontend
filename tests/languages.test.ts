import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { createPhonemizerData } from '../src/core/phonemizer';
import { analyzeLyrics, applyLyricToRow, createBlankRow } from '../src/core/lyrics';
import { setJapaneseTokenizer } from '../src/core/japaneseTokenizer';
import type { G2pTable, PhonemizerData, StageTemplate } from '../src/core/types';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function readGzipJson<T>(relative: string): T {
  return JSON.parse(
    zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data', relative))).toString('utf8'),
  ) as T;
}

function loadData(): PhonemizerData {
  const source = fs.readFileSync(path.join(ROOT, 'public/vendor/segmentit.js'), 'utf8');
  const context: Record<string, unknown> = {};
  context.self = context;
  new Function('self', source)(context);
  (globalThis as unknown as Record<string, unknown>).Segmentit = context.Segmentit;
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
  const englishWords = new Map(
    readGzipJson<Array<[string, import('../src/core/types').EnglishWordSyllable[]]>>(
      'english-word-map-extra.json.gz',
    ),
  );
  for (const entry of readGzipJson<
    Array<[string, import('../src/core/types').EnglishWordSyllable[]]>
  >('english-word-map.json.gz')) {
    englishWords.set(entry[0], entry[1]);
  }
  data.englishWords = englishWords;
  data.cantoneseWords = new Map(readGzipJson<Array<[string, string]>>('cantonese-word-map.json.gz'));
  return data;
}

function loadLegacyPronunciation(): void {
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
}

async function loadKuromoji(): Promise<void> {
  class FileXmlHttpRequest {
    status = 200;
    response: ArrayBuffer | null = null;
    responseType = '';
    private url = '';
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;

    open(_method: string, url: string): void {
      this.url = url;
    }

    setRequestHeader(): void {
      // no-op
    }

    send(): void {
      const file = path.join(ROOT, 'public/kuromoji', path.basename(this.url));
      const buffer = fs.readFileSync(file);
      this.response = buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ) as ArrayBuffer;
      this.onload?.();
    }
  }
  (globalThis as unknown as Record<string, unknown>).XMLHttpRequest = FileXmlHttpRequest;
  const kuromojiSource = fs.readFileSync(path.join(ROOT, 'public/kuromoji/kuromoji.js'), 'utf8');
  const sandbox: Record<string, unknown> = {
    module: { exports: {} },
    exports: {},
    require,
    console,
    setTimeout,
    clearTimeout,
    setImmediate,
    XMLHttpRequest: FileXmlHttpRequest,
  };
  vm.runInNewContext(kuromojiSource, sandbox);
  const kuromoji = (sandbox.module as { exports: unknown }).exports as {
    builder: (options: { dicPath: string }) => {
      build: (
        callback: (error: unknown, tokenizer?: import('../src/core/japaneseTokenizer').KuromojiTokenizer) => void,
      ) => void;
    };
  };
  const tokenizer = await new Promise<import('../src/core/japaneseTokenizer').KuromojiTokenizer>(
    (resolve, reject) => {
      kuromoji.builder({ dicPath: '/kuromoji/' }).build((error, built) => {
        if (error || !built) reject(error ?? new Error('kuromoji build failed'));
        else resolve(built);
      });
    },
  );
  setJapaneseTokenizer(tokenizer);
}

describe('multilingual lyric parsing', () => {
  let data: PhonemizerData;

  beforeAll(async () => {
    data = loadData();
    loadLegacyPronunciation();
    await loadKuromoji();
  });

  it('converts Japanese kanji/kana to the original mora phoneme fields', () => {
    const row = createBlankRow('japanese', true, 0);
    applyLyricToRow(row, 'こんなこといいなできたらいいな', 'japanese', data);
    const notes = row['音符'] as Array<Record<string, unknown>>;
    const expected = JSON.parse(
      zlib
        .gunzipSync(
          fs.readFileSync(
            path.join(ROOT, 'tests/fixtures/autocompose/genuine-doraemon.expected.json.gz'),
          ),
        )
        .toString('utf8'),
    ) as { 声乐曲: Array<Record<string, unknown>> };
    const expectedNotes = expected['声乐曲'][0]['音符'] as Array<Record<string, unknown>>;
    expect(notes).toHaveLength(expectedNotes.length);
    for (let index = 0; index < notes.length; index += 1) {
      const actual = notes[index]['音节发音'] as Record<string, unknown>;
      const want = expectedNotes[index]['音节发音'] as Record<string, unknown>;
      expect({
        display: actual['音符显示'],
        origin: actual['原文'],
        native: actual['原生表音法的音节'],
        onset: actual['左核心辅音'],
        nucleus: actual['核心元音'],
        coda: actual['右核心辅音'],
        continuation: actual['分身'],
        wordEnd: actual['词的结束'],
        rest: actual['休止符'],
        aux: actual['辅助显示'],
      }).toEqual({
        display: want['音符显示'],
        origin: want['原文'],
        native: want['原生表音法的音节'],
        onset: want['左核心辅音'],
        nucleus: want['核心元音'],
        coda: want['右核心辅音'],
        continuation: want['分身'],
        wordEnd: want['词的结束'],
        rest: want['休止符'],
        aux: want['辅助显示'],
      });
      expect(actual['发音详细参数']).toEqual(want['发音详细参数']);
    }
  });

  it('can generate legacy detailed pronunciation parameters for Japanese', () => {
    const row = createBlankRow('japanese', true, 0);
    applyLyricToRow(row, 'こんなこといいなできたらいいな', 'japanese', data);
    const notes = row['音符'] as Array<Record<string, unknown>>;
    const legacy = (globalThis as unknown as {
      LegacyPronunciation?: {
        generate?: (
          notes: Array<Record<string, unknown>>,
          language: string,
        ) => Array<{ detail: unknown }>;
      };
    }).LegacyPronunciation;
    const results = legacy?.generate?.(notes, 'japanese');
    expect(results).toBeTruthy();
    expect(results?.[0]?.detail).toBeTruthy();
  });

  it('handles compact English punctuation and full-width contractions', () => {
    const parts = analyzeLyrics('Ｄｏｎ’ｔ,stop..now', 'english', data);
    expect(parts.filter((part) => !part.continuation).map((part) => part.origin))
      .toEqual(["Don't", ',', 'stop', '.', '.', 'now']);
    expect(parts.filter((part) => part.rest)).toHaveLength(3);
    expect(parts[0].native).toBe(analyzeLyrics("Don't", 'english', data)[0].native);
  });

  it('keeps hyphens in spelling but out of phonemes', () => {
    const joined = analyzeLyrics('hello-world', 'english', data);
    expect(joined.map((part) => part.display).join('')).toBe('hello-world');
    expect(joined.map((part) => part.native))
      .toEqual(analyzeLyrics('hello world', 'english', data).map((part) => part.native));
  });

  it('normalizes half-width voiced kana and keeps long vowels in mixed lyrics', () => {
    const parts = analyzeLyrics('ｹﾞｰﾑ hello', 'japanese', data);
    expect(parts.slice(0, 3).map((part) => part.native)).toEqual(['ゲ', 'ー', 'ム']);
    expect(parts[1].nucleus).toBe(parts[0].nucleus);
    expect(parts[3].origin).toBe('hello');
  });

  it('reads Japanese kanji words with kuromoji readings', () => {
    const row = createBlankRow('japanese', true, 0);
    applyLyricToRow(row, '世界', 'japanese', data);
    const notes = row['音符'] as Array<Record<string, unknown>>;
    expect(notes.length).toBeGreaterThanOrEqual(2);
    const syllable = notes[0]['音节发音'] as Record<string, unknown>;
    expect(syllable['原文']).toBe('世界');
    expect(String(syllable['原生表音法的音节']).length).toBeGreaterThan(0);
  });

  it('converts Cantonese lyrics with original Cantonese word map and Jyutping phonemes', () => {
    const row = createBlankRow('cantonese', true, 0);
    applyLyricToRow(row, '环房贷我痛', 'cantonese', data);
    const notes = row['音符'] as Array<Record<string, unknown>>;
    expect(notes).toHaveLength(5);
    const syllables = notes.map((note) => note['音节发音'] as Record<string, unknown>);
    expect(syllables.map((item) => item['音符显示'])).toEqual(['环', '房', '贷', '我', '痛']);
    expect(syllables.map((item) => item['原生表音法的音节'])).toEqual([
      'waan4',
      'fong4',
      'taai3',
      'ngo5',
      'tung3',
    ]);
    expect(syllables[0]['左核心辅音']).toBe('w');
    expect(syllables[0]['核心元音']).toBe('a');
    expect(syllables[0]['右核心辅音']).toBe('n');
    expect(syllables[1]['左核心辅音']).toBe('f');
    expect(syllables[1]['核心元音']).toBe('ɔ');
    expect(syllables[1]['右核心辅音']).toBe('ŋ');
    expect(syllables[2]['左核心辅音']).toBe('tʰ');
    expect(syllables[2]['核心元音']).toBe('ai');
    expect(syllables[3]['左核心辅音']).toBe('ŋ');
    expect(syllables[3]['核心元音']).toBe('ɔ');
    expect(syllables[4]['左核心辅音']).toBe('tʰ');
    expect(syllables[4]['核心元音']).toBe('o');
    expect(syllables[4]['右核心辅音']).toBe('ŋ');
  });
});
