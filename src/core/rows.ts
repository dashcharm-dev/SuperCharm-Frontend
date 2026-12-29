type Dict = Record<string, unknown>;

const SAMPLE_RATE = 16000;
const DEFAULT_BPM = 120;
const DEFAULT_TRANSITION_BEATS = 0.09375;
const ENGLISH_SUMMARY_LIKE = /^[a-zA-Z'.,\s-]+$/;

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function truthy(value: unknown): boolean {
  return value === true;
}

function textOrEmpty(value: unknown): string {
  return value ? String(value) : '';
}

export interface RowNoteView {
  id: string;
  index: number;
  display: string;
  rest: boolean;
  midi: number;
  durationBeats: number;
  startBeats: number;
  endBeats: number;
  startSeconds: number;
  endSeconds: number;
  transitionLeftSeconds: number;
  transitionRightSeconds: number;
  summaryStart: number;
  summaryEnd: number;
}

export interface RowTechniqueView {
  rawIndex: number;
  type: string;
  start: number;
  end: number;
  peakAt: number;
  peak: number;
  sharp: number;
  increase: boolean;
  rate: number;
  phase: number;
  sineRatio: number;
  rateGradient: number;
  echoDelay: number;
  echoDuration: number;
  driveGain: number;
  driveSharp: number;
}

export interface RowMarkerView {
  rawIndex: number;
  time: number;
  pitch: number;
  icon: string;
  opacity: number;
  hue: number;
  content: string;
}

export interface RowView {
  index: number;
  pureMusic: boolean;
  role: string;
  roles: string[];
  bpm: number;
  beatSeconds: number;
  totalBeats: number;
  startSeconds: number;
  endSeconds: number;
  summary: string;
  notes: RowNoteView[];
  techniques: RowTechniqueView[];
  markers: RowMarkerView[];
  beatMethod: string;
  beatLink: string;
  followPrevious: boolean;
  instrument: string;
}

export interface RowDocument {
  rows: RowView[];
  editingIndex: number;
}

const PITCH_ROW: number[] = [];
{
  let row = 0;
  for (let pitch = 108; pitch >= 21; pitch -= 1) {
    PITCH_ROW[pitch] = row;
    row += 1;
    if (pitch % 12 === 0 || pitch % 12 === 5) row += 1;
  }
}

export const STAFF_TOP_PITCH = 76;
export const STAFF_BOTTOM_PITCH = 53;
export const STAFF_ROW_HEIGHT = 14;
export const STAFF_TOP_OFFSET = 14;
export const STAFF_HEIGHT = 393;
export const STAFF_MIN_PITCH = 21;
export const STAFF_MAX_PITCH = 108;
export const STAFF_SCROLL_ROW_DEFAULT = PITCH_ROW[STAFF_TOP_PITCH];
export const STAFF_SCROLL_MAX_ROW =
  PITCH_ROW[STAFF_MIN_PITCH] - (PITCH_ROW[STAFF_BOTTOM_PITCH] - PITCH_ROW[STAFF_TOP_PITCH]);

export function pitchRowIndex(pitch: number): number {
  const clamped = Math.max(STAFF_MIN_PITCH, Math.min(STAFF_MAX_PITCH, Math.round(pitch)));
  return PITCH_ROW[clamped] ?? 0;
}

export function pitchToViewY(pitch: number, scrollRow: number): number {
  const clamped = Math.max(STAFF_MIN_PITCH, Math.min(STAFF_MAX_PITCH, pitch));
  const low = Math.floor(clamped);
  const high = Math.min(STAFF_MAX_PITCH, low + 1);
  const frac = clamped - low;
  const rowLow = PITCH_ROW[low] ?? 0;
  const rowHigh = PITCH_ROW[high] ?? rowLow;
  const row = rowLow + (rowHigh - rowLow) * frac;
  return STAFF_TOP_OFFSET + (row - scrollRow) * STAFF_ROW_HEIGHT;
}

export function viewYToPitchExact(y: number, scrollRow: number): number {
  const targetRow = scrollRow + (y - STAFF_TOP_OFFSET) / STAFF_ROW_HEIGHT;
  if (targetRow <= PITCH_ROW[STAFF_MAX_PITCH]) return STAFF_MAX_PITCH;
  if (targetRow >= PITCH_ROW[STAFF_MIN_PITCH]) return STAFF_MIN_PITCH;
  let lowerPitch = STAFF_MIN_PITCH;
  let upperPitch = STAFF_MAX_PITCH;
  for (let pitch = STAFF_MIN_PITCH; pitch < STAFF_MAX_PITCH; pitch += 1) {
    const r0 = PITCH_ROW[pitch];
    const r1 = PITCH_ROW[pitch + 1];
    if (targetRow <= r0 && targetRow >= r1) {
      lowerPitch = pitch;
      upperPitch = pitch + 1;
      break;
    }
  }
  const row0 = PITCH_ROW[lowerPitch];
  const row1 = PITCH_ROW[upperPitch];
  const span = row1 - row0;
  const frac = span === 0 ? 0 : (targetRow - row0) / span;
  return lowerPitch + (upperPitch - lowerPitch) * frac;
}

export function viewYToPitch(y: number, scrollRow: number): number {
  const targetRow = scrollRow + (y - STAFF_TOP_OFFSET) / STAFF_ROW_HEIGHT;
  let best = STAFF_MIN_PITCH;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let pitch = STAFF_MIN_PITCH; pitch <= STAFF_MAX_PITCH; pitch += 1) {
    const distance = Math.abs(PITCH_ROW[pitch] - targetRow);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = pitch;
    }
  }
  return best;
}

