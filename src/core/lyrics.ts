import { NOTE_AUTO_DEFAULTS, ROW_AUTO_DEFAULTS } from './autocompose';
import { isChineseChar, convertToPinyinStringArray, applyMandarinPhonemes } from './pinyin';
import { createDefaultTimbre } from './defaultTimbre';
import { segmentWords } from './wordSegment';
import { getJapaneseTokenizer, tokenizeJapaneseText } from './japaneseTokenizer';
import { tokenizeCantoneseText } from './cantonese';
import type { EnglishWordSyllable, PhonemizerData } from './types';
import type { G2PSyllable } from './g2p/types';

type Dict = Record<string, unknown>;

interface LyricToken {
  rest: boolean;
  display: string;
  origin: string;
  native: string;
  onset: string;
  nucleus: string;
  coda: string;
  leftAux: string;
  rightAux: string;
  continuation: number;
  wordEnd: boolean;
  auxDisplay: string;
  tieAfter: number;
  duplicateSeq: number;
  position: number;
}

const ENGLISH_LIKE = /^[a-zA-Z'.,\s-]+$/;
const ENGLISH_MARKER_R = '縟';
const ENGLISH_MARKER_TR = '黜';
const ENGLISH_MARKER_DR = '礎';
const ENGLISH_MARKER_P = '鏷';
const ENGLISH_MARKER_T = '鵜';
const ENGLISH_MARKER_K = '錁';
const ENGLISH_MARKER_TS = '嬨';
const ENGLISH_MARKER_CH = '啓';
const DEFAULT_TIMBRE = '女生1';
const DEFAULT_KEY = 60;
const DEFAULT_BPM = 88;

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function textOrEmpty(value: unknown): string {
  return value ? String(value) : '';
}

function defaultSyllable(): Dict {
  return {
    休止符: false,
    后面连音数量: 0,
    左附属辅音: '',
    左核心辅音: '',
    核心元音: '',
    右核心辅音: '',
    右附属辅音: '',
    原生表音法的音节: '',
    音符显示: '',
    辅助显示: '',
    原文: '',
    分身: 0,
    原文重复序号: 1,
    句子中的位置: 0,
    词的结束: false,
    右附属辅音可以借出: false,
    右附属辅音已经借出: false,
    右附属辅音可以去掉: false,
    右附属辅音已经去掉: false,
    核心左辅音可以借入: false,
    核心左辅音是借入的: false,
    核心左辅音可以借入的字符: '',
    左附属辅音可以去掉: false,
    左附属辅音已经去掉: false,
  };
}

function defaultNote(): Dict {
  return {
    音高: 60,
    时长: 0.5,
    左侧过度时长: 0.09375,
    右侧过度时长: 0.09375,
    左侧吐字自动: true,
    左侧吐字延迟开始: 0,
    左侧吐字建立耗时: 0.09375,
    右侧吐字自动: true,
    右侧吐字消失耗时: 0.09375,
    右侧吐字提前结束: 0,
    左侧频率沿着吐字降低率: 0,
    右侧频率沿着吐字降低率: 0,
    左侧频率沿着吐字降低时长: 0.09375,
    右侧频率沿着吐字降低时长: 0.09375,
    连音: false,
    编曲修饰: [],
    自动谱曲: { ...NOTE_AUTO_DEFAULTS },
    音节发音: defaultSyllable(),
    注释: '',
  };
}

function defaultRowAuto(paragraphStart: boolean): Dict {
  return {
    ...ROW_AUTO_DEFAULTS,
    自然段开始: paragraphStart,
    眼睛曲线名称: '单眼最高点偏左',
  };
}

export function createBlankRow(language = 'chinese', paragraphStart = false, now = Date.now()): Dict {
  return {
    注释: '',
    角色: [DEFAULT_TIMBRE, '', '', '', ''],
    乐器: ['MidiInstrument✾defalult✾72', '', '', '', ''],
    自动谱曲: defaultRowAuto(paragraphStart),
    语种: language,
    音符: [],
    调号自动: false,
    调号: DEFAULT_KEY,
    每分钟拍数: DEFAULT_BPM,
    说唱: false,
    打节拍配置名称: '',
    打节拍衔接: '自动',
    纯音乐: false,
    纯朗读: false,
    声乐曲音量: 0.84,
    声乐曲清擦相对音量: 1,
    编曲修饰音量: 0.42,
    打节拍旋律音量: 0.5,
    打节拍鼓音量: 0.5,
    当前音节开始的清擦音放在前面的音节: true,
    最后编辑时间: now,
    跟随上一行一起播放: false,
    被上面的人声滤波干湿比: 0,
    编曲修饰被人声滤波干湿比: 0,
    打节拍旋律被人声滤波干湿比: 1,
    打节拍鼓被人声滤波干湿比: 1,
    技巧: [],
    标记: [],
    声乐清擦: [],
    声乐声带: [[], [], [], [], []],
    编曲修饰: [],
    打节拍旋律: [],
    打节拍鼓: [],
  };
}

export function createBlankProject(
  options: { language?: string; title?: string; now?: number } = {},
): Dict {
  const now = options.now ?? Date.now();
  return {
    文件签名: 'dscm',
    主版本号: 1,
    副版本号: 2,
    歌曲名称: options.title ?? '',
    文件名: '',
    作者: '',
    组织: '',
    说明: '',
    采样频率: 16000,
    正在编辑的行的索引: 0,
    声乐曲: [createBlankRow(options.language ?? 'chinese', true, now)],
    音色: [createDefaultTimbre()],
    打节拍: {},
    编曲: {},
    字典: {},
    谱曲: {},
    全局音频: {
      被人声滤波干湿比: 1,
      音量: 1,
      平移: 0,
      文件名: null,
      原始数据: '',
    },
  };
}

export function normalizeLyricText(text: string): string {
  let out = text
    .replace(/[Ａ-Ｚａ-ｚ＇－．\uFF61-\uFF9F]+/g, (run) => run.normalize('NFKC'))
    .replace(/([A-Za-z])[’‘ʼ](?=[A-Za-z])/g, "$1'");
  out = out.replaceAll('✾', '*');
  out = out.replace(/^⌒+/, '');
  out = out.replace(/\s+/g, ' ');
  out = out.replaceAll(',⌒', ',');
  out = out.replaceAll('，⌒', '，');
  out = out.replaceAll('.⌒', '.');
  out = out.replaceAll('。⌒', '。');
  out = out.replace(/["<>!@#$%^&*\\?~`]/g, '');
  out = out.replace(/[！？《》〈〉“”‘’【】『』「」（）]/g, '');
  return out;
}

function isPunctuationOnly(text: string): boolean {
  const compact = text.replace(/\s/g, '');
  if (!compact) return false;
  for (const ch of compact) {
    if (![',', '.', '，', '。', '、'].includes(ch)) return false;
  }
  return true;
}

interface PronunciationFields {
  native: string;
  onset: string;
  nucleus: string;
  coda: string;
}

function pronunciationFor(lyric: string, data: PhonemizerData | null): PronunciationFields {
  const empty: PronunciationFields = { native: '', onset: '', nucleus: '', coda: '' };
  if (!data) return empty;
  const entry = data.lexicon[lyric];
  if (!Array.isArray(entry) || entry.length === 0) return empty;
  const rawPinyin = typeof entry[0] === 'string' ? entry[0].trim() : '';
  if (!rawPinyin || rawPinyin === 'null') return empty;
  const lookup = rawPinyin.replace(/[0-9]/g, '').replaceAll('v', 'ü');
  const table = data.g2p.syllables?.[lookup];
  if (!table) return { ...empty, native: rawPinyin };
  const syms = Array.isArray(table.syms) ? table.syms : [];
  const roles = Array.isArray(table.roles) ? table.roles : [];
  let onset = '';
  let nucleus = '';
  let coda = '';
  for (let index = 0; index < syms.length; index += 1) {
    const symbol = textOrEmpty(syms[index]);
    const role = textOrEmpty(roles[index]);
    if (role === 'Onset') onset += symbol;
    else if (role === 'Nucleus') nucleus += symbol;
    else if (role === 'Coda') coda += symbol;
  }
  return { native: rawPinyin, onset, nucleus, coda };
}

function blankToken(): LyricToken {
  return {
    rest: false,
    display: '',
    origin: '',
    native: '',
    onset: '',
    nucleus: '',
    coda: '',
    leftAux: '',
    rightAux: '',
    continuation: 0,
    wordEnd: false,
    auxDisplay: '',
    tieAfter: 0,
    duplicateSeq: 0,
    position: 0,
  };
}

function makeRestToken(display: string): LyricToken {
  const token = blankToken();
  token.rest = true;
  token.display = display;
  token.origin = display;
  return token;
}

function tokenizeChinese(group: string, data: PhonemizerData | null): LyricToken[] {
  const tokens: LyricToken[] = [];
  for (const ch of group) {
    const token = blankToken();
    tokens.push(token);
    if (ch === '，' || ch === '。') {
      token.display = ch;
      token.origin = ch;
      token.rest = true;
    }
  }
  if (data?.pinyin) {
    const results = convertToPinyinStringArray(group, data.pinyin);
    for (const result of results) {
      const token = tokens[result.old_string_index];
      if (!token) continue;
      const phonemes = applyMandarinPhonemes(result.pinyin);
      token.native = result.pinyin;
      if (phonemes) {
        token.onset = phonemes.onset;
        token.nucleus = phonemes.nucleus;
        token.coda = phonemes.coda;
      } else {
        const fallback = pronunciationFor(group[result.old_string_index] ?? '', data);
        token.onset = fallback.onset;
        token.nucleus = fallback.nucleus;
        token.coda = fallback.coda;
      }
      const char = group[result.old_string_index];
      if (char) {
        token.display = char;
        token.origin = char;
      }
    }
  } else {
    for (let index = 0; index < group.length; index += 1) {
      const char = group[index];
      if (char === '，' || char === '。') continue;
      if (!isChineseChar(char)) continue;
      const token = tokens[index];
      const pron = pronunciationFor(char, data);
      token.native = pron.native;
      token.onset = pron.onset;
      token.nucleus = pron.nucleus;
      token.coda = pron.coda;
      token.display = char;
      token.origin = char;
    }
  }

  const markWordEnds = (segment: string, offset: number) => {
    if (!segment) return;
    const words = segmentWords(segment);
    let accumulated = 0;
    for (const word of words) {
      accumulated += word.length;
      const token = tokens[offset + accumulated - 1];
      if (token) token.wordEnd = true;
    }
  };
  let segment = '';
  let segmentStart = 0;
  for (let index = 0; index <= group.length; index += 1) {
    const char = group[index];
    if (index === group.length || char === ',' || char === '.' || char === '。' || char === '，') {
      markWordEnds(segment, segmentStart);
      segment = '';
      segmentStart = index + 1;
    } else {
      segment += char;
    }
  }

  return tokens.filter((token) => token.display.length > 0);
}

function cleanEnglishPhoneme(value: string): string {
  let out = value;
  out = out.replaceAll('__phonetic_symbol_28a_', '');
  out = out.replaceAll('__phonetic_symbol_259_', '');
  out = out.replaceAll('ː', ':');
  out = out.replaceAll('u:', 'u');
  out = out.replaceAll('i:', 'i');
  out = out.replaceAll('__phonetic_symbol_254_:', 'ɔ');
  out = out.replaceAll('__phonetic_symbol_251_:', 'ɑ');
  out = out.replaceAll(':', '');
  out = out.replaceAll('ɹ', 'r');
  out = out.replaceAll('ɫ', 'l');
  out = out.replaceAll('ɝ', 'ɜ');
  out = out.replaceAll('ɚ', 'ә');
  out = out.replaceAll('(r)', '');
  out = out.replaceAll('dz', 'ʣ');
  out = out.replaceAll('ts', 'ʦ');
  out = out.replaceAll('dʒ', 'ʤ');
  out = out.replaceAll('tʃ', 'ʧ');
  out = out.replaceAll('ɡ', 'g');
  out = out.replaceAll('e', 'ɛ');
  out = out.replaceAll('ɛi', 'eɪ');
  out = out.replaceAll('ɛɪ', 'eɪ');
  return out;
}

function convertEnglishPhoneme(value: string): string {
  let out = value;
  out = out.replaceAll("'", '');
  out = out.replaceAll('"', '');
  out = out.replaceAll('ˈ', '');
  out = out.replaceAll('.', '');
  out = out.replaceAll('ˌ', '');
  out = out.replaceAll(',', '');
  out = cleanEnglishPhoneme(out);
  out = out.replaceAll('tɹ̥ʷ', ENGLISH_MARKER_TR);
  out = out.replaceAll('tr', ENGLISH_MARKER_TR);
  out = out.replaceAll('dɹʷ', ENGLISH_MARKER_DR);
  out = out.replaceAll('dr', ENGLISH_MARKER_DR);
  out = out.replaceAll('r', ENGLISH_MARKER_R);
  out = out.replaceAll('p', ENGLISH_MARKER_P);
  out = out.replaceAll('t', ENGLISH_MARKER_T);
  out = out.replaceAll('k', ENGLISH_MARKER_K);
  out = out.replaceAll('ʦ', ENGLISH_MARKER_TS);
  out = out.replaceAll('ʧ', ENGLISH_MARKER_CH);
  out = out.replaceAll('b', 'p');
  out = out.replaceAll('d', 't');
  out = out.replaceAll('g', 'k');
  out = out.replaceAll('ʣ', 'ʦ');
  out = out.replaceAll('ʤ', 'ʧ');
  out = out.replaceAll(ENGLISH_MARKER_TR, 'tɹ̥ʷʰ');
  out = out.replaceAll(ENGLISH_MARKER_DR, 'tɹ̥ʷ');
  out = out.replaceAll(ENGLISH_MARKER_R, 'ɹʷ');
  out = out.replaceAll(ENGLISH_MARKER_P, 'pʰ');
  out = out.replaceAll(ENGLISH_MARKER_T, 'tʰ');
  out = out.replaceAll(ENGLISH_MARKER_K, 'kʰ');
  out = out.replaceAll(ENGLISH_MARKER_TS, 'ʦʰ');
  out = out.replaceAll(ENGLISH_MARKER_CH, 'ʧʰ');
  return out;
}

function tokenizeJapanese(group: string, data: PhonemizerData | null): LyricToken[] {
  void data;
  const parts = tokenizeJapaneseText(group, getJapaneseTokenizer());
  const tokens: LyricToken[] = [];
  for (const part of parts) {
    const token = blankToken();
    token.display = part.display;
    token.origin = part.origin;
    token.native = part.native;
    token.onset = part.onset;
    token.nucleus = part.nucleus;
    token.coda = '';
    token.rest = part.rest;
    token.wordEnd = part.wordEnd;
    token.continuation = part.continuation;
    token.auxDisplay = part.auxDisplay;
    tokens.push(token);
  }
  return tokens;
}

function tokenizeCantonese(group: string, data: PhonemizerData | null): LyricToken[] {
  const parts = tokenizeCantoneseText(group, data);
  const tokens: LyricToken[] = [];
  for (const part of parts) {
    const token = blankToken();
    token.display = part.display;
    token.origin = part.origin;
    token.native = part.native;
    token.onset = part.onset;
    token.nucleus = part.nucleus;
    token.coda = part.coda;
    token.rest = part.rest;
    token.wordEnd = part.wordEnd;
    token.continuation = part.continuation;
    tokens.push(token);
  }
  return tokens;
}

function lookupEnglishWord(
  word: string,
  data: PhonemizerData | null,
): EnglishWordSyllable[] | null {
  const words = data?.englishWords;
  if (!words) return null;
  const entries = words.get(word) ?? words.get(word.toLowerCase());
  if (!Array.isArray(entries) || entries.length === 0) return null;
  const spellingLength = entries.reduce(
    (sum, entry) => sum + (typeof entry[0] === 'string' ? entry[0].length : 0),
    0,
  );
  if (spellingLength !== word.length) return null;
  return entries;
}

function resolveEnglishSyllables(
  piece: string,
  data: PhonemizerData | null,
): EnglishWordSyllable[] {
  const direct = lookupEnglishWord(piece, data);
  if (direct) return direct;
  // Keep the hyphen in the displayed spelling, never in a consonant cluster.
  if (piece.includes('-')) {
    return piece.split('-').flatMap((part, index) => {
      const syllables = resolveEnglishSyllables(part, data);
      if (!index) return syllables;
      const [spelling, ...phones] = syllables[0];
      const first: EnglishWordSyllable = ['-' + spelling, ...phones];
      return [first, ...syllables.slice(1)];
    });
  }
  if (data?.englishWords) {
    for (let split = piece.length - 2; split >= 2; split -= 1) {
      const left = lookupEnglishWord(piece.slice(0, split), data);
      if (!left) continue;
      const right = lookupEnglishWord(piece.slice(split), data);
      if (right) return [...left, ...right];
    }
  }
  return synthesizeEnglishFallback(piece);
}

const FALLBACK_VOWELS: Record<string, string> = {
  a: 'æ',
  e: 'e',
  i: 'i',
  o: 'ɒ',
  u: 'ʌ',
  y: 'i',
};

const FALLBACK_LONG_VOWELS: Record<string, string> = {
  a: 'ei',
  e: 'i',
  i: 'ai',
  o: 'əu',
  u: 'ju',
  y: 'ai',
};

const FALLBACK_VOWEL_GROUPS: Record<string, string> = {
  ee: 'i',
  ea: 'i',
  ie: 'i',
  oo: 'u',
  ou: 'au',
  ow: 'au',
  ai: 'ei',
  ay: 'ei',
  oi: 'ɒi',
  oy: 'ɒi',
  oa: 'əu',
  oe: 'əu',
  au: 'ɒ',
  aw: 'ɒ',
  ue: 'u',
  ui: 'u',
  ey: 'ei',
};

const FALLBACK_CONSONANT_GROUPS: Record<string, string> = {
  th: 'θ',
  sh: 'ʃ',
  ch: 'ʧ',
  ph: 'f',
  wh: 'w',
  ck: 'k',
  ng: 'ŋ',
  gh: '',
  kn: 'n',
  wr: 'r',
  qu: 'kw',
  dg: 'ʤ',
  tch: 'ʧ',
  sch: 'sk',
};

const FALLBACK_CONSONANTS: Record<string, string> = {
  b: 'b',
  c: 'k',
  d: 'd',
  f: 'f',
  g: 'g',
  h: 'h',
  j: 'ʤ',
  k: 'k',
  l: 'l',
  m: 'm',
  n: 'n',
  p: 'p',
  q: 'k',
  r: 'r',
  s: 's',
  t: 't',
  v: 'v',
  w: 'w',
  x: 'ks',
  y: 'j',
  z: 'z',
};

function fallbackConsonants(letters: string): string {
  let out = '';
  let index = 0;
  while (index < letters.length) {
    const tri = letters.slice(index, index + 3);
    const pair = letters.slice(index, index + 2);
    const ch = letters[index];
    if (FALLBACK_CONSONANT_GROUPS[tri] !== undefined) {
      out += FALLBACK_CONSONANT_GROUPS[tri];
      index += 3;
      continue;
    }
    if (FALLBACK_CONSONANT_GROUPS[pair] !== undefined) {
      out += FALLBACK_CONSONANT_GROUPS[pair];
      index += 2;
      continue;
    }
    if (ch === 'c' && /[eiy]/.test(letters[index + 1] ?? '')) {
      out += 's';
    } else if (ch === 'g' && /[eiy]/.test(letters[index + 1] ?? '')) {
      out += 'ʤ';
    } else {
      out += FALLBACK_CONSONANTS[ch] ?? '';
    }
    index += 1;
  }
  return out;
}

function fallbackVowel(group: string, long: boolean): string {
  if (group.length === 1 && long) return FALLBACK_LONG_VOWELS[group] ?? FALLBACK_VOWELS[group];
  return FALLBACK_VOWEL_GROUPS[group] ?? FALLBACK_VOWELS[group[0]] ?? 'ə';
}

function synthesizeEnglishFallback(word: string): EnglishWordSyllable[] {
  const lower = word.toLowerCase();
  const letters = [...lower];
  const isVowelAt = (index: number): boolean => {
    const ch = letters[index];
    if (ch === undefined) return false;
    if (ch === 'y') return index > 0 && !/[aeiou]/.test(letters[index - 1] ?? '');
    return /[aeiou]/.test(ch);
  };
  const groups: Array<{ start: number; end: number }> = [];
  for (let index = 0; index < letters.length; index += 1) {
    if (!isVowelAt(index)) continue;
    let end = index + 1;
    while (end < letters.length && isVowelAt(end)) end += 1;
    groups.push({ start: index, end });
    index = end - 1;
  }
  if (groups.length === 0) {
    return [[word, '', fallbackConsonants(lower), 'ə', '', '']];
  }
  const magicE =
    letters.length > 2 &&
    letters[letters.length - 1] === 'e' &&
    groups.length >= 2 &&
    groups[groups.length - 1].start === letters.length - 1;
  if (magicE) groups.pop();
  const entries: EnglishWordSyllable[] = [];
  let cursor = 0;
  for (let index = 0; index < groups.length; index += 1) {
    const group = groups[index];
    const nextStart = index + 1 < groups.length ? groups[index + 1].start : word.length;
    const chunkEnd = nextStart;
    const chunk = word.slice(cursor, chunkEnd);
    const groupStart = group.start - cursor;
    const groupEnd = group.end - cursor;
    const onset = fallbackConsonants(chunk.slice(0, groupStart).toLowerCase());
    const nucleus = fallbackVowel(
      chunk.slice(groupStart, groupEnd).toLowerCase(),
      magicE && index === groups.length - 1,
    );
    let codaLetters = chunk.slice(groupEnd).toLowerCase();
    if (magicE && index === groups.length - 1) codaLetters = codaLetters.replace(/e$/, '');
    const coda = fallbackConsonants(codaLetters);
    entries.push([chunk, '', onset, nucleus, '', coda]);
    cursor = chunkEnd;
  }
  if (cursor < word.length) {
    entries.push([word.slice(cursor), '', fallbackConsonants(lower.slice(cursor)), 'ə', '', '']);
  }
  return entries;
}

function tokenizeEnglish(group: string, data: PhonemizerData | null): LyricToken[] {
  const tokens: LyricToken[] = [];
  for (const piece of group.match(/[A-Za-z]+(?:['-][A-Za-z]+)*|[,.]/g) ?? []) {
    if (piece === ',' || piece === '.') {
      tokens.push(makeRestToken(piece));
      continue;
    }
    const syllables = resolveEnglishSyllables(piece, data);
    let offset = 0;
    for (let index = 0; index < syllables.length; index += 1) {
      const entry = syllables[index] as EnglishWordSyllable;
      const token = blankToken();
      const spellingLength = entry[0].length;
      const onset = entry[2] ?? '';
      let nucleus = entry[3] ?? '';
      token.native = `${entry[1] ?? ''}${onset}${nucleus}${entry[4] ?? ''}${entry[5] ?? ''}`;
      if (onset === 'f' && nucleus.startsWith('u')) {
        nucleus = `ʋ${nucleus.slice(1)}`;
      }
      token.leftAux = convertEnglishPhoneme(entry[1] ?? '');
      token.onset = convertEnglishPhoneme(onset);
      token.nucleus = convertEnglishPhoneme(nucleus);
      token.coda = convertEnglishPhoneme(entry[4] ?? '').replaceAll('l', 'ɫ');
      token.rightAux = convertEnglishPhoneme(entry[5] ?? '');
      token.display = piece.substr(offset, spellingLength);
      offset += spellingLength;
      token.origin = piece;
      token.continuation = index;
      token.wordEnd = index === syllables.length - 1;
      token.auxDisplay = '';
      tokens.push(token);
    }
  }
  return tokens;
}

function tokenizeGroup(group: string, language: string, data: PhonemizerData | null): LyricToken[] {
  if (!group.trim()) return [];
  if (ENGLISH_LIKE.test(group)) return tokenizeEnglish(group, data);
  if (language === 'japanese') return tokenizeJapanese(group, data);
  if (language === 'cantonese') return tokenizeCantonese(group, data);
  return tokenizeChinese(group, data);
}

function mapPunctuationForGroup(ch: string, previousEnglish: boolean, language: string): string {
  if (previousEnglish) {
    if (ch === '。') return '.';
    if (ch === '，' || ch === '、') return ',';
  } else if (ch === ',') {
    return language === 'japanese' ? '、' : '，';
  } else if (ch === '.') {
    return language === 'japanese' ? '。' : '。';
  }
  return ch;
}

function isLastSegmentToken(tokens: LyricToken[], index: number): boolean {
  return index + 1 >= tokens.length || tokens[index + 1].continuation === 0;
}

function assignDuplicateSequence(tokens: LyricToken[]): void {
  for (let index = 0; index < tokens.length; index += 1) {
    if (!isLastSegmentToken(tokens, index)) continue;
    const token = tokens[index];
    if (token.duplicateSeq !== 0) continue;
    let seq = 1;
    for (let other = 0; other < tokens.length; other += 1) {
      if (!isLastSegmentToken(tokens, other)) continue;
      const candidate = tokens[other];
      if (candidate.origin === token.origin) {
        candidate.duplicateSeq = seq;
        seq += 1;
      }
    }
  }
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.continuation === 0 || token.duplicateSeq !== 0) continue;
    const start = index - token.continuation;
    if (start < 0) continue;
    const root = tokens[start];
    if (root.origin !== token.origin) continue;
    for (let cursor = start; cursor <= index; cursor += 1) {
      if (tokens[cursor].origin === token.origin) {
        tokens[cursor].duplicateSeq = token.duplicateSeq;
      }
    }
  }
}

function normalizePositionText(result: string, positions: number[]): string {
  let index = result.length - 1;
  for (; index >= 0; index -= 1) {
    const ch = result[index];
    if (ch !== '，' && ch !== '。' && ch !== '、' && ch !== '.' && ch !== ',') break;
  }
  if (index >= 0 && result[index] === ' ') {
    for (let cursor = 0; cursor < positions.length; cursor += 1) {
      if (positions[cursor] >= index) positions[cursor] -= 1;
    }
    return `${result.slice(0, index)}${result.slice(index + 1)}`;
  }
  return result;
}

function computePositions(tokens: LyricToken[]): void {
  let result = '';
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.continuation !== 0) continue;
    token.position = result.length;
    const display = token.origin;
    if (index !== 0 && ENGLISH_LIKE.test(display)) result += ' ';
    result += display;
    if (ENGLISH_LIKE.test(display)) result += ' ';
  }
  const positions = tokens.map((token) => token.position);
  normalizePositionText(result, positions);
  for (let index = 0; index < tokens.length; index += 1) {
    tokens[index].position = positions[index];
  }
}

function tokenizeLyric(text: string, language: string, data: PhonemizerData | null): LyricToken[] {
  const noTies = text.replace(/⌒/g, '');
  const groups: string[] = [];
  for (const ch of noTies) {
    if (groups.length === 0) {
      groups.push(ch);
      continue;
    }
    const last = groups[groups.length - 1];
    const previousEnglish = ENGLISH_LIKE.test(last);
    const mapped = mapPunctuationForGroup(ch, previousEnglish, language);
    const currentEnglish = ENGLISH_LIKE.test(mapped);
    if (previousEnglish !== currentEnglish) groups.push(mapped);
    else groups[groups.length - 1] = last + mapped;
  }

  const tokens = groups.flatMap((group) => tokenizeGroup(group, language, data));
  assignDuplicateSequence(tokens);
  computePositions(tokens);
  assignTies(tokens, text);
  return tokens;
}

function assignTies(tokens: LyricToken[], text: string): void {
  if (!text.includes('⌒') || tokens.length === 0) return;
  const tieLengths: number[] = [];
  let currentLength = 0;
  for (const ch of text) {
    if (ch === '⌒') {
      tieLengths.push(currentLength);
      continue;
    }
    if (ch === ' ') continue;
    currentLength += ch.length;
  }
  if (tieLengths.length === 0) return;
  let previousIndex = -1;
  let previousLength = 0;
  let runningLength = 0;
  let tieCursor = 0;
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.continuation !== 0) continue;
    runningLength += token.origin.length;
    while (tieCursor < tieLengths.length && tieLengths[tieCursor] <= runningLength) {
      const target = tieLengths[tieCursor];
      const spanLength = runningLength - previousLength;
      const rawIndex =
        spanLength > 0
          ? previousIndex + ((index - previousIndex) * (target - previousLength)) / spanLength
          : index;
      const targetIndex = Math.max(0, Math.min(tokens.length - 1, Math.round(rawIndex)));
      tokens[targetIndex].tieAfter += 1;
      tieCursor += 1;
    }
    previousIndex = index;
    previousLength = runningLength;
  }
  while (tieCursor < tieLengths.length) {
    tokens[tokens.length - 1].tieAfter += 1;
    tieCursor += 1;
  }
}

