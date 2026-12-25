import { MANDARIN_PINYIN_PHONEMES } from './mandarinPhonemes';
import type { PinyinResources } from './types';

const PINYIN_SEPARATOR = ',';
const ALL_UNMARKED_VOWEL = 'aeiouv';
const ALL_MARKED_VOWEL = 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ';
const CHINESE_LING = '〇';
const CHINESE_REGEX = /^[\u4e00-\u9fa5]+$/;

export interface TimedPinyin {
  pinyin: string;
  old_string_index: number;
}

function convertWithToneNumber(value: string): string[] {
  const pinyinArray = value.split(PINYIN_SEPARATOR);
  for (let index = pinyinArray.length - 1; index >= 0; index -= 1) {
    let hasMarkedChar = false;
    const originalPinyin = pinyinArray[index].replace('ü', 'v');
    for (let charIndex = originalPinyin.length - 1; charIndex >= 0; charIndex -= 1) {
      const originalChar = originalPinyin.charAt(charIndex);
      if (originalChar < 'a' || originalChar > 'z') {
        const indexInAllMarked = ALL_MARKED_VOWEL.indexOf(originalChar);
        const toneNumber = (indexInAllMarked % 4) + 1;
        const replaceChar = ALL_UNMARKED_VOWEL.charAt(
          (indexInAllMarked - (indexInAllMarked % 4)) / 4,
        );
        pinyinArray[index] = `${originalPinyin.replace(originalChar, replaceChar)}${toneNumber}`;
        hasMarkedChar = true;
        break;
      }
    }
    if (!hasMarkedChar) {
      pinyinArray[index] = `${originalPinyin}5`;
    }
  }
  return pinyinArray;
}

export function isChineseChar(char: string): boolean {
  return char === CHINESE_LING || CHINESE_REGEX.test(char);
}

export function toSimplifiedChinese(text: string, map: Record<string, string>): string {
  let result = '';
  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index);
    result += map[char] ?? char;
  }
  return result;
}

function findPhrasePrefix(simplified: string, resources: PinyinResources): string | null {
  for (let length = 1; length < 6; length += 1) {
    const candidate = simplified.substring(0, length);
    if (Object.prototype.hasOwnProperty.call(resources.pinyinPhrases, candidate)) {
      return candidate;
    }
  }
  return null;
}

export function convertToPinyinStringArray(
  text: string,
  resources: PinyinResources,
): TimedPinyin[] {
  const result: TimedPinyin[] = [];
  let position = 0;
  const simplified = toSimplifiedChinese(text, resources.chineseSimplified);
  let index = 0;
  while (index < simplified.length) {
    const rest = simplified.substring(index);
    const phrase = findPhrasePrefix(rest, resources);
    if (phrase === null) {
      const char = simplified.charAt(index);
      if (isChineseChar(char)) {
        const pinyin = resources.pinyinDict[char];
        if (typeof pinyin === 'string') {
          const pinyinArray = convertWithToneNumber(pinyin);
          if (pinyinArray.length > 0) {
            result.push({ pinyin: pinyinArray[0], old_string_index: index });
            position += 1;
          }
        }
      }
      index += 1;
    } else {
      const pinyin = resources.pinyinPhrases[phrase];
      const pinyinArray = convertWithToneNumber(pinyin);
      for (let offset = 0; offset < pinyinArray.length; offset += 1) {
        result.push({ pinyin: pinyinArray[offset], old_string_index: index + offset });
        position += 1;
      }
      index += phrase.length;
    }
  }
  void position;
  return result;
}

const PALATAL_ONSETS = new Set(['䓫', 'tɕʰ', 'ʨ', 'tɕ', 'ʥ', 'dʑ', 'ɕ', 'ʑ']);

export function applyMandarinPhonemes(
  pinyin: string,
): { onset: string; nucleus: string; coda: string } | null {
  const normalized = pinyin.replaceAll('v', 'ü').replace(/[0-9]/g, '');
  const entry = MANDARIN_PINYIN_PHONEMES[normalized];
  if (!entry) return null;
  let onset = entry[0];
  const nucleus = entry[1];
  const coda = entry[2];
  if (onset.length > 0 && nucleus.length > 0 && PALATAL_ONSETS.has(onset)) {
    const first = nucleus[0];
    if (first === 'y') {
      switch (onset) {
        case '䓫':
        case 'tɕʰ':
          onset = '袪';
          break;
        case 'ʨ':
        case 'tɕ':
          onset = '崌';
          break;
        case 'ʥ':
        case 'dʑ':
          onset = '岠';
          break;
        case 'ɕ':
          onset = '槒';
          break;
        case 'ʑ':
          onset = '稸';
          break;
      }
    }
  }
  return { onset, nucleus, coda };
}
