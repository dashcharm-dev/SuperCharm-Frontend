import {
  JAPANESE_CONSONANT_TABLE,
  KANA_BASE_TABLE,
  KANA_DIGRAPH_TABLE,
  KANA_FOREIGN_TABLE,
} from './japaneseTables';
import { KANA_CHAR_SET } from './ufdataTables';

export interface KuromojiToken {
  surface_form: string;
  pronunciation?: string;
  reading?: string;
  [key: string]: unknown;
}

export interface KuromojiTokenizer {
  tokenize(text: string): KuromojiToken[];
}

export interface JapaneseSyllablePart {
  display: string;
  origin: string;
  native: string;
  onset: string;
  nucleus: string;
  rest: boolean;
  wordEnd: boolean;
  continuation: number;
  auxDisplay: string;
}

interface KanaMatch {
  prevIdx: number;
  sliceEnd: number;
  sound: string;
  isVowelExtension: boolean;
}

let cachedTokenizer: KuromojiTokenizer | null = null;

export function setJapaneseTokenizer(tokenizer: KuromojiTokenizer | null): void {
  cachedTokenizer = tokenizer;
}

export function getJapaneseTokenizer(): KuromojiTokenizer | null {
  return cachedTokenizer;
}

export function initJapaneseTokenizer(): Promise<KuromojiTokenizer | null> {
  if (cachedTokenizer) return Promise.resolve(cachedTokenizer);
  const globalKuromoji = (globalThis as {
    kuromoji?: {
      builder: (options: { dicPath: string }) => {
        build: (callback: (error: unknown, tokenizer?: KuromojiTokenizer) => void) => void;
      };
    };
  }).kuromoji;
  if (!globalKuromoji) return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (tokenizer: KuromojiTokenizer | null) => {
      if (settled) return;
      settled = true;
      resolve(tokenizer);
    };
    const timer = globalThis.setTimeout(() => finish(null), 15000);
    try {
      globalKuromoji
        .builder({ dicPath: '/kuromoji/' })
        .build((error: unknown, tokenizer?: KuromojiTokenizer) => {
          globalThis.clearTimeout(timer);
          if (error || !tokenizer) {
            finish(null);
            return;
          }
          cachedTokenizer = tokenizer;
          finish(tokenizer);
        });
    } catch {
      globalThis.clearTimeout(timer);
      finish(null);
    }
  });
}

function processKanaTable(table: Array<[string, string]>): Array<[string, string]> {
  return table.map((entry) => {
    let sound = entry[1];
    sound = sound.replace('o', 'o̞');
    sound = sound.replace('e', 'e̞');
    sound = sound.replace('a', 'ä');
    sound = sound.replace('ʲ', '');
    sound = sound.replace('ᵝ', '');
    sound = sound.replace('ɯ', 'u');
    sound = sound.replace('ɾ', 'ɺ');
    return [entry[0], sound] as [string, string];
  });
}

const KANA_BASE = processKanaTable(KANA_BASE_TABLE);
const KANA_DIGRAPH = processKanaTable(KANA_DIGRAPH_TABLE);
const KANA_FOREIGN = processKanaTable(KANA_FOREIGN_TABLE);
const KANA_CHARACTERS = new Set(KANA_CHAR_SET);

function kanaFallback(text: string): string {
  return [...text]
    .map((ch) => {
      if (ch > '\u3040' && ch < '\u3097') {
        return String.fromCharCode(ch.charCodeAt(0) + 0x60);
      }
      return ch;
    })
    .join('');
}

export function isAutoKanaEncoded(text: string): boolean {
  if (!text) return false;
  for (const ch of text) {
    if (!KANA_CHARACTERS.has(ch)) return false;
  }
  return true;
}

function isNonKanaWord(text: string): boolean {
  for (const ch of text) {
    if (!KANA_CHARACTERS.has(ch)) return true;
  }
  return false;
}

