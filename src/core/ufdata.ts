import {
  JA_CONSONANT_ROMAN_TABLE,
  KANA_CHAR_SET,
  KANA_TABLE,
  PINYIN_PHONEME_TABLE,
} from './ufdataTables';

type Dict = Record<string, unknown>;

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function splitPhonemeBySuffixTable(table: Array<[string, string]>, input: string): string {
  let secondMatch: string | undefined;
  let firstMatch: string | undefined;
  for (const entry of table) {
    if (input.endsWith(entry[1])) {
      firstMatch = entry[0];
      if (input !== entry[1]) {
        const trimmed = input.slice(0, input.length - entry[1].length);
        for (const inner of table) {
          if (trimmed.endsWith(inner[1])) {
            secondMatch = inner[0];
            break;
          }
        }
      }
      break;
    }
  }
  if (secondMatch !== undefined) return `${secondMatch} ${firstMatch ?? ''}`;
  return firstMatch ?? '';
}

function kanjiToKana(raw: string): string {
  for (const entry of KANA_TABLE) {
    if (entry[0] === raw || entry[1] === raw) return entry[0];
  }
  return raw;
}

function kanaToRomaji(raw: string): string {
  for (const entry of KANA_TABLE) {
    if (entry[0] === raw || entry[1] === raw) return entry[2];
  }
  return '';
}

function isAutoKanaEncoded(sourceText: string): boolean {
  if (sourceText.length === 0) return false;
  for (const ch of sourceText) {
    if (!KANA_CHAR_SET.includes(ch)) return false;
  }
  return true;
}

function isKanjiChecked(sourceText: string, simpleChecked: boolean): boolean {
  if (!simpleChecked) return false;
  if (isAutoKanaEncoded(sourceText)) return false;
  return true;
}

function auxSuffix(syllable: Dict): string {
  const sourceText = text(syllable['原文']);
  if (sourceText === '' && syllable['休止符'] !== true && syllable['词的结束'] !== true) {
    return '-';
  }
  return '';
}

export function buildUfdata(
  project: Dict,
  options: { simpleChecked?: boolean } = {},
): string {
  const simpleChecked = options.simpleChecked ?? true;
  const rows = Array.isArray(project['声乐曲']) ? project['声乐曲'] : [];
  let json = '';
  json +=
    '{\r\n' +
    '  "formatVersion": 1,\r\n' +
    '  "project":\r\n' +
    '  {\r\n' +
    '    "name": "' +
    text(project['歌曲名称']) +
    '",\r\n' +
    '    "tracks":\r\n' +
    '    [\r\n' +
    '      {\r\n' +
    '        "name": "track 1",\r\n' +
    '        "notes":\r\n' +
    '        [\r\n';
  let tickAccum = 0;
  for (const row of rows) {
    if (!isDict(row) || row['纯音乐'] === true) continue;
    const language = text(row['语种']) || 'chinese';
    const notes = Array.isArray(row['音符']) ? row['音符'] : [];
    const keySignature = num(row['调号'], 60);
    const keyOffset = keySignature === -1 ? 0 : keySignature - 0x3c;
    for (const note of notes) {
      if (!isDict(note)) continue;
      const syllable = isDict(note['音节发音']) ? note['音节发音'] : {};
      const key = Math.round(num(note['音高'], 60) + keyOffset);
      const tickOn = tickAccum;
      tickAccum += num(note['时长'], 0.5);
      const tickOff = tickAccum;
      if (syllable['休止符'] === true || note['休止符'] === true) continue;
      let lyricOut = '';
      let phonemeOut = '';
      if (note['连音'] === true) {
        lyricOut = '-';
        phonemeOut = '-';
      } else if (language === 'chinese') {
        lyricOut = text(syllable['音符显示']);
        phonemeOut = text(syllable['原生表音法的音节']).replace(/\d/g, '');
        phonemeOut = splitPhonemeBySuffixTable(PINYIN_PHONEME_TABLE, phonemeOut);
      } else if (language === 'cantonese') {
        lyricOut = text(syllable['音符显示']);
        phonemeOut = text(syllable['原生表音法的音节']);
      } else if (language === 'japanese') {
        const sourceText = text(syllable['原文']);
        const nativeSyllable = text(syllable['原生表音法的音节']);
        if (isKanjiChecked(sourceText, simpleChecked)) {
          lyricOut = `${sourceText}@${Math.round(num(syllable['分身'], 0))}`;
        } else {
          lyricOut = kanjiToKana(nativeSyllable);
        }
        phonemeOut = kanaToRomaji(nativeSyllable);
        phonemeOut = splitPhonemeBySuffixTable(JA_CONSONANT_ROMAN_TABLE, phonemeOut);
      } else if (language === 'english') {
        lyricOut = `${text(syllable['音符显示'])}${auxSuffix(syllable)}`;
        phonemeOut = '';
      }
      json +=
        '          {\r\n' +
        '            "key": ' +
        key +
        ',\r\n' +
        '            "tickOn": ' +
        Math.round(tickOn * 480) +
        ',\r\n' +
        '            "tickOff": ' +
        Math.round(tickOff * 480) +
        ',\r\n' +
        '            "lyric": "' +
        lyricOut +
        '",\r\n' +
        '            "phoneme": ' +
        JSON.stringify(phonemeOut) +
        '\r\n' +
        '          },\r\n';
    }
  }
  if (json.endsWith(',\r\n')) {
    json = `${json.slice(0, json.length - 3)}\r\n`;
  }
  const middleRow = rows[Math.floor(rows.length / 2)];
  const bpm = isDict(middleRow) ? num(middleRow['每分钟拍数'], 88) : 88;
  json +=
    '        ],\r\n' +
    '        "pitch":\r\n' +
    '        {\r\n' +
    '          "ticks": [\r\n' +
    '            1920,\r\n' +
    '            1925,\r\n' +
    '            1930\r\n' +
    '          ],\r\n' +
    '          "values":\r\n' +
    '          [\r\n' +
    '            62.8,\r\n' +
    '            null,\r\n' +
    '            62.90257538448604\r\n' +
    '          ],\r\n' +
    '          "isAbsolute": true\r\n' +
    '        }\r\n' +
    '      }\r\n' +
    '    ],\r\n' +
    '    "timeSignatures": [\r\n' +
    '      {\r\n' +
    '        "measurePosition": 0,\r\n' +
    '        "numerator": 4,\r\n' +
    '        "denominator": 4\r\n' +
    '      }\r\n' +
    '    ],\r\n' +
    '    "tempos": [\r\n' +
    '      {\r\n' +
    '        "tickPosition": 0,\r\n' +
    '        "bpm": ' +
    bpm +
    '\r\n' +
    '      }\r\n' +
    '    ],\r\n' +
    '    "measurePrefix": 0\r\n' +
    '  }\r\n' +
    '}\r\n';
  return json;
}