export function analyzeLyrics(
  text: string,
  language: string,
  data: PhonemizerData | null,
): G2PSyllable[] {
  const normalized = normalizeLyricText(text);
  if (!normalized.trim()) return [];
  if (isPunctuationOnly(normalized)) {
    const punctuation = normalized.trim();
    return [
      {
        rest: true,
        display: punctuation,
        origin: punctuation,
        native: '',
        onset: '',
        nucleus: '',
        coda: '',
        leftAux: '',
        rightAux: '',
        continuation: 0,
        wordEnd: true,
        auxDisplay: '',
        tieAfter: 0,
        duplicateSeq: 0,
        position: 0,
      },
    ];
  }
  return tokenizeLyric(normalized, language, data).map((token) => ({
    rest: token.rest,
    display: token.display,
    origin: token.origin,
    native: token.native,
    onset: token.onset,
    nucleus: token.nucleus,
    coda: token.coda,
    leftAux: token.leftAux,
    rightAux: token.rightAux,
    continuation: token.continuation,
    wordEnd: token.wordEnd,
    auxDisplay: token.auxDisplay,
    tieAfter: token.tieAfter,
    duplicateSeq: token.duplicateSeq,
    position: token.position,
  }));
}

function noteFromToken(token: LyricToken): Dict {
  const note = defaultNote();
  const auto = note['自动谱曲'] as Dict;
  auto['节拍结束'] = token.wordEnd;
  const syllable = note['音节发音'] as Dict;
  syllable['休止符'] = token.rest;
  syllable['后面连音数量'] = token.tieAfter;
  syllable['左附属辅音'] = token.leftAux;
  syllable['左核心辅音'] = token.onset;
  syllable['核心元音'] = token.nucleus;
  syllable['右核心辅音'] = token.coda;
  syllable['右附属辅音'] = token.rightAux;
  syllable['原生表音法的音节'] = token.native;
  syllable['音符显示'] = token.display;
  syllable['辅助显示'] = token.auxDisplay;
  syllable['原文'] = token.origin;
  syllable['分身'] = token.continuation;
  syllable['原文重复序号'] = token.duplicateSeq || 1;
  syllable['句子中的位置'] = token.position;
  syllable['词的结束'] = token.wordEnd;
  return note;
}

