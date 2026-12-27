// Auto-compose works on the raw .dsc JSON tree, which contains many open-ended fields.
import { DEFAULT_BEAT_CONFIG } from './defaultBeatConfig';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

export interface EyeSegmentConfig {
  start: number;
  peakAt: number;
  end: number;
  peak: number;
  leftSharp: number;
  rightSharp: number;
  startBase: number;
  endBase: number;
}

export interface EyeAuxConfig {
  start: number;
  peakAt: number;
  end: number;
  peak: number;
  leftSharp: number;
  rightSharp: number;
  increase: boolean;
}

export interface EyeConfig {
  name: string;
  comment: string;
  segments: EyeSegmentConfig[];
  aux: EyeAuxConfig[];
}

export interface PotentialCurveConfig {
  start: number;
  peakAt: number;
  end: number;
  peak: number;
  leftSharp: number;
  rightSharp: number;
  increase: boolean;
}

interface CurveObj {
  start: number;
  peakAt: number;
  stop: number;
  peak: number;
  sharp: number;
  increase: boolean;
}

interface TrillObj {
  start: number;
  peakAt: number;
  stop: number;
  peak: number;
  sharp: number;
  rate: number;
  sineRatio: number;
}

interface EchoObj {
  start: number;
  peakAt: number;
  stop: number;
  peak: number;
  sharp: number;
  delay: number;
  durationFactor: number;
}

interface InternalNote {
  source: Raw;
  phoneme: Raw;
  auto: Raw;
  pitch: number;
  duration: number;
  leftTransition: number;
  rightTransition: number;
  leftBuild: number;
  rightFade: number;
  rightDictionAuto: boolean;
  rightDictionEarlyEnd: number;
  amplitudeSingle?: CurveObj;
  amplitudeList?: CurveObj[];
  frequencySingle?: CurveObj;
  frequencyList?: CurveObj[];
  trill?: TrillObj;
  echo?: EchoObj;
}

export interface AutoComposeResult {
  success: boolean;
  warnings: string[];
}

const DEFAULT_EYES: EyeConfig[] = [
  {
    name: '单眼最高点偏左',
    comment: '最常用，最基础的眼睛曲线。',
    segments: [
      {
        start: 0,
        peakAt: 0.8511029411764746,
        end: 1,
        peak: 0.48536585365853635,
        leftSharp: 1,
        rightSharp: 1,
        startBase: 0,
        endBase: 0,
      },
    ],
    aux: [],
  },
  {
    name: '三个眼睛上下上',
    comment: '常用而且效果很好的眼睛曲线。',
    segments: [
      {
        start: 0,
        peakAt: 0.315832231246871,
        end: 0.3866718249799002,
        peak: 0.09512195121951218,
        leftSharp: 1,
        rightSharp: 1,
        startBase: 0,
        endBase: 0.3682926829268294,
      },
      {
        start: 0.3866718249799002,
        peakAt: 0.4463230546699843,
        end: 0.5436720142602489,
        peak: 0.08780487804878045,
        leftSharp: 1,
        rightSharp: 1,
        startBase: 0.3682926829268294,
        endBase: 0.13414634146341464,
      },
      {
        start: 0.5436720142602489,
        peakAt: 0.8944486885663345,
        end: 1,
        peak: 0.1341463414634142,
        leftSharp: 1,
        rightSharp: 1,
        startBase: 0.13414634146341464,
        endBase: 0.6780487804878049,
      },
    ],
    aux: [],
  },
];

const DEFAULT_POTENTIALS: PotentialCurveConfig[] = [
  {
    start: 0,
    peakAt: 0.8757070589215918,
    end: 1,
    peak: 0.6536585108060893,
    leftSharp: 1,
    rightSharp: 0.3406592964363037,
    increase: true,
  },
];

export const ROW_AUTO_DEFAULTS = {
  自然段开始: false,
  高潮开始: false,
  句子对开始: false,
  整体势值: 0.5,
  整体势值自动: true,
  句子结构最高点: 0.5,
  应用句子中间特色的位置自动: true,
  应用句子中间特色的位置: 0.5,
  应用句子开头特色名称: '',
  应用句子开头特色名称_成对时反转: false,
  应用句子中间特色名称: '',
  应用句子中间特色名称_成对时反转: false,
  应用句子结尾特色名称: '',
  应用句子结尾特色名称_成对时反转: false,
  句子音高音量对比值: false,
  句子音高音量对比开始: false,
  句子上下行对比值: false,
  句子上下行对比开始: false,
  句子音节数对比值: false,
  句子音节数对比开始: false,
  眼睛曲线名称: '',
  眼睛曲线声域: 1,
  眼睛曲线声域自动: true,
  句子在整体势的时间点: 0,
  整体势旋转: 0,
  滑音方式: '',
};

export const NOTE_AUTO_DEFAULTS = {
  节拍结束: false,
  节拍方式: '',
  '音节在眼睛曲线的的时间点': 0,
  句子中间特色: '',
  眼睛之间停顿: false,
};

function isRecord(value: unknown): value is Raw {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function parseMaybeJson(value: unknown): Raw {
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (isRecord(parsed)) return parsed;
    } catch {
      return {};
    }
  }
  return isRecord(value) ? value : {};
}

