import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  createPhonemizerData,
  phonemeSpecsForNote,
  splitIpaSymbols,
} from '../src/core/phonemizer';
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

describe('phonemizer', () => {
  const data = loadData();

  it('builds phoneme specs from the lexicon and G2P syllable table', () => {
    const specs = phonemeSpecsForNote('花', {}, data);
    expect(specs.map((spec) => spec.sym)).toEqual(['x', 'u', 'a']);
    expect(specs.map((spec) => spec.role)).toEqual(['O', 'N', 'N']);
    for (const spec of specs) {
      if (spec.sym in data.symbolNatural) {
        expect(spec.natural).toBe(data.symbolNatural[spec.sym]);
      }
      if (spec.sym in data.symbolStretch) {
        expect(spec.stretch).toBe(data.symbolStretch[spec.sym]);
      }
    }
  });

  it('falls back to per-note phoneme fields for unknown lyrics', () => {
    const specs = phonemeSpecsForNote(
      'la',
      { onset: 'l', nucleus: 'a', coda: '', left_aux: '', right_aux: '' },
      data,
    );
    expect(specs.map((spec) => spec.sym)).toEqual(['l', 'a']);
    expect(specs.map((spec) => spec.role)).toEqual(['O', 'N']);
    expect(specs[0].natural).toBeTypeOf('number');
    expect(specs[1].natural).toBeTypeOf('number');
  });

  it('splits IPA symbols greedily with the longest match first', () => {
    expect(splitIpaSymbols('aaa', ['aa', 'a'])).toEqual(['aa', 'a']);
    expect(splitIpaSymbols('', ['a'])).toEqual([]);
  });
});