function buildNotes(tokens: LyricToken[]): Dict[] {
  const notes: Dict[] = [];
  for (const token of tokens) {
    notes.push(noteFromToken(token));
    for (let tie = 0; tie < token.tieAfter; tie += 1) {
      const tied = defaultNote();
      tied['连音'] = true;
      notes.push(tied);
    }
  }
  return notes;
}

function isPureRestNote(note: Dict): boolean {
  if (note['连音'] === true) return false;
  const syllable = isDict(note['音节发音']) ? note['音节发音'] : {};
  return syllable['休止符'] === true;
}

function syllableMatches(a: Dict, b: Dict): boolean {
  const sa = isDict(a['音节发音']) ? a['音节发音'] : {};
  const sb = isDict(b['音节发音']) ? b['音节发音'] : {};
  return (
    textOrEmpty(sa['原文']) === textOrEmpty(sb['原文']) &&
    textOrEmpty(sa['音符显示']) === textOrEmpty(sb['音符显示']) &&
    textOrEmpty(sa['原生表音法的音节']) === textOrEmpty(sb['原生表音法的音节']) &&
    textOrEmpty(sa['辅助显示']) === textOrEmpty(sb['辅助显示']) &&
    (sa['分身'] ?? 0) === (sb['分身'] ?? 0)
  );
}