export function pitchToStaffY(pitch: number): number {
  return pitchToStaffYFloat(Math.round(pitch));
}

export function pitchToStaffYFloat(pitch: number): number {
  const topRow = PITCH_ROW[STAFF_TOP_PITCH];
  const bottomRow = PITCH_ROW[STAFF_BOTTOM_PITCH];
  const clamped = Math.max(STAFF_BOTTOM_PITCH, Math.min(STAFF_TOP_PITCH, pitch));
  const low = Math.floor(clamped);
  const high = Math.min(STAFF_TOP_PITCH, low + 1);
  const frac = clamped - low;
  const rowLow = PITCH_ROW[low] ?? topRow;
  const rowHigh = PITCH_ROW[high] ?? rowLow;
  const row = rowLow + (rowHigh - rowLow) * frac;
  return STAFF_TOP_OFFSET + (Math.max(topRow, Math.min(bottomRow, row)) - topRow) * STAFF_ROW_HEIGHT;
}

export function maskPureMusicText(text: string): string {
  let masked = '';
  for (const ch of text) {
    masked += /[\p{P}\p{S}]/u.test(ch) ? ch : 'X';
  }
  return masked;
}

export function noteDisplayText(note: Dict): string {
  const syllable = isDict(note['音节发音']) ? note['音节发音'] : {};
  for (const value of [
    syllable['音符显示'],
    note['原文'],
    syllable['原文'],
    note['歌词'],
  ]) {
    const text = textOrEmpty(value).trim();
    if (text) return text;
  }
  if (truthy(note['连音'])) return '⌒';
  return '·';
}