export function openJapaneseSyllables(lyricRaw: string): KanaMatch[] {
  let remaining = lyricRaw;
  const matches: KanaMatch[] = [];
  const tables = [KANA_DIGRAPH, KANA_FOREIGN, KANA_BASE];
  for (const table of tables) {
    for (const entry of table) {
      let scanPos = 0;
      while (true) {
        scanPos = remaining.indexOf(entry[0], scanPos);
        if (scanPos === -1) break;
        const match: KanaMatch = {
          prevIdx: scanPos,
          sliceEnd: scanPos + entry[0].length - 1,
          sound: entry[1],
          isVowelExtension: false,
        };
        matches.push(match);
        scanPos = match.sliceEnd + 1;
        for (let idx = match.prevIdx; idx <= match.sliceEnd; idx += 1) {
          remaining = `${remaining.slice(0, idx)}❄${remaining.slice(idx + 1)}`;
        }
      }
    }
  }

  for (let scanPos = 0; scanPos < remaining.length; scanPos += 1) {
    const ch = remaining[scanPos];
    if (ch === 'ッ' || ch === '、' || ch === '，' || ch === '。') {
      matches.push({
        prevIdx: scanPos,
        sliceEnd: scanPos,
        sound: '',
        isVowelExtension: false,
      });
      remaining = `${remaining.slice(0, scanPos)}❄${remaining.slice(scanPos + 1)}`;
    }
  }

  for (let index = 0; index < matches.length; index += 1) {
    const match = matches[index];
    if (!match.sound.endsWith('N')) continue;
    let nextIpa = '';
    if (index + 1 < matches.length) nextIpa = matches[index + 1].sound[0] ?? '';
    let nasal: string;
    switch (nextIpa) {
      case 'p':
      case 'b':
      case 'm':
        nasal = 'm';
        break;
      case 't':
      case 'd':
      case 't͡s':
      case 'n':
        nasal = 'n';
        break;
      case 'k':
      case 'ɡ':
      case 'ŋ':
        nasal = 'ŋ';
        break;
      case 'ɽ':
        nasal = 'ṉ';
        break;
      case 'a':
      case 'i':
      case 'ɯ':
      case 'e':
      case 'o':
      case 's':
      case 'h':
      case 'j':
      case 'w':
        nasal = 'ñ';
        break;
      default:
        nasal = 'ɴ';
        break;
    }
    match.sound = `${match.sound.slice(0, -1)}${nasal}`;
  }

  for (let scanPos = 0; scanPos < remaining.length; scanPos += 1) {
    if (remaining[scanPos] !== 'ー') continue;
    const previous = matches.find((match) => match.sliceEnd + 1 === scanPos);
    if (!previous) continue;
    const previousIpa = previous.sound;
    let extension = previousIpa.slice(-1);
    if (extension === '̞') extension = previousIpa.slice(-2);
    matches.push({
      prevIdx: scanPos,
      sliceEnd: scanPos,
      sound: extension,
      isVowelExtension: true,
    });
    remaining = `${remaining.slice(0, scanPos)}❄${remaining.slice(scanPos + 1)}`;
  }

  matches.sort((a, b) => a.prevIdx - b.prevIdx);
  return matches;
}

function extractConsonant(sound: string): string {
  for (const consonant of JAPANESE_CONSONANT_TABLE) {
    if (sound.startsWith(consonant)) return consonant;
  }
  return '';
}

const PHONEME_GROUP_11: Array<[string, string]> = [
  ['p', '鏷'],
  ['t', '鵜'],
  ['k', '錁'],
  ['ʦ', '嬨'],
  ['ʧ', '啓'],
  ['ʨ', '䓫'],
  ['礎', '黜'],
  ['馳', '嗤'],
];

function isPhonemeGroup5(sound: string): boolean {
  return PHONEME_GROUP_11.some((pair) => pair[0] === sound || pair[1] === sound);
}

function phonemeUtil2(sound: string): string {
  const pair = PHONEME_GROUP_11.find((item) => item[0] === sound);
  return pair ? pair[1] : sound;
}