function phonemeFieldsMatch(a: Dict, b: Dict): boolean {
  const sa = isDict(a['音节发音']) ? a['音节发音'] : {};
  const sb = isDict(b['音节发音']) ? b['音节发音'] : {};
  return (
    textOrEmpty(sa['左附属辅音']) === textOrEmpty(sb['左附属辅音']) &&
    textOrEmpty(sa['左核心辅音']) === textOrEmpty(sb['左核心辅音']) &&
    textOrEmpty(sa['核心元音']) === textOrEmpty(sb['核心元音']) &&
    textOrEmpty(sa['右核心辅音']) === textOrEmpty(sb['右核心辅音']) &&
    textOrEmpty(sa['右附属辅音']) === textOrEmpty(sb['右附属辅音'])
  );
}

function copyNoteFromOld(newNote: Dict, oldNote: Dict): void {
  for (const key of Object.keys(newNote)) {
    if (key === '音节发音' || key === '连音') continue;
    if (key in oldNote) newNote[key] = cloneJson(oldNote[key]);
  }
  const newSyllable = isDict(newNote['音节发音']) ? newNote['音节发音'] : null;
  const oldSyllable = isDict(oldNote['音节发音']) ? oldNote['音节发音'] : null;
  if (!newSyllable || !oldSyllable) return;
  if (newNote['连音'] === true || newSyllable['休止符'] === true) return;
  if (!phonemeFieldsMatch(newNote, oldNote)) return;
  if (isDict(oldSyllable['发音详细参数'])) {
    newSyllable['发音详细参数'] = cloneJson(oldSyllable['发音详细参数']);
  }
}