export function buildRowViews(project: Dict): RowDocument {
  const rawRows = Array.isArray(project['声乐曲']) ? project['声乐曲'] : [];
  const rows: RowView[] = [];
  let cursorSamples = 0;
  let baseStartSamples = 0;

  for (let index = 0; index < rawRows.length; index += 1) {
    const entry = rawRows[index];
    if (!isDict(entry)) continue;
    const rawNotes = Array.isArray(entry['音符']) ? entry['音符'] : [];
    let bpm = num(entry['每分钟拍数'], DEFAULT_BPM);
    if (bpm <= 0) bpm = DEFAULT_BPM;
    const beatSeconds = 60 / bpm;
    let totalBeats = 0;
    for (const note of rawNotes) {
      if (!isDict(note)) continue;
      totalBeats += Math.max(0, num(note['时长']));
    }
    const rowSamples = Math.round(totalBeats * beatSeconds * SAMPLE_RATE);
    const follow = truthy(entry['跟随上一行一起播放']);
    let startSamples: number;
    if (follow) {
      startSamples = baseStartSamples;
    } else {
      startSamples = cursorSamples;
      baseStartSamples = startSamples;
      cursorSamples += rowSamples;
    }
    const startSeconds = startSamples / SAMPLE_RATE;
    const endSeconds = (startSamples + rowSamples) / SAMPLE_RATE;
    const pureMusic = truthy(entry['纯音乐']);
    const notes: RowNoteView[] = [];
    let summary = '';
    let beatCursor = 0;
    let previousLooksEnglish = false;
    let previousWasAsciiPunctuation = false;
    let includedSourceCount = 0;
    for (let noteIndex = 0; noteIndex < rawNotes.length; noteIndex += 1) {
      const note = rawNotes[noteIndex];
      if (!isDict(note)) continue;
      const durationBeats = Math.max(0, num(note['时长']));
      const syllable = isDict(note['音节发音']) ? note['音节发音'] : {};
      const rawDisplay = noteDisplayText(note);
      const display = pureMusic ? maskPureMusicText(rawDisplay) : rawDisplay;
      let summaryStart = summary.length;
      let summaryEnd = summary.length;
      const variantIndex = Math.round(num(syllable['分身'], 0));
      if (variantIndex === 0) {
        const rawSource = textOrEmpty(syllable['原文']) || rawDisplay;
        const sourceText = pureMusic ? maskPureMusicText(rawSource) : rawSource;
        const isPunctuation = /^[\p{P}]+$/u.test(rawSource);
        const isAsciiPunctuation = /^[.,!?;:]+$/.test(rawSource);
        const looksEnglish = !isPunctuation && ENGLISH_SUMMARY_LIKE.test(rawSource);
        if (sourceText) {
          if (
            includedSourceCount > 0 &&
            !isPunctuation &&
            (looksEnglish || previousLooksEnglish || previousWasAsciiPunctuation)
          ) {
            summary += ' ';
          }
          summaryStart = summary.length;
          summary += sourceText;
          summaryEnd = summary.length;
          previousLooksEnglish = looksEnglish;
          previousWasAsciiPunctuation = isAsciiPunctuation;
          includedSourceCount += 1;
        }
      }
      const relStartSeconds = beatCursor * beatSeconds;
      const relEndSeconds = (beatCursor + durationBeats) * beatSeconds;
      notes.push({
        id: `r${index}_n${noteIndex}`,
        index: noteIndex,
        display,
        rest: truthy(syllable['休止符']) || truthy(note['休止符']),
        midi: num(note['音高'], 60),
        durationBeats,
        startBeats: beatCursor,
        endBeats: beatCursor + durationBeats,
        startSeconds: startSeconds + relStartSeconds,
        endSeconds: startSeconds + relEndSeconds,
        transitionLeftSeconds: Math.max(0, num(note['左侧过度时长'], DEFAULT_TRANSITION_BEATS)),
        transitionRightSeconds: Math.max(0, num(note['右侧过度时长'], DEFAULT_TRANSITION_BEATS)),
        summaryStart,
        summaryEnd,
      });
      beatCursor += durationBeats;
    }
    summary = summary.replace(/\s+$/, '');
    for (const note of notes) {
      note.summaryStart = Math.min(note.summaryStart, summary.length);
      note.summaryEnd = Math.min(note.summaryEnd, summary.length);
    }
    const techniques: RowTechniqueView[] = [];
    const rawTechniques = entry['技巧'];
    if (Array.isArray(rawTechniques)) {
      for (let rawIndex = 0; rawIndex < rawTechniques.length; rawIndex += 1) {
        const technique = rawTechniques[rawIndex];
        if (!isDict(technique)) continue;
        const type = textOrEmpty(technique['类型']);
        if (!type) continue;
        let peakAt = technique['峰的时间'];
        if (peakAt === null || peakAt === undefined) peakAt = technique['开始'];
        let increase = technique['频率增加'];
        if (increase === null || increase === undefined) increase = technique['强度增加'];
        if (increase === null || increase === undefined) increase = true;
        techniques.push({
          rawIndex,
          type,
          start: num(technique['开始']),
          end: num(technique['结束']),
          peakAt: num(peakAt),
          peak: num(technique['峰值'], 1),
          sharp: num(technique['峰尖锐'], 1),
          increase: truthy(increase),
          rate: num(technique['颤音速度'], 1),
          phase: num(technique['颤音相位']),
          sineRatio: Math.max(0, Math.min(1, num(technique['颤音正弦比例'], 1))),
          rateGradient: num(technique['颤音速度渐变']),
          echoDelay: num(technique['回音延迟'], 0.6),
          echoDuration: num(technique['回音持续'], 3),
          driveGain: num(technique['过载前放大'], 1),
          driveSharp: num(technique['过载斩波尖锐度'], 0.75),
        });
      }
    }
    const markers: RowMarkerView[] = [];
    const rawMarkers = entry['标记'];
    if (Array.isArray(rawMarkers)) {
      for (let rawIndex = 0; rawIndex < rawMarkers.length; rawIndex += 1) {
        const marker = rawMarkers[rawIndex];
        if (!isDict(marker)) continue;
        markers.push({
          rawIndex,
          time: num(marker['时间']),
          pitch: num(marker['音高'], 60),
          icon: textOrEmpty(marker['图标']) || '铅笔',
          opacity: num(marker['不透明'], 1),
          hue: num(marker['色相']),
          content: textOrEmpty(marker['内容']),
        });
      }
    }
    const roleNames = entry['角色'];
    const roles = Array.isArray(roleNames)
      ? roleNames.slice(0, 5).map((name) => textOrEmpty(name))
      : [];
    while (roles.length < 5) roles.push('');
    const role = textOrEmpty(roles[0]).trim();
    const rawInstruments = entry['乐器'];
    let instrument = '';
    if (Array.isArray(rawInstruments) && rawInstruments.length > 0) {
      const raw = textOrEmpty(rawInstruments[0]);
      const parts = raw.split('✾');
      instrument = parts.length >= 3 ? `MIDI ${parts[parts.length - 1]}` : raw;
    }
    rows.push({
      index,
      pureMusic,
      role,
      roles,
      bpm,
      beatSeconds,
      totalBeats,
      startSeconds,
      endSeconds,
      summary,
      notes,
      techniques,
      markers,
      beatMethod: textOrEmpty(entry['打节拍配置名称']),
      beatLink: textOrEmpty(entry['打节拍衔接']),
      followPrevious: follow,
      instrument,
    });
  }

  let editingIndex = -1;
  const editing = project['正在编辑的行的索引'];
  if (typeof editing === 'number' && Number.isFinite(editing)) {
    const found = rows.findIndex((row) => row.index === Math.trunc(editing));
    if (found >= 0) editingIndex = found;
  }
  return { rows, editingIndex };
}