function assignJapaneseSyllableKey(
  match: KanaMatch,
  firstInWord: boolean,
): { onset: string; nucleus: string; rest: boolean } {
  const sound = match.sound;
  if (match.isVowelExtension) {
    return { onset: '', nucleus: sound, rest: false };
  }
  if (sound === '') {
    return { onset: '', nucleus: '', rest: true };
  }
  let tableKey = extractConsonant(sound);
  const nucleus = sound.slice(tableKey.length);
  if (firstInWord && isPhonemeGroup5(tableKey)) {
    tableKey = phonemeUtil2(tableKey);
  }
  return { onset: tableKey, nucleus, rest: false };
}

function appendSyllablesForWord(
  out: JapaneseSyllablePart[],
  word: KuromojiToken,
): void {
  const surface = word.surface_form ?? '';
  let pronunciation = word.pronunciation || word.reading || '';
  if (!pronunciation) {
    if (isAutoKanaEncoded(surface)) pronunciation = kanaFallback(surface);
    else return;
  }
  const table = openJapaneseSyllables(pronunciation);
  const multi = table.length >= 2;
  const nonKanaWord = isNonKanaWord(surface);
  for (let index = 0; index < table.length; index += 1) {
    const match = table[index];
    const key = assignJapaneseSyllableKey(match, index === 0);
    const display = pronunciation.slice(match.prevIdx, match.sliceEnd + 1);
    let auxDisplay = '';
    if (nonKanaWord) {
      if (index === 0) auxDisplay = multi ? `[${surface}` : surface;
      else if (index === table.length - 1) auxDisplay = ']';
    }
    out.push({
      display,
      origin: surface,
      native: display,
      onset: key.onset,
      nucleus: key.nucleus,
      rest: key.rest,
      wordEnd: index === table.length - 1,
      continuation: index,
      auxDisplay,
    });
  }
}

export function tokenizeJapaneseText(
  text: string,
  tokenizer: KuromojiTokenizer | null,
): JapaneseSyllablePart[] {
  const out: JapaneseSyllablePart[] = [];
  const runTokenizer = (segment: string) => {
    if (!segment) return;
    if (!tokenizer) {
      const fallback = kanaFallback(segment);
      const table = openJapaneseSyllables(fallback);
      for (const match of table) {
        const key = assignJapaneseSyllableKey(match, false);
        const display = fallback.slice(match.prevIdx, match.sliceEnd + 1);
        out.push({
          display,
          origin: segment.slice(match.prevIdx, match.sliceEnd + 1),
          native: display,
          onset: key.onset,
          nucleus: key.nucleus,
          rest: key.rest,
          wordEnd: true,
          continuation: 0,
          auxDisplay: '',
        });
      }
      return;
    }
    const words = tokenizer.tokenize(segment);
    for (const word of words) {
      const surface = word.surface_form ?? '';
      if (!surface) continue;
      if (/^[、，。,.]+$/.test(surface)) {
        for (const ch of surface) {
          out.push({
            display: ch,
            origin: ch,
            native: '',
            onset: '',
            nucleus: '',
            rest: true,
            wordEnd: true,
            continuation: 0,
            auxDisplay: '',
          });
        }
        continue;
      }
      appendSyllablesForWord(out, word);
    }
  };

  let segment = '';
  for (const ch of text) {
    if (ch === ' ' || ch === '　') {
      runTokenizer(segment);
      segment = '';
      continue;
    }
    if (ch === '、' || ch === '，' || ch === '。' || ch === ',' || ch === '.') {
      runTokenizer(segment);
      segment = '';
      out.push({
        display: ch,
        origin: ch,
        native: '',
        onset: '',
        nucleus: '',
        rest: true,
        wordEnd: true,
        continuation: 0,
        auxDisplay: '',
      });
      continue;
    }
    segment += ch;
  }
  runTokenizer(segment);
  return out;
}