function mergeOldNotes(newNotes: Dict[], oldNotes: Dict[]): void {
  if (oldNotes.length === 0 || newNotes.length === 0) return;
  if (oldNotes.length === newNotes.length) {
    for (let index = 0; index < newNotes.length; index += 1) {
      copyNoteFromOld(newNotes[index], oldNotes[index]);
    }
    return;
  }

  let prefix = 0;
  while (
    prefix < newNotes.length &&
    prefix < oldNotes.length &&
    syllableMatches(newNotes[prefix], oldNotes[prefix])
  ) {
    prefix += 1;
  }
  if (prefix >= newNotes.length || prefix >= oldNotes.length) {
    const common = Math.min(newNotes.length, oldNotes.length);
    for (let index = 0; index < common; index += 1) {
      copyNoteFromOld(newNotes[index], oldNotes[index]);
    }
    return;
  }

  let newEnd = newNotes.length - 1;
  let oldEnd = oldNotes.length - 1;
  while (newEnd >= prefix && oldEnd >= prefix && syllableMatches(newNotes[newEnd], oldNotes[oldEnd])) {
    newEnd -= 1;
    oldEnd -= 1;
  }
  if (newEnd < prefix || oldEnd < prefix) {
    const newStart = newEnd + 1;
    const oldStart = oldEnd + 1;
    const suffix = Math.min(newNotes.length - newStart, oldNotes.length - oldStart);
    for (let offset = 0; offset < suffix; offset += 1) {
      copyNoteFromOld(newNotes[newStart + offset], oldNotes[oldStart + offset]);
    }
    for (let index = 0; index < Math.min(prefix, newNotes.length, oldNotes.length); index += 1) {
      copyNoteFromOld(newNotes[index], oldNotes[index]);
    }
    return;
  }

  const middleCount = newEnd - prefix + 1;
  if (middleCount > newNotes.length * 0.4) {
    for (let index = 0; index < prefix; index += 1) {
      copyNoteFromOld(newNotes[index], oldNotes[index]);
    }
    return;
  }

  for (let index = 0; index < prefix; index += 1) {
    copyNoteFromOld(newNotes[index], oldNotes[index]);
  }
  const suffixLength = newNotes.length - 1 - newEnd;
  for (let offset = 0; offset < suffixLength; offset += 1) {
    copyNoteFromOld(
      newNotes[newNotes.length - 1 - offset],
      oldNotes[oldNotes.length - 1 - offset],
    );
  }
  const middle = Math.ceil((prefix + newEnd) / 2);
  for (let index = prefix; index <= middle; index += 1) {
    const oldIndex = Math.min(oldNotes.length - 1, index);
    copyNoteFromOld(newNotes[index], oldNotes[oldIndex]);
  }
  for (let index = newEnd; index > middle; index -= 1) {
    const oldIndex = Math.max(0, oldEnd - (newEnd - index));
    copyNoteFromOld(newNotes[index], oldNotes[oldIndex]);
  }
}

