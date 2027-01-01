import { DEFAULT_BEAT_CONFIG } from './defaultBeatConfig';
import { asDict, cloneValue } from './values';

export interface BeatNoteModel {
  乐器名称: string;
  开始时间: number;
  持续时间: number;
  音高: number;
  力度: number;
  技巧数组: unknown[];
  滤波单位是基频倍数不是绝对频率: boolean;
  滤波: Record<string, unknown>;
}

export interface BeatPatternModel {
  签名: string;
  名称: string;
  注释: string;
  颜色: string;
  开始: BeatNoteModel[];
  开始长度: number;
  音符数组: BeatNoteModel[];
  [key: string]: unknown;
}

export interface BeatPanelState {
  data: Record<string, unknown>;
  selectedPattern: number;
  selectedSection: 'intro' | 'loop';
}

export function normalizeBeatData(raw: unknown): Record<string, unknown> {
  const source = asDict(raw);
  if (!Array.isArray(source['打节拍']) || source['打节拍'].length === 0) {
    return cloneValue(asDict(DEFAULT_BEAT_CONFIG));
  }
  const out = cloneValue(source);
  if (!Array.isArray(out['旋律乐器'])) out['旋律乐器'] = [];
  if (!Array.isArray(out['鼓乐器'])) out['鼓乐器'] = [];
  out['打节拍'] = (out['打节拍'] as unknown[]).filter(
    (item): item is BeatPatternModel => Boolean(item) && typeof item === 'object' && !Array.isArray(item),
  );
  for (const pattern of out['打节拍'] as BeatPatternModel[]) {
    if (!Array.isArray(pattern['开始'])) pattern['开始'] = [];
    if (!Array.isArray(pattern['音符数组'])) pattern['音符数组'] = [];
    if (typeof pattern['开始长度'] !== 'number') pattern['开始长度'] = 0;
  }
  return out;
}

export function renderableBeatNotes(value: unknown): BeatNoteModel[] {
  return Array.isArray(value) ? (value as BeatNoteModel[]) : [];
}
