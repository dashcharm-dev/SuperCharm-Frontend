import type {
  G2pTable,
  PhonemeFields,
  PhonemeRole,
  PhonemeSpec,
  PhonemizerData,
} from './types';

export const IPA_EXTRA_SYMBOLS = [
  'ʋ',
  'ɔ',
  'w',
  'j',
  'ɹ',
  'ɪ',
  'ʊ',
  'ɐ',
  'ʌ',
  'ɒ',
  'ɵ',
  'ɘ',
  'ɚ',
  'ɝ',
  'ɶ',
  'œ',
  'ø',
  'ʉ',
  'æ',
  'ɜ',
  'ɨ',
  'ɯ',
  'ᵭ',
  'Ȝ',
  'ɀ',
  'ɫ',
  'ռ',
];

const ROLE_MAP: Record<string, PhonemeRole> = {
  Onset: 'O',
  Nucleus: 'N',
  Coda: 'C',
};

export function createPhonemizerData(
  g2p: G2pTable,
  lexicon: Record<string, unknown>,
): PhonemizerData {
  const symbolNatural = g2p.symbolNatural ?? {};
  const symbolStretch = g2p.symbolStretch ?? {};
  const alphabet = Object.keys(symbolNatural);
  for (const symbol of IPA_EXTRA_SYMBOLS) {
    if (!alphabet.includes(symbol)) alphabet.push(symbol);
  }
  alphabet.sort((a, b) => b.length - a.length);
  return { g2p, lexicon, symbolNatural, symbolStretch, alphabet };
}

export function splitIpaSymbols(text: string, alphabet: string[]): string[] {
  const result: string[] = [];
  let index = 0;
  while (index < text.length) {
    let matched = false;
    for (const symbol of alphabet) {
      if (symbol && text.startsWith(symbol, index)) {
        result.push(symbol);
        index += symbol.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      result.push(text[index]);
      index += 1;
    }
  }
  return result;
}

export function specsFromPhonemeFields(
  fields: PhonemeFields,
  data: PhonemizerData,
): PhonemeSpec[] {
  const { symbolNatural, symbolStretch, alphabet } = data;
  const natural = (symbol: string, fallback: number): number => {
    const value = symbolNatural[symbol];
    return typeof value === 'number' ? value : fallback;
  };
  const stretch = (symbol: string, fallback: number): number => {
    const value = symbolStretch[symbol];
    return typeof value === 'number' ? value : fallback;
  };

  const specs: PhonemeSpec[] = [];
  const onset = (fields.onset ?? '').trim() || (fields.left_aux ?? '').trim();
  if (onset) {
    specs.push({
      sym: onset,
      role: 'O',
      natural: natural(onset, 0.07),
      stretch: stretch(onset, 0.0),
    });
  }
  for (const symbol of splitIpaSymbols(fields.nucleus ?? '', alphabet)) {
    specs.push({
      sym: symbol,
      role: 'N',
      natural: natural(symbol, 0.1),
      stretch: stretch(symbol, 1.0),
    });
  }
  const coda = (fields.coda ?? '').trim() + (fields.right_aux ?? '').trim();
  if (coda) {
    const codaSymbols = splitIpaSymbols(coda, alphabet);
    specs.push({
      sym: coda,
      role: 'C',
      natural: codaSymbols.reduce((sum, symbol) => sum + natural(symbol, 0.07), 0),
      stretch: Math.max(...codaSymbols.map((symbol) => stretch(symbol, 0.0))),
    });
  }
  return specs;
}

export function phonemeSpecsForNote(
  lyric: string,
  fields: PhonemeFields,
  data: PhonemizerData,
): PhonemeSpec[] {
  const { g2p, lexicon } = data;
  const pinyins = lexicon[lyric];
  if (Array.isArray(pinyins) && pinyins.length > 0) {
    const syllable = g2p.syllables?.[String(pinyins[0])];
    if (syllable && typeof syllable === 'object') {
      const specs: PhonemeSpec[] = [];
      const syms = Array.isArray(syllable.syms) ? syllable.syms : [];
      const roles = Array.isArray(syllable.roles) ? syllable.roles : [];
      for (let index = 0; index < syms.length; index += 1) {
        const symbol = syms[index];
        const roleName = index < roles.length ? String(roles[index]) : '';
        const role = ROLE_MAP[roleName];
        if (!role) continue;
        const sym = String(symbol);
        const spec: PhonemeSpec = { sym, role };
        if (sym in data.symbolNatural) spec.natural = data.symbolNatural[sym];
        if (sym in data.symbolStretch) spec.stretch = data.symbolStretch[sym];
        specs.push(spec);
      }
      return specs;
    }
  }
  return specsFromPhonemeFields(fields, data);
}