function num(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  return fallback;
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function lerp(y0: number, y1: number, x0: number, x1: number, x: number): number {
  if (x1 === x0) return (y0 + y1) / 2;
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

function normalizeSpacing(values: number[], minGap = 0.03) {
  let allZero = true;
  for (const value of values) {
    if (value !== 0) {
      allZero = false;
      break;
    }
  }
  if (allZero) {
    if (values.length === 0) return;
    if (values.length === 1) {
      values[0] = 0.5;
      return;
    }
    for (let i = 0; i < values.length; i += 1) values[i] = i / (values.length - 1);
    return;
  }
  if (values[0] < 0) values[0] = 0;
  for (let i = 1; i < values.length; i += 1) {
    const prev = values[i - 1] + minGap;
    if (values[i] < prev) values[i] = prev;
  }
  if (values[values.length - 1] > 1) values[values.length - 1] = 1;
  for (let i = values.length - 2; i >= 0; i -= 1) {
    const next = values[i + 1] - minGap;
    if (values[i] > next) values[i] = next;
  }
}

export function getEyePresets(project: Raw): EyeConfig[] {
  return cloneJson(parseEyes(project));
}

export function getPotentialPresets(project: Raw): PotentialCurveConfig[] {
  return cloneJson(parsePotentials(project));
}

function parseEyes(project: Raw): EyeConfig[] {
  const config = parseMaybeJson(project['谱曲']);
  const rawEyes = config['眼睛'];
  if (!Array.isArray(rawEyes) || rawEyes.length === 0) return cloneJson(DEFAULT_EYES);
  const eyes: EyeConfig[] = [];
  for (const rawEye of rawEyes) {
    if (!isRecord(rawEye)) continue;
    const rawSegments = rawEye['眼睛数组'];
    const segments: EyeSegmentConfig[] = [];
    if (Array.isArray(rawSegments)) {
      for (const rawSegment of rawSegments) {
        if (!isRecord(rawSegment)) continue;
        segments.push({
          start: num(rawSegment['开始'], 0),
          peakAt: num(rawSegment['峰的时间'], 0.5),
          end: num(rawSegment['结束'], 1),
          peak: num(rawSegment['峰值'], 0.7),
          leftSharp: num(rawSegment['左尖锐'], 1),
          rightSharp: num(rawSegment['右尖锐'], 1),
          startBase: num(rawSegment['开始基值'], 0),
          endBase: num(rawSegment['结束基值'], 0),
        });
      }
    }
    const aux: EyeAuxConfig[] = [];
    const rawAux = rawEye['辅助数组'];
    if (Array.isArray(rawAux)) {
      for (const rawItem of rawAux) {
        let item: unknown = rawItem;
        if (typeof rawItem === 'string') {
          try {
            item = JSON.parse(rawItem);
          } catch {
            continue;
          }
        }
        if (!isRecord(item)) continue;
        aux.push({
          start: num(item['开始'], 0.25),
          peakAt: num(item['峰的'] ?? item['峰的时间'], 0.5),
          end: num(item['结束'], 0.75),
          peak: num(item['峰值'], 1),
          leftSharp: num(item['左尖锐'], 1),
          rightSharp: num(item['右尖锐'], 1),
          increase: bool(item['增加'], true),
        });
      }
    }
    eyes.push({
      name: typeof rawEye['名称'] === 'string' ? rawEye['名称'] : '',
      comment: typeof rawEye['注释'] === 'string' ? rawEye['注释'] : '',
      segments,
      aux,
    });
  }
  return eyes.length > 0 ? eyes : cloneJson(DEFAULT_EYES);
}

function parsePotentials(project: Raw): PotentialCurveConfig[] {
  const config = parseMaybeJson(project['谱曲']);
  const raw = config['整体势'];
  if (!Array.isArray(raw) || raw.length === 0) return cloneJson(DEFAULT_POTENTIALS);
  const curves: PotentialCurveConfig[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    curves.push({
      start: num(item['m开始x'] ?? item['开始x'], 0),
      peakAt: num(item['m峰的x'] ?? item['峰的x'], 0.5),
      end: num(item['m结束x'] ?? item['结束x'], 1),
      peak: num(item['m峰值'] ?? item['峰值'], 0.7),
      leftSharp: num(item['m左尖锐'] ?? item['左尖锐'], 1),
      rightSharp: num(item['m右尖锐'] ?? item['右尖锐'], 1),
      increase: bool(item['m增加'] ?? item['增加'], true),
    });
  }
  return curves.length > 0 ? curves : cloneJson(DEFAULT_POTENTIALS);
}

function segmentValue(segment: EyeSegmentConfig | PotentialCurveConfig, x: number, eyeStyle: boolean) {
  if (!eyeStyle) {
    const p = segment as PotentialCurveConfig;
    if (x <= p.start || x >= p.end) return 0;
    const angle =
      x <= p.peakAt
        ? (-Math.PI * (p.peakAt - x)) / (p.peakAt - p.start)
        : (Math.PI * (x - p.peakAt)) / (p.end - p.peakAt);
    const base = Math.pow((1 + Math.cos(angle)) / 2, x <= p.peakAt ? p.leftSharp : p.rightSharp);
    const value = base * p.peak;
    return p.increase ? value : -value;
  }
  const s = segment as EyeSegmentConfig;
  if (x <= s.start) return s.startBase;
  if (x >= s.end) return s.endBase;
  let t: number;
  let sharp: number;
  if (x <= s.peakAt) {
    const denom = s.peakAt - s.start;
    t = denom === 0 ? 0 : (-Math.PI / 2) * (s.peakAt - x) / denom;
    sharp = s.leftSharp;
  } else {
    const denom = s.end - s.peakAt;
    t = denom === 0 ? 0 : (Math.PI / 2) * (x - s.peakAt) / denom;
    sharp = s.rightSharp;
  }
  let dome = Math.cos(t);
  dome = Math.pow(dome, sharp);
  dome *= s.peak;
  let result = dome + lerp(s.startBase, s.endBase, s.start, s.end, x);
  if (result < 0) result = 0;
  if (result > 1) result = 1;
  return result;
}

export function valueEye(eye: EyeConfig, x: number): number {
  let value = 0;
  for (const segment of eye.segments) {
    if (x >= segment.start && x <= segment.end) {
      value += segmentValue(segment, x, true);
      break;
    }
  }
  if (!eye.segments.some((segment) => x >= segment.start && x <= segment.end)) {
    value += x < 0.5 ? (eye.segments[0]?.startBase ?? 0) : (eye.segments[eye.segments.length - 1]?.endBase ?? 0);
  }
  for (const aux of eye.aux) {
    value += segmentValue(aux as PotentialCurveConfig, x, false) * 0.5;
  }
  return value;
}

function eyeRange(eye: EyeConfig, noteTimes: number[]) {
  const first: Array<number | null> = [];
  const last: Array<number | null> = [];
  for (const segment of eye.segments) {
    let firstIndex: number | null = null;
    let lastIndex: number | null = null;
    for (let i = 0; i < noteTimes.length; i += 1) {
      if (noteTimes[i] >= segment.start && noteTimes[i] <= segment.end) {
        if (firstIndex === null) firstIndex = i;
        lastIndex = i;
      }
    }
    first.push(firstIndex);
    last.push(lastIndex);
  }
  return { first, last };
}

function eyeMaxIndices(eye: EyeConfig, noteTimes: number[]) {
  const { first, last } = eyeRange(eye, noteTimes);
  const peaks: Array<number | null> = [];
  for (let curveIndex = 0; curveIndex < eye.segments.length; curveIndex += 1) {
    const firstIndex = first[curveIndex];
    const lastIndex = last[curveIndex];
    if (firstIndex === null || lastIndex === null) {
      peaks.push(null);
      continue;
    }
    let bestIndex: number | null = null;
    let bestValue = Number.NEGATIVE_INFINITY;
    for (let i = firstIndex + 1; i < lastIndex; i += 1) {
      const value = valueEye(eye, noteTimes[i]);
      if (value > bestValue) {
        bestValue = value;
        bestIndex = i;
      }
    }
    peaks.push(bestIndex);
  }
  return peaks;
}

function eyeMaxValue(eye: EyeConfig, noteTimes: number[]) {
  let max = 0;
  for (const time of noteTimes) {
    const value = valueEye(eye, time);
    if (value > max) max = value;
  }
  return max;
}

function potentialValue(curves: PotentialCurveConfig[], x: number): number {
  let value = 0;
  for (const curve of curves) value += segmentValue(curve, x, false);
  return Math.max(-1, Math.min(1, value));
}

function potentialSlope(curves: PotentialCurveConfig[], x: number): number {
  let total = 0;
  for (const p of curves) {
    if (x < p.start || x > p.end) continue;
    let value: number;
    if (x <= p.peakAt) {
      if (p.peakAt === p.start) continue;
      const angle = (Math.PI * (p.peakAt - x)) / (2 * (p.peakAt - p.start));
      value =
        (Math.pow(Math.cos(angle), 2 * p.leftSharp) *
          Math.tan(angle) *
          p.leftSharp *
          p.peak *
          Math.PI) /
        (p.peakAt - p.start);
    } else {
      if (p.peakAt === p.end) continue;
      const angle = (Math.PI * (x - p.peakAt)) / (2 * (p.end - p.peakAt));
      value =
        (Math.pow(Math.cos(angle), 2 * p.rightSharp) *
          Math.tan(angle) *
          p.rightSharp *
          p.peak *
          Math.PI) /
        (p.peakAt - p.end);
    }
    total += p.increase ? value : -value;
  }
  return total;
}

function normalizeRowAuto(value: unknown): Raw {
  const source = parseMaybeJson(value);
  const result: Raw = { ...ROW_AUTO_DEFAULTS };
  for (const key of Object.keys(ROW_AUTO_DEFAULTS) as Array<keyof typeof ROW_AUTO_DEFAULTS>) {
    if (source[key] !== undefined) result[key] = source[key];
  }
  return result;
}

function normalizeNoteAuto(value: unknown): Raw {
  const source = parseMaybeJson(value);
  const result: Raw = { ...NOTE_AUTO_DEFAULTS };
  for (const key of Object.keys(NOTE_AUTO_DEFAULTS) as Array<keyof typeof NOTE_AUTO_DEFAULTS>) {
    if (source[key] !== undefined) result[key] = source[key];
  }
  return result;
}

const PLOSIVES = new Set([
  'p', 'b', 'p̪', 'b̪', 't̼', 'd̼', 't', 'd', 'ʈ', 'ɖ', 'c', 'ɟ', 'k', 'g', 'q', 'ɢ', 'ʡ', 'ʔ',
  'pʰ', 'tʰ', 'kʰ',
]);

function isPlosive(phoneme: Raw): boolean {
  const rawLeft = typeof phoneme['左核心辅音'] === 'string' ? phoneme['左核心辅音'] : '';
  if (!rawLeft) return false;
  const left = rawLeft
    .replaceAll('t͡', 't')
    .replaceAll('d͡', 'd')
    .replaceAll('ɡ', 'g')
    .replaceAll('鏷', 'pʰ')
    .replaceAll('鵜', 'tʰ')
    .replaceAll('錁', 'kʰ');
  return PLOSIVES.has(left);
}

function eyePauseLastIndices(eye: EyeConfig, noteTimes: number[]): number[] {
  const { last } = eyeRange(eye, noteTimes);
  return last
    .slice(0, -1)
    .filter((index): index is number => index !== null);
}

function makeTechnique(type: string, start: number, peakAt: number, end: number, peak: number, extra: Raw) {
  return {
    类型: type,
    开始: start,
    峰的时间: peakAt,
    结束: end,
    峰值: peak,
    峰尖锐: 1,
    注释: '',
    ...extra,
  };
}

function buildTimeline(notes: InternalNote[]) {
  const timeline: Array<{ start: number; duration: number; end: number }> = [];
  let cursor = 0;
  for (const note of notes) {
    timeline.push({ start: cursor, duration: note.duration, end: cursor + note.duration });
    cursor += note.duration;
  }
  return timeline;
}

function timeAtIndex(
  timeline: Array<{ start: number; duration: number; end: number }>,
  index: number,
): number {
  if (timeline.length === 0) return 0;
  const integer = Math.floor(index);
  const frac = index - integer;
  if (integer < 0) {
    const first = timeline[0];
    return first.start + first.duration * frac;
  }
  if (integer < timeline.length) {
    return timeline[integer].start + timeline[integer].duration * frac;
  }
  const last = timeline[timeline.length - 1];
  return last.end + last.duration * frac;
}

function newCurve(): CurveObj {
  return { start: 0.25, peakAt: 0.5, stop: 0.75, peak: 1, sharp: 1, increase: true };
}

function newTrill(): TrillObj {
  return {
    start: 0.25,
    peakAt: 0.5,
    stop: 0.75,
    peak: 1,
    sharp: 0.3,
    rate: 0.75,
    sineRatio: 0.88,
  };
}

function newEcho(): EchoObj {
  return {
    start: 0.25,
    peakAt: 0.5,
    stop: 0.75,
    peak: 0.4,
    sharp: 1,
    delay: 1 / 8,
    durationFactor: 1,
  };
}

function scaleNoteDuration(note: InternalNote, value: number) {
  if (note.duration > 0 && value > 0) {
    note.duration = value;
  }
}

function ensureMinDuration(note: InternalNote, value: number) {
  if (value > note.duration) scaleNoteDuration(note, value);
}

function truncateDiction(note: InternalNote, value: number) {
  note.rightDictionAuto = false;
  note.rightDictionEarlyEnd = value;
}

function clearRuleTechniques(note: InternalNote) {
  note.amplitudeSingle = undefined;
  note.amplitudeList = undefined;
  note.frequencySingle = undefined;
  note.frequencyList = undefined;
  note.trill = undefined;
  note.echo = undefined;
}

function beatGroups(notes: InternalNote[]): Array<[number, number]> {
  const groups: Array<[number, number]> = [];
  let start = 0;
  for (let i = 0; i < notes.length; i += 1) {
    if (notes[i].auto['节拍结束'] === true) {
      groups.push([start, i]);
      start = i + 1;
    }
  }
  return groups;
}

export const beatModes = [
  '前面的音节音高中间台阶上升到后面音节，后面的音节音量下降',
  '前面的音节音高略微上升，后面的音节音高下降、带颤音',
  '前面的音节音量大，后面的音节音量小',
  '前面的音节音量大，后面的音节音量小，静音结束',
  '后面的音节时间变长，音量逐渐变小结束',
  '后面的音节时间变长，音量突然消失结束',
  '前面的音节台阶升高，后面的音音量小，静音结束，整体颤音',
];

export const middleModes = [
  '当前音符时值1拍，颤音',
  '当前音符时值1拍，台阶升高',
  '当前音符时值1拍，结尾升高',
  '当前音符时值1拍，台阶升高，颤音',
  '当前音符时值1拍，高出1个全音',
  '当前音符时值2拍，高出2个全音、颤音',
  '前面时长音符1拍蓄力，当前音符高出2个全音',
  '前面时长音符1拍蓄力，当前音符时值1拍，高出2个全音、带颤音',
  '当前音符和下面一个音符都高出5个半音',
  '前面一个音符高出7个半音，当前音符高出5个半音',
];

export const endingModes = [
  '时长变长，斜坡向上（最后一个节拍的第一个音节、带颤音）',
  '时长变长，突然向上平行持续后突然下降（最后一个节拍的第一个音节、带颤音）',
  '时长变长，突然向上慢慢下降（最后一个节拍的第一个音节、带颤音）',
  '倒数第二个音节变高，最后一个带颤音',
  '最后一个音节后半部略微升高带颤音',
  '最后一个音节前半部略微升高带颤音',
  '最后一个音节后半部升高带颤音',
  '最后一个音节前半部升高带颤音',
  '最后一个音节两次台阶式升高，后半部分带颤音',
  '最后一个音节升高、带颤音',
  '最后一个音节靠前的位置突然突出（前面的音节蓄力）',
];

function applyBeatRule(notes: InternalNote[]) {
  for (const [startIndex, endIndex] of beatGroups(notes)) {
    const first = notes[startIndex];
    const last = notes[endIndex];
    const mode = typeof last.auto['节拍方式'] === 'string' ? last.auto['节拍方式'] : '';
    if (!mode) continue;
    const count = endIndex - startIndex + 1;
    let diff = Math.abs(first.pitch - last.pitch) / 4;
    if (diff > 1) diff = 1;
    switch (mode) {
      case '前面的音节音高中间台阶上升到后面音节，后面的音节音量下降':
        if (count !== 2) return;
        first.frequencySingle = {
          ...newCurve(),
          start: 0.5,
          peakAt: 0.55,
          stop: 1,
          peak: diff,
          sharp: 0.1,
          increase: true,
        };
        first.frequencyList = [
          {
            ...newCurve(),
            start: 0.5,
            peakAt: 0.65,
            stop: 0.8,
            peak: diff / 2,
            sharp: 3,
            increase: false,
          },
        ];
        last.amplitudeSingle = {
          ...newCurve(),
          start: 0.56,
          peakAt: 0.97,
          stop: 1,
          peak: 0.62,
          sharp: 0.1,
          increase: false,
        };
        break;
      case '前面的音节音高略微上升，后面的音节音高下降、带颤音':
        if (count !== 2) return;
        first.frequencySingle = {
          ...newCurve(),
          start: 0,
          peakAt: 0.9,
          stop: 1,
          peak: diff * 0.28,
          sharp: 1,
          increase: true,
        };
        last.amplitudeSingle = {
          ...newCurve(),
          start: 0,
          peakAt: 0.17,
          stop: 1,
          peak: 0.65,
          sharp: 0.6,
          increase: true,
        };
        last.amplitudeList = [
          {
            ...newCurve(),
            start: 0.56,
            peakAt: 0.97,
            stop: 1,
            peak: 0.62,
            sharp: 1,
            increase: false,
          },
        ];
        last.frequencySingle = {
          ...newCurve(),
          start: 0.56,
          peakAt: 0.78,
          stop: 1,
          peak: 0.5,
          sharp: 0.1,
          increase: false,
        };
        last.trill = {
          ...newTrill(),
          start: -0.05,
          peakAt: 0.241,
          stop: 1,
          peak: 0.5333,
          sharp: 0.1,
          rate: 0.97,
          sineRatio: 1,
        };
        break;
      case '前面的音节音量大，后面的音节音量小':
        last.amplitudeSingle = {
          ...newCurve(),
          start: 0,
          peakAt: 0.5,
          stop: 1,
          peak: 0.5,
          sharp: 0.1,
          increase: false,
        };
        break;
      case '前面的音节音量大，后面的音节音量小，静音结束':
        last.amplitudeSingle = {
          ...newCurve(),
          start: 0,
          peakAt: 0.5,
          stop: 1,
          peak: 0.5,
          sharp: 0.1,
          increase: false,
        };
        truncateDiction(last, 0.13);
        break;
      case '后面的音节时间变长，音量逐渐变小结束':
        scaleNoteDuration(last, 1);
        last.amplitudeSingle = {
          ...newCurve(),
          start: 0,
          peakAt: 1,
          stop: 1.05,
          peak: 0.8,
          sharp: 1,
          increase: false,
        };
        break;
      case '后面的音节时间变长，音量突然消失结束':
        scaleNoteDuration(last, 1);
        truncateDiction(last, 0.4);
        break;
      case '前面的音节台阶升高，后面的音音量小，静音结束，整体颤音':
        first.frequencySingle = {
          ...newCurve(),
          start: 0,
          peakAt: 0.175,
          stop: 0.35,
          peak: diff,
          sharp: 0.1,
          increase: false,
        };
        last.amplitudeSingle = {
          ...newCurve(),
          start: 0,
          peakAt: 0.5,
          stop: 1,
          peak: 0.5,
          sharp: 0.1,
          increase: false,
        };
        truncateDiction(last, 0.13);
        last.trill = {
          ...newTrill(),
          start: -0.5,
          peakAt: 0.75,
          stop: 1,
          peak: 0.5333,
          sharp: 0.2,
          rate: 0.7,
          sineRatio: 1,
        };
        break;
      default:
        break;
    }
  }
}

function applyMidFeatureRule(notes: InternalNote[], eye: EyeConfig, noteTimes: number[]) {
  const peaks = eyeMaxIndices(eye, noteTimes);
  for (const peakIndex of peaks) {
    if (peakIndex === null) continue;
    const note = notes[peakIndex];
    if (!note) continue;
    const prev = peakIndex - 1 >= 0 ? notes[peakIndex - 1] : null;
    const next = peakIndex + 1 < notes.length ? notes[peakIndex + 1] : null;
    const feature = typeof note.auto['句子中间特色'] === 'string' ? note.auto['句子中间特色'] : '';
    if (!feature) continue;
    switch (feature) {
      case '当前音符时值1拍，颤音':
        scaleNoteDuration(note, 1);
        note.trill = {
          ...newTrill(),
          start: 0,
          peakAt: 0.1,
          stop: 1,
          peak: 0.45,
          sharp: 0.7,
          rate: 0.75,
          sineRatio: 1,
        };
        break;
      case '当前音符时值1拍，台阶升高':
        scaleNoteDuration(note, 1);
        note.frequencySingle = {
          ...newCurve(),
          start: 0.5,
          peakAt: 0.55,
          stop: 1,
          peak: 0.5,
          sharp: 0.1,
          increase: true,
        };
        break;
      case '当前音符时值1拍，结尾升高':
        scaleNoteDuration(note, 1);
        note.frequencySingle = {
          ...newCurve(),
          start: 0.73,
          peakAt: 0.78,
          stop: 1,
          peak: 0.5,
          sharp: 0.1,
          increase: true,
        };
        note.amplitudeSingle = {
          ...newCurve(),
          start: 0,
          peakAt: 0.9,
          stop: 1,
          peak: 1,
          sharp: 0.6,
          increase: false,
        };
        break;
      case '当前音符时值1拍，台阶升高，颤音':
        scaleNoteDuration(note, 1);
        note.frequencySingle = {
          ...newCurve(),
          start: 0.5,
          peakAt: 0.55,
          stop: 1,
          peak: 0.5,
          sharp: 0.1,
          increase: true,
        };
        note.amplitudeSingle = {
          ...newCurve(),
          start: 0,
          peakAt: 0.23,
          stop: 1,
          peak: 1,
          sharp: 0.3,
          increase: true,
        };
        note.trill = {
          ...newTrill(),
          start: 0,
          peakAt: 0.8,
          stop: 1,
          peak: 0.55,
          sharp: 0.1,
          rate: 0.4,
          sineRatio: 1,
        };
        break;
      case '当前音符时值1拍，高出1个全音':
        if (prev) note.pitch = prev.pitch;
        scaleNoteDuration(note, 1);
        note.frequencySingle = {
          ...newCurve(),
          start: 0,
          peakAt: 0.54,
          stop: 1,
          peak: 0.48,
          sharp: 0.1,
          increase: true,
        };
        note.frequencyList = [
          {
            ...newCurve(),
            start: 0,
            peakAt: 0.09,
            stop: 0.128,
            peak: 0.215,
            sharp: 1,
            increase: true,
          },
          {
            ...newCurve(),
            start: 0.111,
            peakAt: 0.181,
            stop: 0.278,
            peak: 0.221,
            sharp: 1,
            increase: true,
          },
        ];
        break;
      case '当前音符时值2拍，高出2个全音、颤音':
        if (prev) note.pitch = prev.pitch;
        scaleNoteDuration(note, 2);
        note.frequencySingle = {
          ...newCurve(),
          start: 0.08,
          peakAt: 0.23,
          stop: 1,
          peak: 1,
          sharp: 0.25,
          increase: true,
        };
        note.trill = {
          ...newTrill(),
          start: 0.4,
          peakAt: 0.9,
          stop: 1,
          peak: 0.55,
          sharp: 0.8,
          rate: 0.4,
          sineRatio: 1,
        };
        note.amplitudeSingle = {
          ...newCurve(),
          start: 0,
          peakAt: 0.17,
          stop: 1,
          peak: 0.65,
          sharp: 0.6,
          increase: true,
        };
        note.amplitudeList = [
          {
            ...newCurve(),
            start: 0.56,
            peakAt: 0.97,
            stop: 1,
            peak: 0.62,
            sharp: 1,
            increase: false,
          },
        ];
        break;
      case '前面时长音符1拍蓄力，当前音符高出2个全音':
        if (prev) {
          scaleNoteDuration(prev, 1);
          truncateDiction(prev, 0.5);
          note.pitch = prev.pitch;
          prev.frequencySingle = {
            ...newCurve(),
            start: 0.25,
            peakAt: 0.375,
            stop: 0.5,
            peak: 0.25,
            sharp: 0.1,
            increase: true,
          };
          prev.trill = {
            ...newTrill(),
            start: 0.235,
            peakAt: 0.375,
            stop: 0.5,
            peak: 0.45,
            sharp: 0.1,
            rate: 1.7,
            sineRatio: 1,
          };
          prev.echo = {
            ...newEcho(),
            start: 0.274,
            peakAt: 0.375,
            stop: 0.472,
            peak: 0.344,
            sharp: 1.1,
            delay: 0.1,
            durationFactor: 0.5,
          };
        }
        note.frequencySingle = {
          ...newCurve(),
          start: 0.25,
          peakAt: 0.652,
          stop: 1,
          peak: 1,
          sharp: 0.1,
          increase: true,
        };
        note.frequencyList = [
          {
            ...newCurve(),
            start: 0.438,
            peakAt: 0.638,
            stop: 0.798,
            peak: 0.267,
            sharp: 1,
            increase: false,
          },
          {
            ...newCurve(),
            start: 0,
            peakAt: 0.186,
            stop: 0.326,
            peak: 0.466,
            sharp: 1,
            increase: false,
          },
        ];
        break;
      case '前面时长音符1拍蓄力，当前音符时值1拍，高出2个全音、带颤音':
        if (prev) {
          scaleNoteDuration(prev, 1);
          prev.amplitudeSingle = {
            ...newCurve(),
            start: 0,
            peakAt: 0.5,
            stop: 1,
            peak: 0.25,
            sharp: 0.1,
            increase: false,
          };
          note.pitch = prev.pitch;
          scaleNoteDuration(note, 1);
          note.amplitudeSingle = {
            ...newCurve(),
            start: 0,
            peakAt: 0.1,
            stop: 1,
            peak: 0.75,
            sharp: 1,
            increase: true,
          };
          note.frequencySingle = {
            ...newCurve(),
            start: 0.05,
            peakAt: 0.2,
            stop: 1,
            peak: 1,
            sharp: 0.3,
            increase: true,
          };
          note.trill = {
            ...newTrill(),
            start: 0,
            peakAt: 0.5,
            stop: 1,
            peak: 0.55,
            sharp: 0.1,
            rate: 0.7,
            sineRatio: 1,
          };
        }
        break;
      case '当前音符和下面一个音符都高出5个半音':
      case '前面一个音符高出7个半音，当前音符高出5个半音': {
        if (!prev) return;
        const prevPrev = peakIndex - 2 >= 0 ? notes[peakIndex - 2] : null;
        let reference: number;
        if (prevPrev && next) reference = Math.max(prevPrev.pitch, next.pitch);
        else if (prevPrev) reference = prevPrev.pitch;
        else if (next) reference = next.pitch;
        else return;
        prev.pitch =
          feature === '前面一个音符高出7个半音，当前音符高出5个半音' ? reference + 7 : reference + 5;
        note.pitch = reference + 5;
        break;
      }
      default:
        break;
    }
  }
}

function applySlideRule(notes: InternalNote[], rowAuto: Raw) {
  const last = notes[notes.length - 1];
  ensureMinDuration(last, 1);
  const slide = typeof rowAuto['滑音方式'] === 'string' ? rowAuto['滑音方式'] : '';
  if (!slide) return;
  // last beat starts at the note after the previous beat-end (or 0).
  const groups = beatGroups(notes);
  const lastBeatFirstIndex = groups.length > 0 ? groups[groups.length - 1][0] : 0;
  const lastBeatFirst = notes[lastBeatFirstIndex] ?? last;
  const secondLast = notes.length >= 2 ? notes[notes.length - 2] : null;
  const thirdLast = notes.length >= 3 ? notes[notes.length - 3] : null;
  switch (slide) {
    case '时长变长，斜坡向上（最后一个节拍的第一个音节、带颤音）':
      lastBeatFirst.frequencySingle = {
        ...newCurve(),
        start: 0,
        peakAt: 4 / 5,
        stop: 1,
        peak: 0.6,
        sharp: 0.7,
        increase: true,
      };
      lastBeatFirst.trill = {
        ...newTrill(),
        start: 0,
        peakAt: 4 / 5,
        stop: 1,
        peak: 0.5,
        sharp: 0.45,
        rate: 0.53,
        sineRatio: 1,
      };
      ensureMinDuration(lastBeatFirst, 1);
      break;
    case '时长变长，突然向上平行持续后突然下降（最后一个节拍的第一个音节、带颤音）':
      lastBeatFirst.frequencySingle = {
        ...newCurve(),
        start: 0,
        peakAt: 0.5,
        stop: 1,
        peak: 0.6,
        sharp: 0.1,
        increase: true,
      };
      lastBeatFirst.trill = {
        ...newTrill(),
        start: 0,
        peakAt: 0.5,
        stop: 1,
        peak: 0.5,
        sharp: 0.2,
        rate: 0.54,
        sineRatio: 1,
      };
      ensureMinDuration(lastBeatFirst, 1);
      break;
    case '时长变长，突然向上慢慢下降（最后一个节拍的第一个音节、带颤音）':
      lastBeatFirst.frequencySingle = {
        ...newCurve(),
        start: 0,
        peakAt: 1 / 5,
        stop: 1,
        peak: 0.6,
        sharp: 0.7,
        increase: true,
      };
      lastBeatFirst.trill = {
        ...newTrill(),
        start: 0.11,
        peakAt: 0.23,
        stop: 1,
        peak: 0.5,
        sharp: 0.2,
        rate: 0.53,
        sineRatio: 1,
      };
      ensureMinDuration(lastBeatFirst, 1);
      break;
    case '倒数第二个音节变高，最后一个带颤音': {
      if (!secondLast) return;
      const pThird = thirdLast ? thirdLast.pitch : 0;
      const pSecond = secondLast.pitch;
      const pLast = last.pitch;
      const highest = Math.max(pThird, pSecond, pLast) + 4;
      secondLast.pitch = highest;
      const lower = highest - 5;
      if (thirdLast && thirdLast.pitch < lower) thirdLast.pitch = lower;
      if (last.pitch < lower) last.pitch = lower;
      last.trill = {
        ...newTrill(),
        start: 0,
        peakAt: 1 / 3,
        stop: 1,
        peak: 0.6,
        sharp: 1,
        rate: 0.75,
        sineRatio: 1,
      };
      break;
    }
    case '最后一个音节后半部略微升高带颤音':
      last.frequencySingle = {
        ...newCurve(),
        start: 0.5,
        peakAt: 0.75,
        stop: 1,
        peak: 0.25,
        sharp: 0.1,
        increase: true,
      };
      last.trill = {
        ...newTrill(),
        start: 0.47,
        peakAt: 0.75,
        stop: 1,
        peak: 0.45,
        sharp: 0.1,
        rate: 0.75,
        sineRatio: 1,
      };
      break;
    case '最后一个音节前半部略微升高带颤音':
      last.frequencySingle = {
        ...newCurve(),
        start: 0,
        peakAt: 0.25,
        stop: 0.5,
        peak: 0.25,
        sharp: 0.1,
        increase: true,
      };
      last.trill = {
        ...newTrill(),
        start: 0.47,
        peakAt: 0.75,
        stop: 1,
        peak: 0.45,
        sharp: 0.1,
        rate: 0.75,
        sineRatio: 1,
      };
      break;
    case '最后一个音节后半部升高带颤音':
      if (!secondLast) return;
      last.pitch = secondLast.pitch;
      last.frequencySingle = {
        ...newCurve(),
        start: 0.5,
        peakAt: 0.552,
        stop: 1,
        peak: 0.8,
        sharp: 0.1,
        increase: true,
      };
      last.frequencyList = [
        {
          ...newCurve(),
          start: 0,
          peakAt: 1,
          stop: 1.1,
          peak: 0.3,
          sharp: 0.7,
          increase: true,
        },
      ];
      last.trill = {
        ...newTrill(),
        start: 0.47,
        peakAt: 0.54,
        stop: 1,
        peak: 0.63,
        sharp: 0.1,
        rate: 0.88,
        sineRatio: 1,
      };
      last.amplitudeSingle = {
        ...newCurve(),
        start: 0,
        peakAt: 0.17,
        stop: 1,
        peak: 0.65,
        sharp: 0.6,
        increase: true,
      };
      last.amplitudeList = [
        {
          ...newCurve(),
          start: 0.56,
          peakAt: 0.97,
          stop: 1,
          peak: 0.62,
          sharp: 1,
          increase: false,
        },
      ];
      break;
    case '最后一个音节前半部升高带颤音':
      last.frequencySingle = {
        ...newCurve(),
        start: 0,
        peakAt: 0.25,
        stop: 0.5,
        peak: 0.8,
        sharp: 0.1,
        increase: true,
      };
      last.trill = {
        ...newTrill(),
        start: 0.47,
        peakAt: 0.54,
        stop: 1,
        peak: 0.63,
        sharp: 0.1,
        rate: 0.88,
        sineRatio: 1,
      };
      break;
    case '最后一个音节两次台阶式升高，后半部分带颤音':
      last.pitch = (secondLast ? secondLast.pitch : last.pitch) + 2;
      last.frequencySingle = {
        ...newCurve(),
        start: 0.5,
        peakAt: 0.75,
        stop: 1,
        peak: 0.6,
        sharp: 0.1,
        increase: true,
      };
      last.trill = {
        ...newTrill(),
        start: 0.47,
        peakAt: 0.75,
        stop: 1,
        peak: 0.45,
        sharp: 0.1,
        rate: 0.75,
        sineRatio: 1,
      };
      break;
    case '最后一个音节升高、带颤音':
      last.pitch = (secondLast ? secondLast.pitch : last.pitch) + 2;
      last.trill = {
        ...newTrill(),
        start: 0,
        peakAt: 0.75,
        stop: 1,
        peak: 0.45,
        sharp: 0.3,
        rate: 0.75,
        sineRatio: 1,
      };
      break;
    case '最后一个音节靠前的位置突然突出（前面的音节蓄力）':
      if (!secondLast) return;
      secondLast.amplitudeSingle = {
        ...newCurve(),
        start: 0,
        peakAt: 0.8,
        stop: 1.1,
        peak: 0.5,
        sharp: 1,
        increase: false,
      };
      secondLast.frequencySingle = {
        ...newCurve(),
        start: 0.5,
        peakAt: 0.75,
        stop: 1,
        peak: 0.5,
        sharp: 0.1,
        increase: false,
      };
      scaleNoteDuration(last, 2);
      last.pitch = secondLast.pitch;
      last.amplitudeSingle = {
        ...newCurve(),
        start: 0.15,
        peakAt: (0.15 + 0.365) / 2,
        stop: 0.365,
        peak: 0.6,
        sharp: 1,
        increase: true,
      };
      last.frequencySingle = {
        ...newCurve(),
        start: 0.15,
        peakAt: (0.15 + 0.365) / 2,
        stop: 0.365,
        peak: 0.8,
        sharp: 1,
        increase: true,
      };
      last.trill = {
        ...newTrill(),
        start: 0.5,
        peakAt: 0.85,
        stop: 1,
        peak: 0.5,
        sharp: 0.3,
        rate: 0.75,
        sineRatio: 0.88,
      };
      break;
    default:
      break;
  }
}

function parseIntLike(value: unknown): number {
  return Number.parseInt(String(value), 10);
}

function parseFloatLike(value: unknown): number {
  return Number.parseFloat(String(value));
}

function normalizeArrangement(project: Raw) {
  const raw = project['编曲'];
  let source: unknown = raw;
  if (typeof raw === 'string') {
    try {
      source = JSON.parse(raw);
    } catch {
      return;
    }
  }
  if (!isRecord(source)) return;
  if (Object.keys(source).length === 0) return;
  const out: Raw = {};
  const trackCountRaw = source['musica_array_length'];
  const trackCount = trackCountRaw === undefined ? 0 : parseIntLike(trackCountRaw);
  out['musica_array_length'] = trackCount;
  for (let i = 0; i < trackCount; i += 1) {
    const prefix = `musica_${i}`;
    const get = (suffix: string) => source[`${prefix}_${suffix}`];
    const sheetType = get('music_sheet_type');
    out[`${prefix}_music_sheet_type`] = sheetType ? sheetType : 'user_edit';

    const userDefine = `${prefix}_user_define`;
    const instrumentCountRaw = source[`${userDefine}_instrument_count`];
    const instruments: Array<{ index: unknown; red: unknown; green: unknown; blue: unknown }> = [];
    if (instrumentCountRaw === undefined) {
      instruments.push({ index: '0', red: 255, green: 0, blue: 0 });
    } else {
      const instrumentCount = parseIntLike(instrumentCountRaw);
      for (let j = 0; j < instrumentCount; j += 1) {
        const read = (suffix: string) => source[`${userDefine}_${suffix}_${j}`];
        instruments.push({
          index: read('instrument') === undefined ? '0' : read('instrument'),
          red: read('instrument_red') === undefined ? 255 : read('instrument_red'),
          green: read('instrument_green') === undefined ? 0 : read('instrument_green'),
          blue: read('instrument_blue') === undefined ? 0 : read('instrument_blue'),
        });
      }
    }
    out[`${userDefine}_instrument_count`] = instruments.length;
    instruments.forEach((instrument, j) => {
      out[`${userDefine}_instrument_${j}`] = instrument.index;
      out[`${userDefine}_instrument_red_${j}`] = instrument.red;
      out[`${userDefine}_instrument_green_${j}`] = instrument.green;
      out[`${userDefine}_instrument_blue_${j}`] = instrument.blue;
    });
    out[`${userDefine}_volume`] =
      source[`${userDefine}_volume`] === undefined ? 1 : parseFloatLike(source[`${userDefine}_volume`]);
    out[`${userDefine}_align_point`] =
      source[`${userDefine}_align_point`] === undefined
        ? 0
        : parseFloatLike(source[`${userDefine}_align_point`]);
    const sheetLengthRaw = source[`${userDefine}_music_sheet_length`];
    const sheetLength = sheetLengthRaw === undefined ? 0 : parseIntLike(sheetLengthRaw);
    out[`${userDefine}_music_sheet_length`] = sheetLength;
    for (let k = 0; k < sheetLength; k += 1) {
      const sheetPrefix = `${userDefine}_music_sheet_${k}`;
      const read = (suffix: string) => source[`${sheetPrefix}_${suffix}`];
      out[`${sheetPrefix}_instrument_index`] =
        read('instrument_index') === undefined ? 0 : parseIntLike(read('instrument_index'));
      out[`${sheetPrefix}_pitch`] = read('pitch') === undefined ? 60 : parseIntLike(read('pitch'));
      out[`${sheetPrefix}_start`] = read('start') === undefined ? 0 : parseFloatLike(read('start'));
      out[`${sheetPrefix}_duration`] =
        read('duration') === undefined ? 0 : parseFloatLike(read('duration'));
      out[`${sheetPrefix}_strength`] =
        read('strength') === undefined ? 0 : parseFloatLike(read('strength'));
    }

    out[`${prefix}_echo_instrument`] = get('echo_instrument') === undefined ? '0' : get('echo_instrument');
    out[`${prefix}_echo_volume`] =
      get('echo_volume') === undefined ? 1 : parseFloatLike(get('echo_volume'));
    out[`${prefix}_name`] = get('name') === undefined ? '未命名' : get('name');
    out[`${prefix}_note`] = get('note') === undefined ? '在这里添加编曲的注释' : get('note');
    out[`${prefix}_color`] = get('color') === undefined ? 'blue' : get('color');
    out[`${prefix}_type`] = get('type') === undefined ? '' : get('type');
    out[`${prefix}_align`] = get('align') === undefined ? 'left' : get('align');
  }
  project['编曲'] = out;
}

function normalizeBeatConfig(project: Raw) {
  const raw = project['打节拍'];
  let value: unknown = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw);
    } catch {
      value = undefined;
    }
  }
  const isModern =
    isRecord(value) &&
    ('旋律乐器' in value || '鼓乐器' in value || '打节拍' in value);
  if (isRecord(value) && Object.keys(value).length === 0) return;
  if (!isModern) {
    project['打节拍'] = cloneJson(DEFAULT_BEAT_CONFIG as Raw);
  } else if (value !== raw) {
    project['打节拍'] = value;
  }
}

