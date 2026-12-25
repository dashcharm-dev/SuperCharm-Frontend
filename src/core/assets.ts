import { createPhonemizerData } from './phonemizer';
import type {
  EnglishWordSyllable,
  G2pTable,
  PhonemizerData,
  PinyinResources,
  StageTemplate,
} from './types';

let cached: Promise<PhonemizerData> | null = null;

async function fetchMaybeGzipJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`failed to load ${url}: HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const isGzip = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  if (!isGzip) {
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('gzip decompression is not supported in this browser');
  }
  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(stream).text());
}

export async function loadPhonemizerData(base = '/data'): Promise<PhonemizerData> {
  if (!cached) {
    cached = (async () => {
      const g2pResponse = await fetch(`${base}/mandarin-g2p.json`);
      if (!g2pResponse.ok) {
        throw new Error(`failed to load g2p table: HTTP ${g2pResponse.status}`);
      }
      const g2p = (await g2pResponse.json()) as G2pTable;
      const [
        lexiconRaw,
        templatesResponse,
        pinyinDict,
        pinyinPhrases,
        chineseSimplified,
        englishWordEntries,
      ] = await Promise.all([
        fetchMaybeGzipJson(`${base}/mandarin-lexicon.json.gz`),
        fetch(`${base}/mandarin-stage-templates.json`),
        fetchMaybeGzipJson(`${base}/pinyin-dict.json.gz`),
        fetchMaybeGzipJson(`${base}/pinyin-phrases.json.gz`),
        fetchMaybeGzipJson(`${base}/chinese-simplified.json.gz`),
        fetchMaybeGzipJson(`${base}/english-word-map.json.gz`),
      ]);
      if (!templatesResponse.ok) {
        throw new Error(`failed to load stage templates: HTTP ${templatesResponse.status}`);
      }
      const templatesRaw = (await templatesResponse.json()) as {
        templates?: Record<string, StageTemplate>;
      };
      const lexicon =
        typeof lexiconRaw === 'object' && lexiconRaw !== null
          ? (lexiconRaw as Record<string, unknown>)
          : {};
      const data = createPhonemizerData(g2p, lexicon);
      data.stageTemplates = templatesRaw.templates ?? {};
      data.pinyin = {
        pinyinDict: (pinyinDict as PinyinResources['pinyinDict']) ?? {},
        pinyinPhrases: (pinyinPhrases as PinyinResources['pinyinPhrases']) ?? {},
        chineseSimplified: (chineseSimplified as PinyinResources['chineseSimplified']) ?? {},
      };
      if (Array.isArray(englishWordEntries)) {
        data.englishWords = new Map(
          englishWordEntries as Array<[string, EnglishWordSyllable[]]>,
        );
      }
      return data;
    })().catch((error) => {
      cached = null;
      throw error;
    });
  }
  return cached;
}