export function attachLegacyPronunciation(notes: Dict[], language: string): void {
  if (notes.length === 0) return;
  const legacy = (globalThis as {
    LegacyPronunciation?: { attachToRow?: (row: Dict) => void };
  }).LegacyPronunciation;
  if (language === 'cantonese') return;
  if (!legacy || typeof legacy.attachToRow !== 'function') return;
  try {
    legacy.attachToRow({ 语种: language, 音符: notes });
  } catch {
    // Legacy detailed-parameter generation is Mandarin/English specific; other languages rely on phoneme fields.
  }
}

export function applyLyricToRow(
  row: Dict,
  rawText: string,
  language: string,
  phonemizerData: PhonemizerData | null,
): Dict[] {
  row['语种'] = language;
  const oldNotes = Array.isArray(row['音符'])
    ? (row['音符'] as unknown[]).filter(isDict).map((note) => cloneJson(note))
    : [];
  const normalized = normalizeLyricText(rawText);
  if (rawText === '' || rawText.trim() === '') {
    row['音符'] = [];
    return [];
  }

  if (isPunctuationOnly(normalized)) {
    let note: Dict;
    if (oldNotes.length === 1 && isPureRestNote(oldNotes[0])) {
      note = cloneJson(oldNotes[0]);
    } else {
      note = defaultNote();
    }
    const syllable = note['音节发音'] as Dict;
    syllable['休止符'] = true;
    syllable['音符显示'] = normalized;
    syllable['原文'] = normalized;
    attachLegacyPronunciation([note], language);
    row['音符'] = [note];
    return [note];
  }

  const tokens = tokenizeLyric(normalized, language, phonemizerData);
  const newNotes = buildNotes(tokens);
  attachLegacyPronunciation(newNotes, language);
  mergeOldNotes(newNotes, oldNotes);
  row['音符'] = newNotes;
  return newNotes;
}