function normalizeTimbreList(project: Raw) {
  let value: unknown = project['音色'];
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return;
    }
    project['音色'] = value;
  }
  if (!Array.isArray(value)) return;
  for (let index = 0; index < value.length; index += 1) {
    const timbre = value[index];
    if (!isRecord(timbre)) continue;
    if (!Object.keys(timbre).some((key) => key !== '名称')) continue;
    const out: Raw = {
      签名: timbre['签名'] ?? '大市唱音色1.0',
      类型: timbre['类型'] ?? '厚度',
      名称: timbre['名称'] ?? '未命名',
    };
    if (timbre['头像']) out['头像'] = timbre['头像'];
    out['注释'] =
      timbre['注释'] === undefined ? '在这里输入音色的注释。' : timbre['注释'];
    out['颜色'] = timbre['颜色'] ?? 'blue';
    out['身高'] = timbre['身高'] ?? 150;
    out['身高自动'] = timbre['身高自动'] ?? false;
    out['滤波'] =
      timbre['滤波'] ?? { 最小值: -1, 最大值: 1, 只能为正: false, 控制点数组: [] };
    out['滤波跟随频率'] = timbre['滤波跟随频率'] ?? false;
    out['保留低倍频'] = timbre['保留低倍频'] ?? false;
    out['第一倍频振幅'] = timbre['第一倍频振幅'] ?? 1;
    out['第二倍频振幅'] = timbre['第二倍频振幅'] ?? 0.35;
    out['共振峰宽度'] = timbre['共振峰宽度'] ?? 2.4;
    out['高阶共振峰频谱位置'] = timbre['高阶共振峰频谱位置'] ?? -0.2;
    if (timbre['音色'] !== undefined) out['音色'] = timbre['音色'];
    value[index] = out;
  }
}

