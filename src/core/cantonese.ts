import { JYUTPING_MAP } from './cantoneseTable';
import type { PhonemizerData } from './types';

export interface CantoneseSyllablePart {
  display: string;
  origin: string;
  native: string;
  onset: string;
  nucleus: string;
  coda: string;
  rest: boolean;
  wordEnd: boolean;
  continuation: number;
}

const JYUTPING_LOOKUP = new Map<string, [string, string, string, string]>(JYUTPING_MAP);
const maxWordLengthCache = new WeakMap<Map<string, string>, number>();

function maxWordLength(words: Map<string, string>): number {
  const cached = maxWordLengthCache.get(words);
  if (cached !== undefined) return cached;
  let max = 0;
  for (const word of words.keys()) {
    if (word.length > max) max = word.length;
  }
  maxWordLengthCache.set(words, max);
  return max;
}

interface JyutpingParts {
  onset: string;
  nucleus: string;
  coda: string;
}

function applyJyutping(jyutping: string): JyutpingParts {
  const sound = JYUTPING_LOOKUP.get(jyutping);
  if (!sound) return { onset: '', nucleus: jyutping, coda: '' };
  let onset = sound[0];
  let nucleus = sound[1];
  const coda = sound[2];
  onset = onset
    .replaceAll('p', 'pʰ')
    .replaceAll('t', 'tʰ')
    .replaceAll('k', 'kʰ')
    .replaceAll('ʦ', 'ʦʰ')
    .replaceAll('ts', 'ʦʰ');
  onset = onset
    .replaceAll('b', 'p')
    .replaceAll('d', 't')
    .replaceAll('g', 'k')
    .replaceAll('ʣ', 'ʦ')
    .replaceAll('dz', 'ʦ');
  if (nucleus.endsWith('a') && coda === 'ŋ') {
    nucleus = `${nucleus.slice(0, -1)}ɑ`;
  }
  if (nucleus.endsWith('ʊ') && coda === 'ŋ') {
    nucleus = `${nucleus.slice(0, -1)}o`;
  }
  if (nucleus.endsWith('ɪ') && coda === 'ŋ') {
    nucleus = `${nucleus.slice(0, -1)}i`;
  }
  return { onset, nucleus, coda };
}

export function tokenizeCantoneseText(
  text: string,
  data: PhonemizerData | null,
): CantoneseSyllablePart[] {
  const items: Array<{ index: number; part: CantoneseSyllablePart }> = [];
  const words = data?.cantoneseWords;
  const replaced = [...text];
  if (words) {
    const maxLen = maxWordLength(words);
    let index = 0;
    while (index < text.length) {
      let matchedLength = 0;
      let matchedJyutping = '';
      for (let len = Math.min(maxLen, text.length - index); len >= 1; len -= 1) {
        const candidate = text.slice(index, index + len);
        const value = words.get(candidate);
        if (value !== undefined) {
          matchedLength = len;
          matchedJyutping = value;
          break;
        }
      }
      if (matchedLength > 0) {
        const parts = matchedJyutping.split(' ');
        for (let run = 0; run < matchedLength; run += 1) {
          const char = text[index + run];
          const jyutpingWithTone = parts[run] ?? '';
          const stripped = /[0-9]$/.test(jyutpingWithTone)
            ? jyutpingWithTone.slice(0, -1)
            : jyutpingWithTone;
          const phonemes = applyJyutping(stripped);
          items.push({
            index: index + run,
            part: {
              display: char,
              origin: char,
              native: jyutpingWithTone,
              onset: phonemes.onset,
              nucleus: phonemes.nucleus,
              coda: phonemes.coda,
              rest: false,
              wordEnd: run === matchedLength - 1,
              continuation: 0,
            },
          });
          replaced[index + run] = '❄';
        }
        index += matchedLength;
      } else {
        index += 1;
      }
    }
  }
  for (let index = 0; index < text.length; index += 1) {
    if (replaced[index] === '❄') continue;
    const ch = text[index];
    if (ch === ' ') continue;
    items.push({
      index,
      part: {
        display: ch,
        origin: ch,
        native: '',
        onset: '',
        nucleus: '',
        coda: '',
        rest: true,
        wordEnd: true,
        continuation: 0,
      },
    });
    replaced[index] = '❄';
  }
  items.sort((a, b) => a.index - b.index);
  return items.map((item) => item.part);
}
