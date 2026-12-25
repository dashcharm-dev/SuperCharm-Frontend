// Auto-compose works on the raw .dsc JSON tree, which contains many open-ended fields.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

interface EyeSegmentConfig {
  start: number;
  peakAt: number;
  end: number;
  peak: number;
  leftSharp: number;
  rightSharp: number;
  startBase: number;
  endBase: number;
}

interface EyeAuxConfig {
  peakAt: number;
  width: number;
  height: number;
}

interface EyeConfig {
  name: string;
  comment: string;
  segments: EyeSegmentConfig[];
  aux: EyeAuxConfig[];
}

interface PotentialCurveConfig {
  start: number;
  peakAt: number;
  end: number;
  peak: number;
  leftSharp: number;
  rightSharp: number;
  increase: boolean;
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

const ROW_AUTO_DEFAULTS = {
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

const NOTE_AUTO_DEFAULTS = {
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
      for (const item of rawAux) {
        if (!isRecord(item)) continue;
        aux.push({
          peakAt: num(item['峰的时间'], 0.5),
          width: num(item['宽度'], 0.1),
          height: num(item['高度'], 0),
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
  const dome = Math.pow(Math.max(0, Math.cos(t)), sharp) * s.peak;
  return dome + lerp(s.startBase, s.endBase, s.start, s.end, x);
}

function valueEye(eye: EyeConfig, x: number): number {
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
    const t = Math.pow((x - aux.peakAt) / Math.max(aux.width, 1e-9), 2);
    value += aux.height * Math.exp(-t) * 0.5;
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
        (p.end - p.peakAt);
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
  const indices = last.filter((index): index is number => index !== null);
  indices.pop();
  return indices;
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
  if (integer < timeline.length) {
    return timeline[integer].start + timeline[integer].duration * frac;
  }
  const last = timeline[timeline.length - 1];
  return last.end + last.duration * frac;
}

export function autoComposeProject(project: Raw, now = Date.now()): AutoComposeResult {
  const warnings: string[] = [];
  const rows = Array.isArray(project['声乐曲']) ? (project['声乐曲'] as Raw[]) : [];
  const eyes = parseEyes(project);
  const potentials = parsePotentials(project);
  let editingIndex = num(project['正在编辑的行的索引'], 0);
  if (!Number.isInteger(editingIndex)) editingIndex = 0;

  const findEye = (name: string): EyeConfig => eyes.find((eye) => eye.name === name) ?? eyes[0];

  const timbreNames: string[] = [];
  const rawTimbre = parseMaybeJson(project['音色']);
  for (const value of Object.values(rawTimbre)) {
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

  let nonPureCursor = 0;
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const rowAuto = normalizeRowAuto(row['自动谱曲']);
    row['自动谱曲'] = rowAuto;
    const rowNotes = Array.isArray(row['音符']) ? (row['音符'] as Raw[]) : [];
    const isPure = row['纯音乐'] === true;
    const isRap = row['说唱'] === true;
    const isRead = row['纯朗读'] === true;
    const currentNonPureIndex = isPure ? -1 : nonPureCursor++;
    if (isPure || isRap || isRead || rowNotes.length === 0) continue;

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

    // Sentence-ending rule always extends the last note to at least one beat before
    // checking whether a configured slide exists.
    const lastNote = internalNotes[internalNotes.length - 1];
    if (lastNote.duration < 1) {
      lastNote.duration = 1;
    }

    // Eye-gap pauses.
    const pauseIndices = eyePauseLastIndices(eye, noteTimesRaw);
    for (const pauseIndex of pauseIndices) {
      const note = internalNotes[pauseIndex];
      if (!note || note.auto['眼睛之间停顿'] !== true) continue;
      note.duration = 0.5;
      note.rightDictionAuto = false;
      note.rightDictionEarlyEnd = 0.225;
    }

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

    // Amplitude envelope from eyes, matching the old post-processing pass.
    const timeline = buildTimeline(internalNotes);
    const noteTimesForEnvelope = internalNotes.map((note) =>
      num(note.auto['音节在眼睛曲线的的时间点'], 0),
    );
    const envelopeRanges = eyeRange(eye, noteTimesForEnvelope);
    const envelopePeaks = eyeMaxIndices(eye, noteTimesForEnvelope);
    const techniques: Raw[] = [];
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

  // Normalize remaining row auto objects and keep row order stable.
  for (const row of rows) {
    row['自动谱曲'] = normalizeRowAuto(row['自动谱曲']);
  }
  project['正在编辑的行的索引'] = editingIndex;

  return { success: warnings.length === 0, warnings };
}