function serializeDefaultEyes(): Raw[] {
  return DEFAULT_EYES.map((eye) => ({
    名称: eye.name,
    注释: eye.comment,
    眼睛数组: eye.segments.map((segment) => ({
      开始: segment.start,
      峰的时间: segment.peakAt,
      结束: segment.end,
      峰值: segment.peak,
      左尖锐: segment.leftSharp,
      右尖锐: segment.rightSharp,
      开始基值: segment.startBase,
      结束基值: segment.endBase,
    })),
    辅助数组: [],
  }));
}

function serializeDefaultPotentials(): Raw[] {
  return DEFAULT_POTENTIALS.map((curve) => ({
    m开始x: curve.start,
    m峰的x: curve.peakAt,
    m结束x: curve.end,
    m峰值: curve.peak,
    m左尖锐: curve.leftSharp,
    m右尖锐: curve.rightSharp,
    m增加: curve.increase,
  }));
}

function normalizeTechnique(technique: Raw): Raw {
  const type = typeof technique['类型'] === 'string' ? technique['类型'] : '';
  const out: Raw = {
    类型: type,
    开始: technique['开始'] === undefined ? 0.25 : technique['开始'],
    峰的时间: technique['峰的时间'] === undefined ? 0.5 : technique['峰的时间'],
    结束: technique['结束'] === undefined ? 0.75 : technique['结束'],
    峰值: technique['峰值'] === undefined ? 1 : technique['峰值'],
    峰尖锐: technique['峰尖锐'] === undefined ? 1 : technique['峰尖锐'],
    注释: technique['注释'] === undefined ? '' : technique['注释'],
  };
  if (type === 'amplitude') {
    out['强度增加'] = technique['强度增加'] === undefined ? true : technique['强度增加'];
  } else if (type === 'frequency') {
    out['频率增加'] = technique['频率增加'] === undefined ? true : technique['频率增加'];
  } else if (type === 'trill') {
    out['颤音速度'] = technique['颤音速度'] === undefined ? 1 : technique['颤音速度'];
    out['颤音相位'] = technique['颤音相位'] === undefined ? 0 : technique['颤音相位'];
    out['颤音速度渐变'] =
      technique['颤音速度渐变'] === undefined ? 0 : technique['颤音速度渐变'];
    out['颤音正弦比例'] =
      technique['颤音正弦比例'] === undefined ? 1 : technique['颤音正弦比例'];
  } else if (type === 'echo') {
    out['回音延迟'] = technique['回音延迟'] === undefined ? 0.6 : technique['回音延迟'];
    out['回音持续'] = technique['回音持续'] === undefined ? 3 : technique['回音持续'];
    out['回音开始频率'] =
      technique['回音开始频率'] === undefined ? 0 : technique['回音开始频率'];
    out['回音结束频率'] =
      technique['回音结束频率'] === undefined ? -1 : technique['回音结束频率'];
    out['回音形状'] = technique['回音形状'] === undefined ? 0 : technique['回音形状'];
  } else if (type === 'overdrive') {
    out['过载前放大'] = technique['过载前放大'] === undefined ? 1 : technique['过载前放大'];
    out['过载斩波尖锐度'] =
      technique['过载斩波尖锐度'] === undefined ? 0.75 : technique['过载斩波尖锐度'];
  }
  return out;
}

