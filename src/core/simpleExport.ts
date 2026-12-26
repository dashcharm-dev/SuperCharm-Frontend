import { KANA_TABLE } from './ufdataTables';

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

function kanjiToKana(raw: string): string {
  for (const entry of KANA_TABLE) {
    if (entry[0] === raw || entry[1] === raw) return entry[0];
  }
  return raw;
}

function auxSuffix(syllable: Dict): string {
  const sourceText = text(syllable['原文']);
  if (sourceText === '' && syllable['休止符'] !== true && syllable['词的结束'] !== true) {
    return '-';
  }
  return '';
}

function simplifyNote(note: Dict, language: string): Dict {
  const syllable = isDict(note['音节发音']) ? note['音节发音'] : {};
  const out: Dict = {
    音高: Math.round(num(note['音高'], 60)),
    时长: num(note['时长'], 0.5),
    连音: note['连音'] === true,
    休止符: syllable['休止符'] === true || note['休止符'] === true,
  };
  if (language === 'chinese' || language === 'cantonese') {
    out['发音'] = text(syllable['原生表音法的音节']);
    out['歌词'] = text(syllable['音符显示'] ?? note['歌词'] ?? note['原文']);
  } else if (language === 'japanese') {
    const sourceText = text(syllable['原文']);
    const noteDisplay = text(syllable['音符显示']);
    out['歌词'] =
      sourceText !== '' ? sourceText : noteDisplay !== '' ? kanjiToKana(noteDisplay) : '';
    out['分身'] = Math.round(num(syllable['分身'], 0));
  } else if (language === 'english') {
    out['歌词'] = `${text(syllable['音符显示'])}${auxSuffix(syllable)}`;
  }
  return out;
}

function simplifyRow(row: Dict): Dict {
  const language = text(row['语种']) || 'chinese';
  const out: Dict = {};
  const keys = ['语种', '调号自动', '调号', '每分钟拍数', '说唱', '角色', '技巧'];
  for (const key of keys) {
    if (key in row) out[key] = row[key];
  }
  const notes = Array.isArray(row['音符']) ? row['音符'] : [];
  out['音符'] = notes.filter(isDict).map((note) => simplifyNote(note, language));
  return out;
}

export function buildSimplifiedProject(project: Dict): Dict {
  const out: Dict = {};
  const topKeys = [
    '文件签名',
    '主版本号',
    '副版本号',
    '歌曲名称',
    '文件名',
    '作者',
    '组织',
    '说明',
    '正在编辑的行的索引',
    '声乐曲',
    '音色',
  ];
  for (const key of topKeys) {
    if (key === '声乐曲') {
      const rows = Array.isArray(project['声乐曲']) ? project['声乐曲'] : [];
      out['声乐曲'] = rows
        .filter((row): row is Dict => isDict(row) && row['纯音乐'] !== true)
        .map((row) => simplifyRow(row));
    } else if (key in project) {
      out[key] = project[key];
    }
  }
  return out;
}
