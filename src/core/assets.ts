import { createPhonemizerData } from './phonemizer';
import type { G2pTable, PhonemizerData } from './types';

let cached: Promise<PhonemizerData> | null = null;

async function fetchGunzipJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`failed to load ${url}: HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();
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
      const lexiconRaw = await fetchGunzipJson(`${base}/mandarin-lexicon.json.gz`);
      const lexicon =
        typeof lexiconRaw === 'object' && lexiconRaw !== null
          ? (lexiconRaw as Record<string, unknown>)
          : {};
      return createPhonemizerData(g2p, lexicon);
    })().catch((error) => {
      cached = null;
      throw error;
    });
  }
  return cached;
}