function normalizeScoreConfig(project: Raw) {
  let value: unknown = project['谱曲'];
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      value = undefined;
    }
  }
  if (!isRecord(value)) {
    project['谱曲'] = { 眼睛: serializeDefaultEyes(), 整体势: serializeDefaultPotentials() };
    return;
  }
  const eyes = Array.isArray(value['眼睛']) ? (value['眼睛'] as unknown[]) : serializeDefaultEyes();
  if (Array.isArray(value['眼睛'])) {
    eyes.forEach((eye, index) => {
      if (!isRecord(eye)) return;
      eye['注释'] =
        index < DEFAULT_EYES.length ? DEFAULT_EYES[index].comment : '在这里添加眼睛曲线的注释';
      if (eye['辅助数组'] === undefined) eye['辅助数组'] = [];
    });
  }
  const potentials = Array.isArray(value['整体势'])
    ? value['整体势']
    : serializeDefaultPotentials();
  project['谱曲'] = { 眼睛: eyes, 整体势: potentials };
}

export function autoComposeProject(project: Raw, now = Date.now()): AutoComposeResult {
  const warnings: string[] = [];
  const rows = Array.isArray(project['声乐曲']) ? (project['声乐曲'] as Raw[]) : [];
  for (const row of rows) {
    if (typeof row['乐器'] === 'string') {
      const legacyInstruments = row['乐器'] as string;
      row['乐器'] = Array.from({ length: 5 }, (_, index) =>
        index < legacyInstruments.length ? legacyInstruments[index] : '',
      );
    }
  }
  const eyes = parseEyes(project);
  const potentials = parsePotentials(project);
  let editingIndex = num(project['正在编辑的行的索引'], 0);
  if (!Number.isInteger(editingIndex)) editingIndex = 0;

  const findEye = (name: string): EyeConfig => eyes.find((eye) => eye.name === name) ?? eyes[0];

  const timbreNames: string[] = [];
  const rawTimbre = project['音色'];
  let parsedTimbre: unknown = rawTimbre;
  if (typeof rawTimbre === 'string') {
    try {
      parsedTimbre = JSON.parse(rawTimbre);
    } catch {
      parsedTimbre = {};
    }
  }
  const timbreValues = Array.isArray(parsedTimbre)
    ? parsedTimbre
    : isRecord(parsedTimbre)
      ? Object.values(parsedTimbre)
      : [];
  for (const value of timbreValues) {
    if (isRecord(value) && typeof value['名称'] === 'string' && value['名称']) {
      timbreNames.push(value['名称']);
    }
  }
  const defaultRole = timbreNames[0] ?? '女生1';
  const normalizeRoles = (row: Raw) => {
    const roles = Array.isArray(row['角色']) ? (row['角色'] as string[]) : [];
    while (roles.length < 5) roles.push('');
    const firstValid =
      roles[0] && (timbreNames.length === 0 || timbreNames.includes(roles[0])) ? roles[0] : defaultRole;
    row['角色'] = [firstValid, '', '', '', ''];
  };

  // Collect vocal rows (pure music / rap / recitation / empty rows are skipped).
  const nonPureRows = rows.filter((row) => row['纯音乐'] !== true);
  const nonPureTimes = nonPureRows.map((row) => num(normalizeRowAuto(row['自动谱曲'])['句子在整体势的时间点'], 0));
  normalizeSpacing(nonPureTimes);
  const nonPurePotentials = nonPureTimes.map((time) => potentialValue(potentials, time));
  const minPotential = Math.min(...nonPurePotentials);
  const maxPotential = Math.max(...nonPurePotentials);
  const potentialVar = Math.abs(maxPotential - minPotential) > 1e-6;

  let activeIndex = 0;
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const rowAuto = normalizeRowAuto(row['自动谱曲']);
    row['自动谱曲'] = rowAuto;
    const rowNotes = Array.isArray(row['音符']) ? (row['音符'] as Raw[]) : [];
    const isPure = row['纯音乐'] === true;
    const isRap = row['说唱'] === true;
    const isRead = row['纯朗读'] === true;
    if (isPure || isRap || isRead || rowNotes.length === 0) continue;
    const currentNonPureIndex = activeIndex;
    activeIndex += 1;

    const internalNotes: InternalNote[] = [];
    const singleRestRow =
      rowNotes.length === 1 &&
      isRecord(rowNotes[0]['音节发音']) &&
      rowNotes[0]['音节发音']['休止符'] === true;
    for (const sourceNote of rowNotes) {
      const phoneme = isRecord(sourceNote['音节发音']) ? cloneJson(sourceNote['音节发音']) : {};
      const rest = phoneme['休止符'] === true;
      const tied = sourceNote['连音'] === true;
      if ((rest && !singleRestRow) || tied) continue;
      const noteAuto = normalizeNoteAuto(sourceNote['自动谱曲']);
      internalNotes.push({
        source: sourceNote,
        phoneme,
        auto: noteAuto,
        pitch: 60,
        duration: 0.5,
        leftTransition: 0.09375,
        rightTransition: 0.09375,
        leftBuild: 0.09375,
        rightFade: 0.09375,
        rightDictionAuto: true,
        rightDictionEarlyEnd: 0,
      });
    }
    if (internalNotes.length === 0) continue;
    internalNotes[internalNotes.length - 1].auto['节拍结束'] = true;

    for (const note of internalNotes) {
      note.leftBuild = isPlosive(note.phoneme) ? 0.09375 * 0.21 : 0.09375;
      note.rightFade = 0.09375;
    }

    const noteTimesRaw = internalNotes.map((note) => num(note.auto['音节在眼睛曲线的的时间点'], 0));
    normalizeSpacing(noteTimesRaw);
    internalNotes.forEach((note, i) => {
      note.auto['音节在眼睛曲线的的时间点'] = noteTimesRaw[i];
    });

    const eye = findEye(String(rowAuto['眼睛曲线名称'] ?? ''));
    const potentialAtRow = potentialValue(potentials, num(rowAuto['句子在整体势的时间点'], 0));
    const slope = potentialSlope(potentials, num(rowAuto['句子在整体势的时间点'], 0));
    const domainScale = bool(rowAuto['眼睛曲线声域自动'], true)
      ? lerp(0.25, 2, -1, 1, potentialAtRow)
      : num(rowAuto['眼睛曲线声域'], 1);
    const eyeScale = 12 * domainScale;
    const rotation = num(rowAuto['整体势旋转'], 0);
    const rotationSpan = slope * Math.min(internalNotes.length, 7) * 0.023 * rotation;
    const maxEye = eyeMaxValue(eye, noteTimesRaw);
    for (let i = 0; i < internalNotes.length; i += 1) {
      const note = internalNotes[i];
      const indexOffset = lerp(-rotationSpan, rotationSpan, 0, internalNotes.length - 1, i);
      const eyeValue = valueEye(eye, num(note.auto['音节在眼睛曲线的的时间点'], 0));
      note.pitch =
        60 +
        potentialAtRow * 12 +
        indexOffset * 12 +
        (eyeValue - maxEye / 2) * eyeScale;
    }

    applyBeatRule(internalNotes);
    applyMidFeatureRule(internalNotes, eye, noteTimesRaw);
    applySlideRule(internalNotes, rowAuto);

    // Eye-gap pauses.
    const pauseIndices = eyePauseLastIndices(eye, noteTimesRaw);
    for (const pauseIndex of pauseIndices) {
      const note = internalNotes[pauseIndex];
      if (!note || note.auto['眼睛之间停顿'] !== true) continue;
      if (
        note.duration !== 0.5 ||
        note.amplitudeSingle ||
        note.frequencySingle ||
        note.echo ||
        note.trill
      ) {
        scaleNoteDuration(note, 0.5);
        clearRuleTechniques(note);
      }
      truncateDiction(note, 0.225);
    }

    const timeline = buildTimeline(internalNotes);

    // Round durations and derive note boundaries.
    for (const note of internalNotes) {
      let rounded = Math.round(note.duration * 8) / 8;
      if (rounded <= 0) rounded = 1 / 8;
      note.duration = rounded;
    }
    internalNotes.forEach((note, i) => {
      const isFirst = i === 0;
      const isLast = i === internalNotes.length - 1;
      note.leftTransition = isFirst ? 0 : 0.1875 * note.duration;
      note.rightTransition = isLast ? 0 : 0.1875 * note.duration;
    });

    // Volume adaptation.
    if (potentialVar && currentNonPureIndex >= 0) {
      const rowPotential = nonPurePotentials[currentNonPureIndex];
      const factor = lerp(0.37, 1.13, minPotential, maxPotential, rowPotential);
      row['声乐曲音量'] = 0.84 * factor;
      row['编曲修饰音量'] = 0.42 * factor;
      row['打节拍旋律音量'] = 0.5 * factor;
      row['打节拍鼓音量'] = 0.5 * factor;
    }

    const techniques: Raw[] = [];
    const pushCurveTechnique = (
      type: 'amplitude' | 'frequency',
      curve: CurveObj,
      noteIndex: number,
    ) => {
      const start = timeAtIndex(timeline, noteIndex + curve.start);
      const peakAt = timeAtIndex(timeline, noteIndex + curve.peakAt);
      const end = timeAtIndex(timeline, noteIndex + curve.stop);
      if (type === 'amplitude') {
        techniques.push(
          makeTechnique('amplitude', start, peakAt, end, curve.peak, {
            强度增加: curve.increase,
            峰尖锐: curve.sharp,
          }),
        );
      } else {
        techniques.push(
          makeTechnique('frequency', start, peakAt, end, curve.peak, {
            频率增加: curve.increase,
            峰尖锐: curve.sharp,
          }),
        );
      }
    };
    for (let i = 0; i < internalNotes.length; i += 1) {
      const note = internalNotes[i];
      if (note.amplitudeSingle) pushCurveTechnique('amplitude', note.amplitudeSingle, i);
      if (note.amplitudeList) {
        for (const curve of note.amplitudeList) pushCurveTechnique('amplitude', curve, i);
      }
      if (note.frequencySingle) pushCurveTechnique('frequency', note.frequencySingle, i);
      if (note.frequencyList) {
        for (const curve of note.frequencyList) pushCurveTechnique('frequency', curve, i);
      }
      if (note.trill) {
        const t = note.trill;
        const start = timeAtIndex(timeline, i + t.start);
        const peakAt = timeAtIndex(timeline, i + t.peakAt);
        const end = timeAtIndex(timeline, i + t.stop);
        techniques.push(
          makeTechnique('trill', start, peakAt, end, t.peak, {
            峰尖锐: t.sharp,
            颤音速度: t.rate,
            颤音相位: 0,
            颤音速度渐变: 0,
            颤音正弦比例: t.sineRatio,
          }),
        );
      }
      if (note.echo) {
        const e = note.echo;
        const start = timeAtIndex(timeline, i + e.start);
        const peakAt = timeAtIndex(timeline, i + e.peakAt);
        const end = timeAtIndex(timeline, i + e.stop);
        const baseIndex = Math.floor(e.start);
        const baseDuration =
          baseIndex >= 0 && baseIndex < internalNotes.length ? internalNotes[baseIndex].duration : 1;
        techniques.push(
          {
            类型: 'echo',
            开始: start,
            峰的时间: peakAt,
            结束: end,
            峰值: e.peak,
            峰尖锐: e.sharp,
            注释: '',
            回音延迟: e.delay,
            回音持续: baseDuration * e.durationFactor,
            回音开始频率: 0,
            回音结束频率: -1,
            回音形状: 0,
          },
        );
      }
    }

    // Amplitude envelope from eyes, matching the old post-processing pass.
    const noteTimesForEnvelope = internalNotes.map((note) =>
      num(note.auto['音节在眼睛曲线的的时间点'], 0),
    );
    const envelopeRanges = eyeRange(eye, noteTimesForEnvelope);
    const envelopePeaks = eyeMaxIndices(eye, noteTimesForEnvelope);
    for (let curveIndex = 0; curveIndex < eye.segments.length; curveIndex += 1) {
      const firstIndex = envelopeRanges.first[curveIndex];
      const peakIndex = envelopePeaks[curveIndex];
      const lastIndex = envelopeRanges.last[curveIndex];
      if (firstIndex === null || lastIndex === null) continue;
      const firstTime = timeAtIndex(timeline, firstIndex);
      const peakTime = timeAtIndex(timeline, (peakIndex ?? 0) + 0.5);
      const endTime = timeAtIndex(timeline, lastIndex + 1);
      if (curveIndex === 0) {
        techniques.push(makeTechnique('amplitude', firstTime, firstTime, peakTime, 0.4, { 强度增加: false }));
      }
      if (curveIndex + 1 < eye.segments.length) {
        const nextFirst = envelopeRanges.first[curveIndex + 1];
        const nextPeak = envelopePeaks[curveIndex + 1];
        if (nextFirst !== null) {
          const nextFirstTime = timeAtIndex(timeline, nextFirst);
          const nextPeakTime = timeAtIndex(timeline, (nextPeak ?? 0) + 0.5);
          techniques.push(
            makeTechnique('amplitude', peakTime, nextFirstTime, nextPeakTime, 0.4, { 强度增加: false }),
          );
        }
      } else {
        techniques.push(makeTechnique('amplitude', peakTime, endTime, endTime, 0.4, { 强度增加: false }));
      }
    }

    // Write notes back, keeping untouched fields from the original note objects.
    const outputNotes: Raw[] = internalNotes.map((note) => {
      const output: Raw = cloneJson(note.source);
      output['音高'] = note.pitch;
      output['时长'] = note.duration;
      output['左侧过度时长'] = note.leftTransition;
      output['右侧过度时长'] = note.rightTransition;
      output['左侧吐字自动'] = true;
      output['左侧吐字延迟开始'] = 0;
      output['左侧吐字建立耗时'] = note.leftBuild;
      output['右侧吐字自动'] = note.rightDictionAuto;
      output['右侧吐字消失耗时'] = note.rightFade;
      output['右侧吐字提前结束'] = note.rightDictionEarlyEnd;
      output['连音'] = false;
      output['编曲修饰'] = [];
      output['自动谱曲'] = note.auto;
      output['音节发音'] = note.phoneme;
      return output;
    });

    const oldNotesJson = JSON.stringify(row['音符'] ?? []);
    const oldTechJson = JSON.stringify(row['技巧'] ?? []);
    row['音符'] = outputNotes;
    row['技巧'] = techniques;
    normalizeRoles(row);
    row['调号自动'] = true;
    row['打节拍配置名称'] = '丁香';
    row['打节拍衔接'] = '自动';
    if (!Array.isArray(row['乐器'])) row['乐器'] = ['', '', '', '', ''];
    if (!(row['乐器'] as string[])[0]) {
      (row['乐器'] as string[])[0] = 'MidiInstrument✾defalult✾72';
    }
    if (JSON.stringify(outputNotes) !== oldNotesJson || JSON.stringify(techniques) !== oldTechJson) {
      row['最后编辑时间'] = now;
    }
  }

  // Remove existing pure-music rows, matching the whole-song composition mode.
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    if (rows[i]['纯音乐'] === true) {
      rows.splice(i, 1);
      if (editingIndex > i) editingIndex -= 1;
      else if (editingIndex === i) editingIndex = -1;
    }
  }

  // Insert cloned pure-music rows before each paragraph, before the first row, and after the last.
  const applyPureRow = (row: Raw) => {
    normalizeRoles(row);
    const techniques = Array.isArray(row['技巧']) ? (row['技巧'] as Raw[]) : [];
    row['技巧'] = techniques.filter((tech) => !String(tech?.['类型'] ?? '').startsWith('timbre_switch_'));
    if (!Array.isArray(row['乐器'])) row['乐器'] = ['', '', '', '', ''];
    (row['乐器'] as string[])[0] = 'MidiInstrument✾defalult✾0';
    row['调号自动'] = false;
    row['调号'] = 72;
    row['声乐曲音量'] = 0.84 * 0.45;
    row['声乐曲清擦相对音量'] = 1;
    row['编曲修饰音量'] = 0.42;
    row['打节拍旋律音量'] = 0.5;
    row['打节拍鼓音量'] = 0.5;
    row['最后编辑时间'] = now;
  };
  const makePureClone = (source: Raw) => {
    const clone = cloneJson(source);
    clone['纯音乐'] = true;
    clone['纯朗读'] = false;
    clone['说唱'] = false;
    const auto = normalizeRowAuto(clone['自动谱曲']);
    auto['自然段开始'] = false;
    clone['自动谱曲'] = auto;
    return clone;
  };
  const insertRow = (index: number, row: Raw) => {
    rows.splice(index, 0, row);
    if (editingIndex >= index) editingIndex += 1;
  };

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (row['纯音乐'] === true || row['纯朗读'] === true || row['说唱'] === true) continue;
    if (i === 0) {
      const clone = makePureClone(rows[0]);
      applyPureRow(clone);
      insertRow(0, clone);
      i += 1;
    } else if (normalizeRowAuto(row['自动谱曲'])['自然段开始'] === true) {
      const clone = makePureClone(rows[i]);
      applyPureRow(clone);
      insertRow(i, clone);
      i += 1;
    } else if (i === rows.length - 1) {
      const clone = makePureClone(rows[i]);
      applyPureRow(clone);
      insertRow(rows.length, clone);
      i += 1;
    }
  }

  project['正在编辑的行的索引'] = editingIndex;
  const globalAudio = project['全局音频'];
  if (isRecord(globalAudio) && '被人声滤波' in globalAudio) {
    if (globalAudio['被人声滤波干湿比'] === undefined) {
      globalAudio['被人声滤波干湿比'] = globalAudio['被人声滤波'] === true ? 1 : 0;
    }
    delete globalAudio['被人声滤波'];
  } else if (globalAudio === undefined) {
    project['全局音频'] = {
      被人声滤波干湿比: 1,
      音量: 1,
      平移: 0,
      文件名: null,
      原始数据: '',
    };
  }
  normalizeArrangement(project);
  normalizeBeatConfig(project);
  normalizeTimbreList(project);
  normalizeScoreConfig(project);

  const beatConfig = project['打节拍'];
  const beatList =
    isRecord(beatConfig) && Array.isArray(beatConfig['打节拍'])
      ? (beatConfig['打节拍'] as Raw[])
      : [];
  const beatNames = beatList
    .map((item) => (isRecord(item) && typeof item['名称'] === 'string' ? item['名称'] : ''))
    .filter(Boolean);
  const firstBeatName = beatNames[0] ?? '丁香';
  const scoreConfig = project['谱曲'];
  const eyeList =
    isRecord(scoreConfig) && Array.isArray(scoreConfig['眼睛'])
      ? (scoreConfig['眼睛'] as Raw[])
      : [];
  const eyeNames = eyeList
    .map((item) => (isRecord(item) && typeof item['名称'] === 'string' ? item['名称'] : ''))
    .filter(Boolean);
  const firstEyeName = eyeNames[0] ?? DEFAULT_EYES[0].name;

  // Normalize legacy row/note fields to the current .dsc shape.
  for (const row of rows) {
    row['自动谱曲'] = normalizeRowAuto(row['自动谱曲']);
    const legacyBeatName = row['节拍配置名称'];
    delete row['节拍配置名称'];
    delete row['不被上面的人声滤波'];
    delete row['副角色1'];
    delete row['副角色2'];
    delete row['副乐器1'];
    delete row['副乐器2'];
    delete row['副声乐声带1'];
    delete row['副声乐声带2'];
    if (row['打节拍配置名称'] === undefined && typeof legacyBeatName === 'string') {
      row['打节拍配置名称'] = legacyBeatName;
    }
    const rowDefaults: Raw = {
      注释: '',
      角色: ['', '', '', '', ''],
      乐器: ['', '', '', '', ''],
      语种: 'chinese',
      调号自动: false,
      调号: 60,
      每分钟拍数: 88,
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
      跟随上一行一起播放: false,
      被上面的人声滤波干湿比: 0,
      编曲修饰被人声滤波干湿比: 0,
      打节拍旋律被人声滤波干湿比: 1,
      打节拍鼓被人声滤波干湿比: 1,
      技巧: [],
      标记: [],
    };
    for (const [key, fallback] of Object.entries(rowDefaults)) {
      if (row[key] === undefined) row[key] = cloneJson(fallback);
    }
    if (Array.isArray(row['角色'])) {
      const roles = row['角色'] as string[];
      while (roles.length < 5) roles.push('');
    }
    const roles = Array.isArray(row['角色']) ? (row['角色'] as string[]) : [];
    while (roles.length < 5) roles.push('');
    if (!roles[0] || !timbreNames.includes(roles[0])) roles[0] = defaultRole;
    for (let i = 1; i < 5; i += 1) {
      if (roles[i] !== '' && !timbreNames.includes(roles[i])) roles[i] = '';
    }
    row['角色'] = roles;
    if (Array.isArray(row['乐器'])) {
      const instruments = row['乐器'] as string[];
      while (instruments.length < 5) instruments.push('');
      if (!instruments[0]) instruments[0] = 'MidiInstrument✾defalult✾72';
    }
    const beatName = row['打节拍配置名称'];
    if (
      typeof beatName !== 'string' ||
      !beatName ||
      (beatNames.length > 0 && !beatNames.includes(beatName))
    ) {
      row['打节拍配置名称'] = firstBeatName;
    }
    if (!eyeNames.includes(String(row['自动谱曲']['眼睛曲线名称'] ?? ''))) {
      row['自动谱曲']['眼睛曲线名称'] = firstEyeName;
    }
    if (!Array.isArray(row['声乐声带']) || row['声乐声带'].length === 0) {
      row['声乐声带'] = [[], [], [], [], []];
    } else {
      const bands = row['声乐声带'] as unknown[];
      while (bands.length < 5) bands.push([]);
    }
    row['技巧'] = Array.isArray(row['技巧'])
      ? (row['技巧'] as unknown[]).map((technique) =>
          isRecord(technique) ? normalizeTechnique(technique) : technique,
        )
      : [];
    const rowNotes = Array.isArray(row['音符']) ? (row['音符'] as Raw[]) : [];
    for (const note of rowNotes) {
      const noteDefaults: Raw = {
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
        注释: '',
      };
      for (const [key, fallback] of Object.entries(noteDefaults)) {
        if (note[key] === undefined) note[key] = cloneJson(fallback);
      }
      note['自动谱曲'] = normalizeNoteAuto(note['自动谱曲']);
    }
  }
  return { success: warnings.length === 0, warnings };
}