export function charWeight(ch: string): number {
  return /[\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF]/.test(ch) ? 1 : 0.55;
}

const lyricWidths = new WeakMap<RowView, { text: string; prefix: number[] }>();

function lyricPrefix(row: RowView) {
  const text = row.summary;
  const cached = lyricWidths.get(row);
  if (cached?.text === text) return cached.prefix;
  const prefix = [0];
  let total = 0;
  for (const ch of text) {
    // Note offsets use UTF-16 indices, including both units of a surrogate pair.
    if (ch.length === 2) prefix.push(total);
    total += charWeight(ch);
    prefix.push(total);
  }
  lyricWidths.set(row, { text, prefix });
  return prefix;
}

export function karaokeProgress(row: RowView, timeSeconds: number): number {
  if (!row.summary) return 0;
  const prefix = lyricPrefix(row);
  const total = prefix[prefix.length - 1];
  if (total <= 0) return 0;
  const time = Math.max(row.startSeconds, Math.min(row.endSeconds, timeSeconds));
  if (time >= row.endSeconds) return 1;
  let completed = 0;
  for (const note of row.notes) {
    if (!note.display) continue;
    if (time < note.startSeconds) break;
    if (time <= note.endSeconds) {
      const start = prefix[note.summaryStart] ?? total;
      const end = prefix[note.summaryEnd] ?? total;
      const duration = Math.max(1e-6, note.endSeconds - note.startSeconds);
      const frac = Math.max(0, Math.min(1, (time - note.startSeconds) / duration));
      return Math.max(0, Math.min(1, (start + (end - start) * frac) / total));
    }
    completed = prefix[note.summaryEnd] ?? completed;
  }
  return completed / total;
}
