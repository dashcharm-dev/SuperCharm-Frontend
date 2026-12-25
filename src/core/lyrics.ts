import { NOTE_AUTO_DEFAULTS, ROW_AUTO_DEFAULTS } from './autocompose';
import type { PhonemizerData } from './types';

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
}

const ENGLISH_LIKE = /^[a-zA-Z'.,\s-]+$/;
const HAN_CHAR = /\p{Script=Han}/u;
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
    音色: [{ 名称: DEFAULT_TIMBRE }],
    打节拍: {},
    编曲: {},
    字典: {},
    谱曲: {},
    全局音频: {},
  };
}

export function normalizeLyricText(text: string): string {
  let out = text;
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

function makeSyllableToken(display: string, data: PhonemizerData | null): LyricToken {
  const pron = pronunciationFor(display, data);
  return {
    rest: false,
    display,
    origin: display,
    native: pron.native,
    onset: pron.onset,
    nucleus: pron.nucleus,
    coda: pron.coda,
    leftAux: '',
    rightAux: '',
    continuation: 0,
    wordEnd: true,
    auxDisplay: '',
    tieAfter: 0,
  };
}

function makeRestToken(display: string): LyricToken {
  return {
    rest: true,
    display,
    origin: display,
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
  };
}

function isRestPunctuation(ch: string, language: string): boolean {
  if (ch === '，' || ch === '。' || ch === ',' || ch === '.') return true;
  if (ch === '、' && (language === 'japanese' || language === 'cantonese')) return true;
  return false;
}

function tokenizeChinese(group: string, data: PhonemizerData | null): LyricToken[] {
  const tokens: LyricToken[] = [];
  for (const ch of group) {
    if (ch === ' ') continue;
    if (isRestPunctuation(ch, 'chinese')) {
      tokens.push(makeRestToken(ch));
      continue;
    }
    tokens.push(makeSyllableToken(ch, data));
  }
  return tokens;
}

function tokenizeJapanese(group: string, data: PhonemizerData | null): LyricToken[] {
  const tokens: LyricToken[] = [];
  for (const ch of group) {
    if (ch === ' ') continue;
    if (isRestPunctuation(ch, 'japanese')) {
      tokens.push(makeRestToken(ch));
      continue;
    }
    if (HAN_CHAR.test(ch)) {
      tokens.push(makeSyllableToken(ch, data));
      continue;
    }
    tokens.push(makeSyllableToken(ch, null));
  }
  return tokens;
}

function tokenizeEnglish(group: string): LyricToken[] {
  const tokens: LyricToken[] = [];
  for (const rawPiece of group.split(' ')) {
    if (!rawPiece) continue;
    let word = rawPiece;
    let trailing = '';
    if (word.length > 0 && (word.endsWith(',') || word.endsWith('.'))) {
      trailing = word.slice(-1);
      word = word.slice(0, -1);
    }
    if (word) {
      const token = makeSyllableToken(word, null);
      token.native = word.toLowerCase();
      token.wordEnd = true;
      tokens.push(token);
    }
    if (trailing) tokens.push(makeRestToken(trailing));
  }
  return tokens;
}

function tokenizeGroup(group: string, language: string, data: PhonemizerData | null): LyricToken[] {
  if (!group.trim()) return [];
  if (ENGLISH_LIKE.test(group)) return tokenizeEnglish(group);
  if (language === 'japanese') return tokenizeJapanese(group, data);
  return tokenizeChinese(group, data);
}

function mapPunctuationForGroup(ch: string, previousEnglish: boolean, language: string): string {
  if (previousEnglish) {
    if (ch === '。') return '.';
    if (ch === '，' || ch === '、') return ',';
  } else if (ch === ',') {
    return language === 'japanese' ? '、' : '，';
  }
  return ch;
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

function noteFromToken(token: LyricToken, position: number): Dict {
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
  syllable['句子中的位置'] = position;
  syllable['词的结束'] = token.wordEnd;
  return note;
}

function buildNotes(tokens: LyricToken[]): Dict[] {
  const notes: Dict[] = [];
  let position = 0;
  for (const token of tokens) {
    const note = noteFromToken(token, position);
    notes.push(note);
    position += token.display.length;
    if (ENGLISH_LIKE.test(token.display)) position += 1;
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
    row['音符'] = [note];
    return [note];
  }

  const tokens = tokenizeLyric(normalized, language, phonemizerData);
  const newNotes = buildNotes(tokens);
  mergeOldNotes(newNotes, oldNotes);
  row['音符'] = newNotes;
  return newNotes;
}