// Keep the editor's eligible syllables in sync with the composition rules.
export function composeTargets(eye: EyeConfig, notes: Raw[]) {
  const times = notes.map(note => num(note['音节在眼睛曲线的的时间点'], 0));
  normalizeSpacing(times);
  return {
    pauses: eyePauseLastIndices(eye, times),
    peaks: eyeMaxIndices(eye, times),
  };
}

export function composePotential(curves: PotentialCurveConfig[], time: number) {
  return potentialValue(curves, time);
}

export function composeDraft(project: Raw) {
  const rows: Raw[] = Array.isArray(project.声乐曲) ? project.声乐曲 : [];
  const lines = rows.flatMap((row, index) => {
    if (!isRecord(row) || row.纯音乐 || row.说唱 || row.纯朗读 || !Array.isArray(row.音符)) return [];
    const notes = (row.音符 as Raw[]).flatMap((note, position) => {
      if (!isRecord(note) || note.连音 || note.音节发音?.休止符) return [];
      return [{
        position, text: String(note.音节发音?.音符显示 || note.歌词 || '·'),
        auto: { ...NOTE_AUTO_DEFAULTS, ...parseMaybeJson(note.自动谱曲) },
      }];
    });
    if (!notes.length) return [];
    const auto = { ...ROW_AUTO_DEFAULTS, ...parseMaybeJson(row.自动谱曲) };
    return [{ index, auto, notes, text: notes.map(note => note.text).join('') }];
  });
  return lines;
}

export type ComposeLine = ReturnType<typeof composeDraft>[number];

export function saveComposeDraft(project: Raw, lines: ComposeLine[]) {
  for (const line of lines) {
    const row = project.声乐曲[line.index];
    row.自动谱曲 = { ...line.auto };
    for (const note of line.notes) row.音符[note.position].自动谱曲 = { ...note.auto };
  }
}
