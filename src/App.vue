<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { locale, localeOptions, setLocale, t } from './i18n';
import type { Locale, MessageKey } from './i18n';
import { requestHealth, requestMidiSynthesis, requestSynthesis } from './bridge/api';
import { loadPhonemizerData } from './core/assets';
import { interpretProject, parseDscText } from './core/dsc';
import { autoComposeProject } from './core/autocompose';
import { applyLyricToRow, createBlankProject, createBlankRow } from './core/lyrics';
import {
  STAFF_HEIGHT,
  STAFF_MAX_PITCH,
  STAFF_MIN_PITCH,
  STAFF_ROW_HEIGHT,
  STAFF_SCROLL_MAX_ROW,
  STAFF_SCROLL_ROW_DEFAULT,
  buildRowViews,
  karaokeProgress,
  pitchRowIndex,
  pitchToViewY,
  viewYToPitch,
} from './core/rows';
import type { RowTechniqueView, RowView } from './core/rows';
import { mixInstrumentRow } from './core/midi';
import { decodeWavPcm16, encodeWavPcm16 } from './core/wav';
import { applyAmplitudeEnvelope, applyEcho, softLimitSample } from './core/exportChain';
import type { InstrumentRowPlan, PhonemizerData, SynthesisPlan } from './core/types';

interface PanelState {
  title: string;
  body: string;
}

interface RulerTick {
  key: string;
  x: number;
  y1: number;
  y2: number;
  major: boolean;
  label?: number;
}

interface StaffLine {
  pitch: number;
  y: number;
  stroke: string;
}

interface TechniqueCurve {
  key: string;
  d: string;
  fill: string;
  stroke: string;
}

interface TechniqueHandle {
  key: string;
  cx: number;
  cy: number;
  eventIndex: number;
  kind: 'start' | 'end' | 'peak' | 'neg';
}

interface TechniqueControl {
  key: string;
  x: number;
  y: number;
  color: string;
  cols: number;
  rows: number;
  eventIndex: number;
  controlIndex: number;
  cursor: string;
}

interface StaffNote {
  key: string;
  x: number;
  y: number;
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  endX: number;
  restAfter: boolean;
  display: string;
}

interface PianoKey {
  pitch: number;
  name: string;
  solfege: number;
  dots: number;
  dotsBelow: boolean;
  hasBlackBelow: boolean;
  row: number;
}

const BACKGROUND_OPTIONS: { value: string; labelKey: MessageKey }[] = [
  { value: 'stretch@_13_1.jpg', labelKey: 'background.abstract1' },
  { value: 'stretch@_13_2.jpg', labelKey: 'background.abstract2' },
  { value: 'stretch@_13_3.jpg', labelKey: 'background.abstract3' },
  { value: 'stretch@_13_4.jpg', labelKey: 'background.abstract4' },
  { value: 'stretch@_13_5.jpg', labelKey: 'background.abstract5' },
  { value: 'contain@_14.png', labelKey: 'background.beauty1' },
  { value: 'contain@_15.png', labelKey: 'background.beauty2' },
  { value: 'contain@_16.jpg', labelKey: 'background.beauty3' },
  { value: 'contain@_17.png', labelKey: 'background.beauty4' },
];

const MODE_OPTIONS: { value: string; labelKey: MessageKey }[] = [
  { value: 'vocal', labelKey: 'mode.vocal' },
  { value: 'vocal_with_import', labelKey: 'mode.vocalWithImport' },
  { value: 'import_global_audio', labelKey: 'mode.importGlobalAudio' },
  { value: 'instrument', labelKey: 'mode.instrument' },
  { value: 'beat', labelKey: 'mode.beat' },
  { value: 'modification', labelKey: 'mode.modification' },
  { value: 'vocal_and_beat', labelKey: 'mode.vocalAndBeat' },
  { value: 'vocal_and_modification', labelKey: 'mode.vocalAndModification' },
  { value: 'vocal_and_instrument', labelKey: 'mode.vocalAndInstrument' },
  { value: 'instrument_with_import', labelKey: 'mode.instrumentWithImport' },
  { value: 'vocal_instrument_import', labelKey: 'mode.vocalInstrumentImport' },
];

const TECHNIQUE_ITEMS: { key: string; icon: string; labelKey: MessageKey }[] = [
  { key: 'frequency', icon: '/_806.png', labelKey: 'technique.frequency' },
  { key: 'amplitude', icon: '/_508.png', labelKey: 'technique.amplitude' },
  { key: 'articulation_amp', icon: '/_428.png', labelKey: 'technique.articulationAmp' },
  { key: 'articulation_freq', icon: '/_429.png', labelKey: 'technique.articulationFreq' },
  { key: 'trill', icon: '/_808.png', labelKey: 'technique.trill' },
  { key: 'echo', icon: '/_478.png', labelKey: 'technique.echo' },
  { key: 'overdrive', icon: '/_734.png', labelKey: 'technique.overdrive' },
];

const PX_PER_BEAT = 184;
const SUB_TICK = 23;
const WHITE_SEMITONES = new Set([0, 2, 4, 5, 7, 9, 11]);
const SOLFEGE: Record<number, number> = { 0: 1, 2: 2, 4: 3, 5: 4, 7: 5, 9: 6, 11: 7 };
const KEY_LETTER: Record<number, string> = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
const ROW_COLORS = [
  'rgb(190, 60, 60)',
  'rgb(45, 105, 195)',
  'rgb(40, 145, 80)',
  'rgb(155, 80, 185)',
  'rgb(190, 115, 25)',
];

function buildPianoKeys(): PianoKey[] {
  const whitePitches: number[] = [];
  for (let pitch = STAFF_MAX_PITCH; pitch >= STAFF_MIN_PITCH; pitch -= 1) {
    if (WHITE_SEMITONES.has(((pitch % 12) + 12) % 12)) whitePitches.push(pitch);
  }
  return whitePitches.map((pitch, i) => {
    const pc = ((pitch % 12) + 12) % 12;
    const octave = Math.floor(pitch / 12) - 1;
    const next = whitePitches[i + 1];
    return {
      pitch,
      name: `${KEY_LETTER[pc]}${octave !== 4 ? octave : ''}`,
      solfege: SOLFEGE[pc] ?? 1,
      dots: octave > 4 ? octave - 4 : octave < 4 ? 4 - octave : 0,
      dotsBelow: octave < 4,
      hasBlackBelow: next !== undefined && pitch - next === 2,
      row: pitchRowIndex(pitch),
    };
  });
}

const PIANO_KEYS = buildPianoKeys();

const panel = ref<PanelState | null>(null);
const welcomeDismissed = ref(false);
const welcomeError = ref(false);
const welcomeProgress = ref(0);
const welcomeErrorMessage = ref('');
const background = ref<string>(BACKGROUND_OPTIONS[0].value);
const songTitle = ref('');
const fileInfoOpen = ref(false);
const fileAuthor = ref('');
const fileOrganization = ref('');
const fileDescription = ref('');
let projectDocument: Record<string, unknown> | null = null;
let phonemizerData: PhonemizerData | null = null;
let mixedSamplesCache: Int16Array | null = null;
const instrumentSoloSamples = new Map<number, Float64Array>();
const waveformVersion = ref(0);
const staffSvgRef = ref<SVGSVGElement | null>(null);
const lyric = ref('');
const language = ref('chinese');
const editingLyric = ref(false);
const showDownloadMenu = ref(false);
const mode = ref('vocal');
const backendStatus = ref<'checking' | 'online' | 'offline'>('checking');
const backendDetail = ref('');
const openFileName = ref('');
const lyricInput = ref<HTMLInputElement | null>(null);
const lyricsBlockRef = ref<HTMLElement | null>(null);

const plan = ref<SynthesisPlan | null>(null);
const rows = ref<RowView[]>([]);
const activeRowIndex = ref(0);
const autoExpand = ref(true);
const techniqueHeight = ref(100);
const techniqueView = ref('techniques');
const pitchScrollRow = ref(STAFF_SCROLL_ROW_DEFAULT);
const converting = ref(false);
const convertedRows = ref<Record<number, boolean>>({});
const rowConverting = ref<number | null>(null);
const copiedRow = ref<RowView | null>(null);
const isPlaying = ref(false);
const soloRowIndex = ref<number | null>(null);
const currentTime = ref(0);
const busy = ref(false);
const statusText = ref('');
const exportUrl = ref<string | null>(null);
const exportBlob = ref<Blob | null>(null);
const exportName = ref('supercharm.wav');
const synthInfo = ref('');

let monitorHandle: number | null = null;
let synthRun = 0;
let audioContext: AudioContext | null = null;
let decodedBuffer: AudioBuffer | null = null;
let sourceNode: AudioBufferSourceNode | null = null;
let playbackContextStart = 0;

const overlayColor = computed(() =>
  background.value.startsWith('stretch@') ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.8)',
);

const activeRow = computed<RowView | null>(() => {
  if (activeRowIndex.value < 0) return null;
  return rows.value[activeRowIndex.value] ?? null;
});

const activeRowLyric = computed({
  get: () => (rows.value.length > 0 ? activeRow.value?.summary ?? '' : lyric.value),
  set: (value: string) => {
    if (rows.value.length > 0 && activeRow.value) {
      activeRow.value.summary = value;
    } else {
      lyric.value = value;
    }
  },
});

const showLyricsBlock = computed(() => rows.value.length === 0 || activeRowIndex.value !== -1);

const showScore = computed(() => {
  if (rows.value.length > 0) {
    if (!activeRow.value) return false;
    return activeRow.value.notes.length > 0 || activeRow.value.summary.trim().length > 0;
  }
  return lyric.value.trim().length > 0;
});

const rowsBefore = computed(() =>
  activeRowIndex.value === -1 ? rows.value : rows.value.slice(0, activeRowIndex.value),
);

const rowsAfter = computed(() =>
  activeRowIndex.value === -1 ? [] : rows.value.slice(activeRowIndex.value + 1),
);

const staffWidth = computed(() => {
  const row = activeRow.value;
  if (!row) return 1000;
  return Math.max(400, Math.round((row.totalBeats + 2) * PX_PER_BEAT));
});

const progressBarStyle = computed(() => {
  const margin = 3;
  const barWidth = 400;
  const length = Math.trunc(((barWidth - margin) * welcomeProgress.value) / 100);
  if (length < 20) {
    const half = length / 2;
    return {
      left: { width: `${half}px` },
      mid: { left: `${margin + half}px`, width: '1px' },
      right: { left: `${margin + half + 1}px`, width: `${half}px` },
    };
  }
  return {
    left: { width: '10px' },
    mid: { left: `${margin + 10}px`, width: `${length - 20}px` },
    right: { left: `${margin + length - 10}px`, width: '10px' },
  };
});

const rulerTicks = computed<RulerTick[]>(() => {
  const width = staffWidth.value;
  const ticks: RulerTick[] = [];
  const beats = Math.floor(width / PX_PER_BEAT);
  for (let beat = 0; beat <= beats; beat += 1) {
    const x = beat * PX_PER_BEAT;
    if (x <= width) ticks.push({ key: `b${beat}`, x, y1: 0, y2: 40, major: true, label: beat + 1 });
    for (let sub = 1; sub < 8; sub += 1) {
      const sx = x + sub * SUB_TICK;
      if (sx > width) break;
      const y1 = sub === 4 ? 10 : sub === 2 || sub === 6 ? 20 : 30;
      ticks.push({ key: `b${beat}s${sub}`, x: sx, y1, y2: 40, major: false });
    }
  }
  return ticks;
});

const staffLines = computed<StaffLine[]>(() => {
  const lines: StaffLine[] = [];
  const scrollRow = pitchScrollRow.value;
  for (let pitch = STAFF_MIN_PITCH; pitch <= STAFF_MAX_PITCH; pitch += 1) {
    const y = pitchToViewY(pitch, scrollRow);
    if (y <= 0 || y > STAFF_HEIGHT) continue;
    const white = WHITE_SEMITONES.has(((pitch % 12) + 12) % 12);
    lines.push({
      pitch,
      y,
      stroke: white ? 'rgba(0,0,200,0.2)' : 'rgba(0,0,200,0.1)',
    });
  }
  return lines;
});

function displayTextWidth(text: string): number {
  let width = 0;
  for (const ch of text) {
    width += (ch.codePointAt(0) ?? 0) > 255 ? 16 : 11;
  }
  return Math.max(11, width);
}

const staffNotes = computed<StaffNote[]>(() => {
  const row = activeRow.value;
  if (!row) return [];
  const scrollRow = pitchScrollRow.value;
  return row.notes.map((note, i) => {
    const x = (note.startBeats + note.durationBeats / 2) * PX_PER_BEAT;
    const y = pitchToViewY(note.midi, scrollRow) + 2;
    const boxW = displayTextWidth(note.display) + 2;
    const boxH = 24;
    return {
      key: note.id,
      x,
      y,
      boxX: x - boxW / 2,
      boxY: y - 14.66,
      boxW,
      boxH,
      endX: note.endBeats * PX_PER_BEAT,
      restAfter: row.notes[i + 1]?.rest ?? false,
      display: note.display,
    };
  });
});

const pitchPath = computed(() => {
  const row = activeRow.value;
  if (!row || row.notes.length === 0) return '';
  const notes = row.notes;
  const baseMidiAt = (beat: number): number => {
    let idx = 0;
    for (let i = 0; i < notes.length; i += 1) {
      if (beat >= notes[i].startBeats) idx = i;
    }
    const cur = notes[idx];
    const next = notes[idx + 1];
    if (next) {
      const boundary = cur.endBeats;
      const transBeats =
        ((cur.transitionRightSeconds + next.transitionLeftSeconds) * 0.5) / row.beatSeconds;
      const half = Math.max(0.035, Math.min(0.45, transBeats));
      if (beat > boundary - half) {
        const raw = Math.min(1, Math.max(0, (beat - (boundary - half)) / (2 * half)));
        const smooth = raw * raw * (3 - 2 * raw);
        return cur.midi + (next.midi - cur.midi) * smooth;
      }
    }
    return cur.midi;
  };
  const midiAt = (beat: number): number => {
    let midi = baseMidiAt(beat);
    for (const technique of row.techniques) {
      if (beat < technique.start || beat >= technique.end) continue;
      if (technique.type === 'frequency') {
        const semis = technique.peak * 4 * (technique.increase ? 1 : -1);
        const peakRaw = technique.peakAt !== 0 ? technique.peakAt : technique.start;
        const peak = Math.max(
          technique.start + 1e-6,
          Math.min(technique.end - 1e-6, peakRaw),
        );
        const x =
          beat < peak
            ? (beat - technique.start) / (peak - technique.start)
            : (technique.end - beat) / (technique.end - peak);
        const clamped = Math.max(0, Math.min(1, x));
        const sharp = technique.sharp;
        const useCos = !(sharp > 0) || Math.abs(sharp - 1) < 1e-9;
        const shape = useCos
          ? (1 - Math.cos(Math.PI * clamped)) / 2
          : Math.pow(clamped, sharp > 0 ? sharp : 1);
        midi += semis * shape;
      } else if (technique.type === 'trill' && technique.sineRatio < 1) {
        const peakRaw = technique.peakAt !== 0 ? technique.peakAt : technique.start;
        let dome = 1;
        if (technique.end > peakRaw) {
          let x: number;
          if (beat <= technique.start) x = 0;
          else if (beat <= peakRaw) {
            x =
              (beat - technique.start) /
              (peakRaw - technique.start !== 0 ? peakRaw - technique.start : 1e-9);
          } else {
            x =
              (technique.end - beat) /
              (technique.end - peakRaw !== 0 ? technique.end - peakRaw : 1e-9);
          }
          x = Math.max(0, Math.min(1, x));
          dome = Math.pow(Math.sin((Math.PI * x) / 2), 5 * technique.sharp);
        }
        const localSeconds = (beat - technique.start) * row.beatSeconds;
        const phase = technique.rate * localSeconds * 8.8 + technique.phase;
        const sine = Math.sin(2 * Math.PI * phase);
        const hash = Math.sin((beat - technique.start) * 12345.6789 + technique.phase * 97.1) * 43758.5453;
        const unit = (hash - Math.floor(hash)) * 2 - 1;
        const wobble = technique.sineRatio * sine + (1 - technique.sineRatio) * unit;
        const amp = 0.22 * Math.pow(Math.max(0, technique.peak), 1.75) * dome;
        const factor = 1 + amp * wobble;
        if (factor > 0) midi += 12 * Math.log2(factor);
      }
    }
    return midi;
  };
  const parts: string[] = [];
  const width = staffWidth.value;
  const scrollRow = pitchScrollRow.value;
  for (let x = 0; x <= width; x += 1) {
    const y = pitchToViewY(midiAt(x / PX_PER_BEAT), scrollRow);
    parts.push(`${x === 0 ? 'M' : 'L'}${x},${y.toFixed(2)}`);
  }
  return parts.join(' ');
});

function polylinePath(points: [number, number][]): string {
  return points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
}

const techniqueGuidePaths = computed<string[]>(() => {
  const row = activeRow.value;
  if (!row) return [];
  const paths: string[] = [];
  const height = techniqueHeight.value;
  const top = 5;
  const bottom = Math.max(top + 1, height - 5);
  const amp = bottom - top;
  for (const note of row.notes) {
    const sx = note.startBeats * PX_PER_BEAT;
    const ex = note.endBeats * PX_PER_BEAT;
    const span = ex - sx;
    if (span <= 2) continue;
    const q = Math.min(span * 0.25, 22);
    const rise: [number, number][] = [];
    const fall: [number, number][] = [];
    for (let i = 0; i <= 8; i += 1) {
      const t = i / 8;
      rise.push([sx + q * t, bottom - amp * Math.sin((Math.PI / 2) * t)]);
      fall.push([ex - q + q * t, top + amp * Math.sin((Math.PI / 2) * t)]);
    }
    paths.push(polylinePath(rise), polylinePath(fall));
  }
  return paths;
});

const TECHNIQUE_RGB: Record<string, string> = {
  amplitude: '0 128 0',
  frequency: '0 0 255',
  trill: '50 50 255',
  bubble: '100 0 100',
  echo: '200 150 0',
  overdrive: '0 100 0',
};
const TIMBRE_SWITCH_RGB = ['170 0 170', '255 0 0', '200 100 0', '90 170 0'];

function rgbAlpha(rgb: string, alpha: number): string {
  return `rgba(${rgb.replace(/ /g, ',')}, ${alpha})`;
}

function techniqueDome(event: RowTechniqueView, beat: number): number {
  if (beat <= event.start || beat >= event.end) return 0;
  let angle: number;
  if (beat <= event.peakAt) {
    const span = event.peakAt - event.start;
    angle = Math.abs(span) < 1e-12 ? 0 : (-Math.PI * (event.peakAt - beat)) / span;
  } else {
    const span = event.end - event.peakAt;
    angle = Math.abs(span) < 1e-12 ? 0 : (Math.PI * (beat - event.peakAt)) / span;
  }
  const value = Math.pow(Math.max(0, (1 + Math.cos(angle)) * 0.5), event.sharp);
  return value * event.peak;
}

function techniqueY(value: number, height: number): number {
  return height / 2 - ((height - 10) * value) / 2;
}

function techniqueColor(event: RowTechniqueView): string {
  if (event.type.startsWith('timbre_switch_')) {
    const index = Number(event.type.slice('timbre_switch_'.length));
    return TIMBRE_SWITCH_RGB[index - 1] ?? '120 120 120';
  }
  return TECHNIQUE_RGB[event.type] ?? '100 100 100';
}

const techniqueEventPaths = computed<TechniqueCurve[]>(() => {
  const row = activeRow.value;
  if (!row || techniqueView.value === 'waveform') return [];
  const height = techniqueHeight.value;
  const focusedAll = techniqueView.value === 'techniques';
  const out: TechniqueCurve[] = [];
  for (const [index, event] of row.techniques.entries()) {
    if (!(event.end > event.start)) continue;
    const focused = focusedAll || techniqueView.value === event.type;
    const rgb = techniqueColor(event);
    const xStart = Math.floor(event.start * PX_PER_BEAT);
    const xEnd = Math.ceil(event.end * PX_PER_BEAT) + 1;
    const samplePath = (valueAt: (beat: number) => number): string => {
      const points: string[] = [];
      for (let x = xStart; x <= xEnd; x += 1) {
        const beat = x / PX_PER_BEAT;
        points.push(`${x},${techniqueY(valueAt(beat), height).toFixed(2)}`);
      }
      return points.length > 0 ? `M${points.join('L')}` : '';
    };
    if (event.type === 'amplitude' || event.type === 'frequency') {
      const sign = event.increase ? 1 : -1;
      const d = samplePath((beat) => sign * techniqueDome(event, beat));
      if (!d) continue;
      out.push({
        key: `ev-${index}`,
        d,
        fill: rgbAlpha(rgb, focused ? 0.05 : 0.01),
        stroke: rgbAlpha(rgb, focused ? 1 : 0.07),
      });
    } else if (event.type.startsWith('timbre_switch_')) {
      const d = samplePath((beat) => techniqueDome(event, beat));
      if (!d) continue;
      out.push({
        key: `ev-${index}`,
        d,
        fill: rgbAlpha(rgb, focused ? 0.05 : 0.01),
        stroke: rgbAlpha(rgb, focused ? 1 : 0.07),
      });
    } else if (event.type === 'trill') {
      const envUp = samplePath((beat) => techniqueDome(event, beat));
      const envDown = samplePath((beat) => -techniqueDome(event, beat));
      const main = samplePath((beat) => {
        const dome = techniqueDome(event, beat);
        const localSeconds = (beat - event.start) * row.beatSeconds;
        const phase = event.rate * localSeconds * 8.8 + event.phase;
        const sine = Math.sin(2 * Math.PI * phase);
        let wobble = sine;
        if (event.sineRatio < 1) {
          const hash = Math.sin((beat - event.start) * 12345.6789 + event.phase * 97.1) * 43758.5453;
          const unit = (hash - Math.floor(hash)) * 2 - 1;
          wobble = event.sineRatio * sine + (1 - event.sineRatio) * unit;
        }
        return dome * wobble;
      });
      if (envUp) {
        out.push({
          key: `ev-${index}-up`,
          d: envUp,
          fill: 'none',
          stroke: rgbAlpha(rgb, focused ? 0.5 : 0.0625),
        });
      }
      if (envDown) {
        out.push({
          key: `ev-${index}-down`,
          d: envDown,
          fill: 'none',
          stroke: rgbAlpha(rgb, focused ? 0.5 : 0.0625),
        });
      }
      if (main) {
        out.push({
          key: `ev-${index}`,
          d: main,
          fill: 'none',
          stroke: rgbAlpha(rgb, focused ? 1 : 0.125),
        });
      }
    } else if (event.type === 'echo') {
      const d = samplePath((beat) => techniqueDome(event, beat));
      if (!d) continue;
      out.push({
        key: `ev-${index}`,
        d,
        fill: rgbAlpha('200 150 0', focused ? 0.05 : 0.025),
        stroke: rgbAlpha('200 150 0', focused ? 1 : 0.5),
      });
    } else if (event.type === 'overdrive') {
      const up = samplePath((beat) => 1 - techniqueDome(event, beat));
      const down = samplePath((beat) => -(1 - techniqueDome(event, beat)));
      const stroke = rgbAlpha(rgb, focused ? 0.5 : 0.0625);
      if (up) out.push({ key: `ev-${index}-up`, d: up, fill: 'none', stroke });
      if (down) out.push({ key: `ev-${index}-down`, d: down, fill: 'none', stroke });
    } else if (event.type === 'bubble') {
      const d = samplePath((beat) => techniqueDome(event, beat));
      if (!d) continue;
      out.push({
        key: `ev-${index}`,
        d,
        fill: rgbAlpha(rgb, focused ? 0.05 : 0.01),
        stroke: rgbAlpha(rgb, focused ? 1 : 0.07),
      });
    }
  }
  return out;
});

const techniqueHandles = computed<TechniqueHandle[]>(() => {
  const row = activeRow.value;
  if (!row || techniqueView.value === 'waveform') return [];
  const height = techniqueHeight.value;
  const focusedAll = techniqueView.value === 'techniques';
  const out: TechniqueHandle[] = [];
  for (const [index, event] of row.techniques.entries()) {
    if (!(event.end > event.start)) continue;
    const focused = focusedAll || techniqueView.value === event.type;
    if (!focused) continue;
    const x0 = event.start * PX_PER_BEAT;
    const x1 = event.end * PX_PER_BEAT;
    const xp = event.peakAt * PX_PER_BEAT;
    const y0 = techniqueY(0, height);
    out.push(
      { key: `h-${index}-start`, cx: x0, cy: y0, eventIndex: index, kind: 'start' },
      { key: `h-${index}-end`, cx: x1, cy: y0, eventIndex: index, kind: 'end' },
    );
    if (event.type === 'trill' || event.type === 'bubble') {
      out.push(
        {
          key: `h-${index}-peak`,
          cx: xp,
          cy: techniqueY(event.peak, height),
          eventIndex: index,
          kind: 'peak',
        },
        {
          key: `h-${index}-neg`,
          cx: xp,
          cy: techniqueY(-event.peak, height),
          eventIndex: index,
          kind: 'neg',
        },
      );
    } else if (event.type === 'overdrive') {
      const value = 1 - event.peak;
      out.push(
        {
          key: `h-${index}-peak`,
          cx: xp,
          cy: techniqueY(value, height),
          eventIndex: index,
          kind: 'peak',
        },
        {
          key: `h-${index}-neg`,
          cx: xp,
          cy: techniqueY(-value, height),
          eventIndex: index,
          kind: 'neg',
        },
      );
    } else {
      const negative = (event.type === 'amplitude' || event.type === 'frequency') && !event.increase;
      out.push({
        key: `h-${index}-peak`,
        cx: xp,
        cy: techniqueY((negative ? -1 : 1) * event.peak, height),
        eventIndex: index,
        kind: negative ? 'neg' : 'peak',
      });
    }
  }
  return out;
});

const TECHNIQUE_CONTROL_COLORS = [
  '0 100 0',
  '0 0 255',
  '200 100 0',
  '200 0 200',
  '0 100 100',
  '50 100 0',
];

const techniqueControls = computed<TechniqueControl[]>(() => {
  const row = activeRow.value;
  if (!row || techniqueView.value === 'waveform') return [];
  const height = techniqueHeight.value;
  const focusedAll = techniqueView.value === 'techniques';
  const out: TechniqueControl[] = [];
  for (const [index, event] of row.techniques.entries()) {
    if (!(event.end > event.start)) continue;
    const focused = focusedAll || techniqueView.value === event.type;
    if (!focused) continue;
    const centerX = ((event.start + event.end) / 2) * PX_PER_BEAT;
    const baseY = techniqueY(0, height);
    let count = 2;
    if (event.type === 'trill') count = 6;
    else if (event.type === 'echo' || event.type === 'overdrive') count = 4;
    for (let k = 0; k < count; k += 1) {
      let cols = 2;
      let rows = 1;
      let col = k % 2;
      let rowIndex = 0;
      if (count > 4) {
        cols = 3;
        rows = 2;
        if (count === 5 && k === 2) {
          col = 2;
          rowIndex = 1;
        } else {
          col = k % 3;
          rowIndex = Math.floor(k / 3);
        }
      } else if (count > 2) {
        cols = 2;
        rows = 2;
        col = k % 2;
        rowIndex = Math.floor(k / 2);
      }
      let cursor = 'move';
      if (k === 0) cursor = 'ew-resize';
      else if (k === 1) cursor = 'ns-resize';
      else if (event.type === 'trill') {
        cursor = k === 3 ? 'move' : 'ew-resize';
      } else if (event.type === 'echo') cursor = 'move';
      else if (event.type === 'overdrive') cursor = k === 2 ? 'ns-resize' : 'move';
      out.push({
        key: `c-${index}-${k}`,
        x: centerX + (col - (cols - 1) / 2) * 18,
        y: baseY + (rowIndex - (rows - 1) / 2) * 18,
        color: TECHNIQUE_CONTROL_COLORS[k] ?? '100 100 100',
        cols,
        rows,
        eventIndex: index,
        controlIndex: k,
        cursor,
      });
    }
  }
  return out;
});

function rowWaveformSamples(row: RowView): { samples: Int16Array | Float64Array; scale: number } | null {
  if (row.pureMusic) {
    const solo = instrumentSoloSamples.get(row.index);
    if (solo && solo.length > 1) return { samples: solo, scale: 1 };
  }
  if (!mixedSamplesCache || mixedSamplesCache.length <= 1) return null;
  const start = Math.max(0, Math.round(row.startSeconds * 16000));
  const end = Math.min(mixedSamplesCache.length, Math.round(row.endSeconds * 16000));
  if (end - start <= 1) return null;
  return { samples: mixedSamplesCache.subarray(start, end), scale: 1 / 32767 };
}

const techniqueWaveformPath = computed(() => {
  const version = waveformVersion.value;
  if (version < 0 || techniqueView.value !== 'waveform') return '';
  const row = activeRow.value;
  if (!row) return '';
  const wave = rowWaveformSamples(row);
  if (!wave) return '';
  const height = techniqueHeight.value;
  const total = wave.samples.length;
  const width = Math.max(1, Math.round((total / 16000 / row.beatSeconds) * PX_PER_BEAT));
  const center = height / 2;
  const half = (height - 2) / 2;
  const yAt = (value: number): string =>
    (half + half * Math.max(-1, Math.min(1, value))).toFixed(2);
  const parts: string[] = [];
  for (let x = 0; x < width; x += 1) {
    const i0 = Math.floor(((total - 1) * x) / width);
    const i1 = Math.min(total - 1, Math.floor(((total - 1) * (x + 1)) / width));
    let min = 0;
    let max = 0;
    if (i0 <= i1) {
      min = wave.samples[i0] * wave.scale;
      max = min;
      for (let i = i0 + 1; i <= i1; i += 1) {
        const value = wave.samples[i] * wave.scale;
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
    parts.push(`M${x},${center}L${x},${yAt(min)}M${x},${center}L${x},${yAt(max)}`);
  }
  return parts.join('');
});

const TECH_HEIGHT_MIN = 60;
const TECH_HEIGHT_MAX = 240;
const TECH_THUMB_HEIGHT = 34;
const SCROLL_THUMB_HEIGHT = 96;
const SCROLL_TRACK_TOP = 20;

const techMiniTrackHeight = computed(() => Math.max(0, techniqueHeight.value - 40));

const techThumbTop = computed(() => {
  const frac = Math.max(
    0,
    Math.min(1, (techniqueHeight.value - TECH_HEIGHT_MIN) / (TECH_HEIGHT_MAX - TECH_HEIGHT_MIN)),
  );
  return Math.round((1 - frac) * Math.max(0, techniqueHeight.value - TECH_THUMB_HEIGHT));
});

const staffScrollThumbTop = computed(() => {
  const trackHeight = STAFF_HEIGHT - SCROLL_TRACK_TOP * 2;
  const maxThumbOffset = Math.max(1, trackHeight - SCROLL_THUMB_HEIGHT);
  const frac = Math.max(0, Math.min(1, pitchScrollRow.value / STAFF_SCROLL_MAX_ROW));
  return Math.round(SCROLL_TRACK_TOP + frac * maxThumbOffset);
});

function startStaffScrollDrag(event: PointerEvent) {
  if (event.button !== 0) return;
  const bar = (event.currentTarget as HTMLElement).closest('.staff-scrollbar') as HTMLElement | null;
  if (!bar) return;
  event.preventDefault();
  const rect = bar.getBoundingClientRect();
  const trackHeight = Math.max(1, rect.height - SCROLL_TRACK_TOP * 2);
  const maxThumbOffset = Math.max(1, trackHeight - SCROLL_THUMB_HEIGHT);
  const localY = event.clientY - rect.top;
  const thumbTop = staffScrollThumbTop.value;
  const clickingThumb = localY >= thumbTop && localY <= thumbTop + SCROLL_THUMB_HEIGHT;
  let dragOffset = SCROLL_THUMB_HEIGHT / 2;
  if (clickingThumb) {
    dragOffset = localY - thumbTop;
  } else {
    const rel = Math.max(0, Math.min(maxThumbOffset, localY - SCROLL_TRACK_TOP - dragOffset));
    pitchScrollRow.value = (rel / maxThumbOffset) * STAFF_SCROLL_MAX_ROW;
  }
  const moveTo = (clientY: number) => {
    const rel = clientY - rect.top - SCROLL_TRACK_TOP - dragOffset;
    const clamped = Math.max(0, Math.min(maxThumbOffset, rel));
    pitchScrollRow.value = (clamped / maxThumbOffset) * STAFF_SCROLL_MAX_ROW;
  };
  const onMove = (moveEvent: PointerEvent) => moveTo(moveEvent.clientY);
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    const snappedPitch = viewYToPitch(14, pitchScrollRow.value);
    pitchScrollRow.value = pitchRowIndex(snappedPitch);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function onPitchWheel(event: WheelEvent) {
  if (!event.deltaY) return;
  event.preventDefault();
  const next = pitchScrollRow.value + event.deltaY * 0.02;
  pitchScrollRow.value = Math.max(0, Math.min(STAFF_SCROLL_MAX_ROW, next));
}

function relayoutRowNoteTimes(row: RowView) {
  let cursor = 0;
  for (const note of row.notes) {
    note.startBeats = cursor;
    note.endBeats = cursor + note.durationBeats;
    note.startSeconds = row.startSeconds + cursor * row.beatSeconds;
    note.endSeconds = row.startSeconds + note.endBeats * row.beatSeconds;
    cursor += note.durationBeats;
  }
  row.totalBeats = cursor;
  row.endSeconds = row.startSeconds + cursor * row.beatSeconds;
}

function commitNoteEdit(row: RowView) {
  if (projectDocument) {
    const rawRows = projectDocument['声乐曲'];
    const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
    const rawNotes =
      rawRow && typeof rawRow === 'object' && !Array.isArray(rawRow)
        ? (rawRow as Record<string, unknown>)['音符']
        : null;
    if (Array.isArray(rawNotes)) {
      for (const note of row.notes) {
        const rawNote = rawNotes[note.index];
        if (!rawNote || typeof rawNote !== 'object' || Array.isArray(rawNote)) continue;
        const target = rawNote as Record<string, unknown>;
        target['音高'] = note.midi;
        target['时长'] = note.durationBeats;
      }
      const rowDoc = buildRowViews(projectDocument);
      rows.value = rowDoc.rows;
      if (phonemizerData) plan.value = interpretProject(projectDocument, phonemizerData);
    }
  }
  clearExport();
}

function startNoteDrag(event: PointerEvent, staffNote: StaffNote, mode: 'move' | 'resize') {
  if (event.button !== 0) return;
  const row = activeRow.value;
  if (!row) return;
  const note = row.notes.find((item) => item.id === staffNote.key);
  const svgRect = staffSvgRef.value?.getBoundingClientRect();
  if (!note || !svgRect) return;
  event.preventDefault();
  event.stopPropagation();
  const startX = event.clientX;
  const startY = event.clientY;
  const initialMidi = note.midi;
  const initialDuration = note.durationBeats;
  const scaleX = staffWidth.value / svgRect.width;
  const scaleY = STAFF_HEIGHT / svgRect.height;
  const scrollRow = pitchScrollRow.value;
  const initialY = pitchToViewY(initialMidi, scrollRow);
  const onMove = (moveEvent: PointerEvent) => {
    if (mode === 'move') {
      const deltaY = (moveEvent.clientY - startY) * scaleY;
      note.midi = viewYToPitch(initialY + deltaY, scrollRow);
    } else {
      const deltaBeats = ((moveEvent.clientX - startX) * scaleX) / PX_PER_BEAT;
      const grid = moveEvent.ctrlKey || moveEvent.altKey ? 1 / 8 : 1 / 4;
      const nextDuration = Math.max(
        grid,
        Math.round((initialDuration + deltaBeats) / grid) * grid,
      );
      note.durationBeats = nextDuration;
      relayoutRowNoteTimes(row);
    }
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    commitNoteEdit(row);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function startTechResize(event: PointerEvent) {
  event.preventDefault();
  const startY = event.clientY;
  const startHeight = techniqueHeight.value;
  const onMove = (e: PointerEvent) => {
    const next = Math.round(
      Math.max(
        TECH_HEIGHT_MIN,
        Math.min(TECH_HEIGHT_MAX, startHeight + (startY - e.clientY) * 1.2),
      ),
    );
    techniqueHeight.value = next;
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function techniqueValueFromY(y: number, height: number): number {
  return ((height / 2 - y) * 2) / Math.max(1, height - 10);
}

function applyTechniqueToRaw(raw: Record<string, unknown>, tech: RowTechniqueView) {
  raw['类型'] = tech.type;
  raw['开始'] = tech.start;
  raw['峰的时间'] = tech.peakAt;
  raw['结束'] = tech.end;
  raw['峰值'] = tech.peak;
  raw['峰尖锐'] = tech.sharp;
  if (tech.type === 'amplitude') {
    raw['强度增加'] = tech.increase;
  } else if (tech.type === 'frequency') {
    raw['频率增加'] = tech.increase;
  } else if (tech.type === 'trill') {
    raw['颤音速度'] = tech.rate;
    raw['颤音相位'] = tech.phase;
    raw['颤音速度渐变'] = tech.rateGradient;
    raw['颤音正弦比例'] = tech.sineRatio;
  } else if (tech.type === 'echo') {
    raw['回音延迟'] = tech.echoDelay;
    raw['回音持续'] = tech.echoDuration;
  } else if (tech.type === 'overdrive') {
    raw['过载前放大'] = tech.driveGain;
    raw['过载斩波尖锐度'] = tech.driveSharp;
  }
}

function commitTechniqueEdit(row: RowView) {
  if (projectDocument) {
    const rawRows = projectDocument['声乐曲'];
    const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
    if (rawRow && typeof rawRow === 'object' && !Array.isArray(rawRow)) {
      const targetRow = rawRow as Record<string, unknown>;
      if (!Array.isArray(targetRow['技巧'])) targetRow['技巧'] = [];
      const rawList = targetRow['技巧'] as unknown[];
      for (const tech of row.techniques) {
        let raw = rawList[tech.rawIndex];
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
          raw = {};
          tech.rawIndex = rawList.length;
          rawList.push(raw);
        }
        applyTechniqueToRaw(raw as Record<string, unknown>, tech);
      }
      const rowDoc = buildRowViews(projectDocument);
      rows.value = rowDoc.rows;
      if (phonemizerData) plan.value = interpretProject(projectDocument, phonemizerData);
    }
  }
  clearExport();
}

function startTechniqueHandleDrag(event: PointerEvent, handle: TechniqueHandle) {
  if (event.button !== 0) return;
  const row = activeRow.value;
  if (!row) return;
  const tech = row.techniques[handle.eventIndex];
  if (!tech) return;
  const target = event.currentTarget as Element | null;
  const svg = target?.closest('svg') as SVGSVGElement | null;
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  event.preventDefault();
  event.stopPropagation();
  const scaleX = staffWidth.value / rect.width;
  const height = techniqueHeight.value;
  const scaleY = height / rect.height;
  const maxBeat = staffWidth.value / PX_PER_BEAT;
  const startClientX = event.clientX;
  const startClientY = event.clientY;
  const initial = {
    start: tech.start,
    end: tech.end,
    peakAt: tech.peakAt,
    peak: tech.peak,
    increase: tech.increase,
  };
  const side = handle.kind === 'neg' ? -1 : 1;
  let signedPeak =
    tech.type === 'amplitude' || tech.type === 'frequency'
      ? (initial.increase ? 1 : -1) * initial.peak
      : side * initial.peak;
  let lastY = startClientY;
  const onMove = (moveEvent: PointerEvent) => {
    if (handle.kind === 'start') {
      const dxBeats = ((moveEvent.clientX - startClientX) * scaleX) / PX_PER_BEAT;
      tech.start = clampNumber(initial.start + dxBeats, 0, initial.peakAt);
      return;
    }
    if (handle.kind === 'end') {
      const dxBeats = ((moveEvent.clientX - startClientX) * scaleX) / PX_PER_BEAT;
      tech.end = clampNumber(initial.end + dxBeats, initial.peakAt, maxBeat);
      return;
    }
    if (!moveEvent.shiftKey) {
      const dxBeats = ((moveEvent.clientX - startClientX) * scaleX) / PX_PER_BEAT;
      tech.peakAt = clampNumber(initial.peakAt + dxBeats, tech.start, tech.end);
    }
    if (moveEvent.altKey) return;
    const currentY = (moveEvent.clientY - rect.top) * scaleY;
    const lastLocalY = (lastY - rect.top) * scaleY;
    const invDelta =
      techniqueValueFromY(currentY, height) - techniqueValueFromY(lastLocalY, height);
    if (!invDelta) return;
    lastY = moveEvent.clientY;
    if (tech.type === 'amplitude' || tech.type === 'frequency') {
      signedPeak = clampNumber(signedPeak + invDelta, -1, 1);
      tech.peak = Math.abs(signedPeak);
      if (signedPeak !== 0) tech.increase = signedPeak > 0;
    } else if (tech.type === 'trill' || tech.type === 'bubble') {
      signedPeak = clampNumber(signedPeak + invDelta, -1, 1);
      tech.peak = Math.abs(signedPeak);
    } else if (tech.type === 'overdrive') {
      const delta = side > 0 ? -invDelta : invDelta;
      tech.peak = clampNumber(Math.abs(tech.peak + delta), 0, 1);
    } else {
      tech.peak = clampNumber(tech.peak + invDelta, 0, 1);
    }
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    commitTechniqueEdit(row);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function startTechniqueControlDrag(event: PointerEvent, control: TechniqueControl) {
  if (event.button !== 0) return;
  const row = activeRow.value;
  if (!row) return;
  const tech = row.techniques[control.eventIndex];
  if (!tech) return;
  const target = event.currentTarget as Element | null;
  const svg = target?.closest('svg') as SVGSVGElement | null;
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  event.preventDefault();
  event.stopPropagation();
  const scaleX = staffWidth.value / rect.width;
  const height = techniqueHeight.value;
  const scaleY = height / rect.height;
  const maxBeat = staffWidth.value / PX_PER_BEAT;
  const startX = event.clientX;
  const startY = event.clientY;
  const initial = {
    start: tech.start,
    end: tech.end,
    peakAt: tech.peakAt,
    sharp: tech.sharp,
    increase: tech.increase,
    rate: tech.rate,
    phase: tech.phase,
    sineRatio: tech.sineRatio,
    rateGradient: tech.rateGradient,
    echoDelay: tech.echoDelay,
    echoDuration: tech.echoDuration,
    driveGain: tech.driveGain,
    driveSharp: tech.driveSharp,
  };
  const onMove = (moveEvent: PointerEvent) => {
    const dx = (moveEvent.clientX - startX) * scaleX;
    const dy = (moveEvent.clientY - startY) * scaleY;
    const index = control.controlIndex;
    if (index === 0) {
      let delta = dx / PX_PER_BEAT;
      delta = clampNumber(delta, -initial.start, maxBeat - initial.end);
      tech.start = initial.start + delta;
      tech.peakAt = initial.peakAt + delta;
      tech.end = initial.end + delta;
      return;
    }
    if (index === 1) {
      let delta = dy / 20;
      if (
        ((tech.type === 'amplitude' || tech.type === 'frequency') && !initial.increase)
      ) {
        delta = -delta;
      }
      tech.sharp = clampNumber(initial.sharp + delta, 0.1, 10);
      return;
    }
    if (tech.type === 'trill') {
      if (index === 2) {
        tech.rate = clampNumber(initial.rate - (dx / height) * 0.3, 0.1, 10);
      } else if (index === 3) {
        tech.sineRatio = clampNumber(initial.sineRatio + (dx + dy) / height, 0, 1);
      } else if (index === 4) {
        tech.phase = initial.phase - dx / PX_PER_BEAT;
      } else if (index === 5) {
        tech.rateGradient = clampNumber(initial.rateGradient + dx / height, -1, 1);
      }
    } else if (tech.type === 'echo') {
      if (index === 2) {
        const delay = clampNumber(initial.echoDelay + (dx + dy) / height, 1 / 32, 2);
        if (Math.round(tech.echoDuration / delay) >= 2) tech.echoDelay = delay;
      } else if (index === 3) {
        const duration = clampNumber(initial.echoDuration + (dx + dy) / height, 0.25, 8);
        if (Math.round(duration / tech.echoDelay) >= 2) tech.echoDuration = duration;
      }
    } else if (tech.type === 'overdrive') {
      if (index === 2) {
        tech.driveGain = clampNumber(initial.driveGain + (6 * dy) / height, 1, 3);
      } else if (index === 3) {
        tech.driveSharp = clampNumber(initial.driveSharp + (dx + dy) / height, 0, 1);
      }
    }
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    commitTechniqueEdit(row);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function startTechniqueCreateDrag(event: PointerEvent, type: string) {
  if (event.button !== 0) return;
  const row = activeRow.value;
  if (!row) return;
  const svg = document.querySelector('.technique-svg') as SVGSVGElement | null;
  if (!svg) return;
  event.preventDefault();
  document.body.style.cursor = 'grabbing';
  const onMove = (moveEvent: PointerEvent) => {
    const rect = svg.getBoundingClientRect();
    const inside =
      moveEvent.clientX >= rect.left &&
      moveEvent.clientX <= rect.right &&
      moveEvent.clientY >= rect.top &&
      moveEvent.clientY <= rect.bottom;
    document.body.style.cursor = inside ? 'crosshair' : 'grabbing';
  };
  const onUp = (upEvent: PointerEvent) => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    document.body.style.cursor = '';
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (
      upEvent.clientX < rect.left ||
      upEvent.clientX > rect.right ||
      upEvent.clientY < rect.top ||
      upEvent.clientY > rect.bottom
    ) {
      return;
    }
    const maxBeat = staffWidth.value / PX_PER_BEAT;
    const beat = clampNumber(
      ((upEvent.clientX - rect.left) / rect.width) * maxBeat,
      0.125,
      maxBeat - 0.125,
    );
    const peak = type === 'amplitude' ? 0.8 : type === 'trill' || type === 'bubble' ? 0.4 : 1;
    const tech: RowTechniqueView = {
      rawIndex: -1,
      type,
      start: Math.max(0, beat - 0.25),
      peakAt: beat,
      end: Math.min(maxBeat, beat + 0.25),
      peak,
      sharp: 1,
      increase: true,
      rate: 1,
      phase: 0,
      sineRatio: 1,
      rateGradient: 0,
      echoDelay: 0.6,
      echoDuration: 3,
      driveGain: 1,
      driveSharp: 0.75,
    };
    row.techniques.push(tech);
    commitTechniqueEdit(row);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

const playheadX = computed<number | null>(() => {
  const row = activeRow.value;
  if (!row || !isPlaying.value) return null;
  const time = currentTime.value;
  if (time < row.startSeconds || time > row.endSeconds) return null;
  return ((time - row.startSeconds) / row.beatSeconds) * PX_PER_BEAT;
});

const playingRowIndices = computed<Set<number>>(() => {
  const set = new Set<number>();
  if (!isPlaying.value) return set;
  if (soloRowIndex.value !== null) {
    set.add(soloRowIndex.value);
    return set;
  }
  const time = currentTime.value;
  for (const row of rows.value) {
    if (row.endSeconds <= row.startSeconds) continue;
    if (time >= row.startSeconds && time < row.endSeconds) set.add(row.index);
  }
  return set;
});

const playingMarkers = computed<Record<number, { kind: 'arrow' | 'underline'; percent: number }>>(
  () => {
    const out: Record<number, { kind: 'arrow' | 'underline'; percent: number }> = {};
    if (!isPlaying.value) return out;
    const time = currentTime.value;
    if (soloRowIndex.value !== null) {
      const row = rows.value.find((item) => item.index === soloRowIndex.value);
      if (row && !row.pureMusic) {
        out[row.index] = {
          kind: 'arrow',
          percent: row.summary ? karaokeProgress(row, time) * 100 : 0,
        };
      }
      return out;
    }
    const active = rows.value
      .filter(
        (row) => !row.pureMusic && row.summary && time >= row.startSeconds && time < row.endSeconds,
      )
      .slice(0, 5);
    active.forEach((row, index) => {
      out[row.index] = {
        kind: index === 0 ? 'arrow' : 'underline',
        percent: karaokeProgress(row, time) * 100,
      };
    });
    return out;
  },
);

function rowWaiting(row: RowView): boolean {
  if (rowConverting.value === row.index) return true;
  return (busy.value || converting.value) && row.notes.length > 0;
}

const activeRowWaiting = computed(() => !!activeRow.value && rowWaiting(activeRow.value));
const activeRowConverted = computed(
  () => !!activeRow.value && !!convertedRows.value[activeRow.value.index],
);
const activeRowPlaying = computed(
  () =>
    !!activeRow.value &&
    isPlaying.value &&
    soloRowIndex.value === activeRow.value.index,
);

const karaokeRows = computed(() => {
  if (!isPlaying.value) return [];
  const time = currentTime.value;
  if (soloRowIndex.value !== null) {
    const row = rows.value.find((item) => item.index === soloRowIndex.value);
    if (!row) return [];
    return [{ row, progress: row.summary ? karaokeProgress(row, time) : 0 }];
  }
  const active = rows.value
    .filter(
      (row) =>
        (row.summary || row.pureMusic) &&
        row.endSeconds > row.startSeconds &&
        time >= row.startSeconds &&
        time < row.endSeconds,
    )
    .slice(0, 5);
  return active.map((row) => ({
    row,
    progress: row.pureMusic
      ? (time - row.startSeconds) / (row.endSeconds - row.startSeconds)
      : karaokeProgress(row, time),
  }));
});

function rowPlaybackColor(index: number): string {
  return ROW_COLORS[index % ROW_COLORS.length];
}

function rowText(row: RowView): string {
  if (row.pureMusic) return t('editor.pureMusicRow');
  return row.summary || t('editor.emptyRow');
}

function selectRow(index: number) {
  activeRowIndex.value = index;
}

function collapseRow() {
  activeRowIndex.value = -1;
}

function onFollowChange(event: Event) {
  const row = activeRow.value;
  if (row) row.followPrevious = (event.target as HTMLInputElement).checked;
}

function nextRowIndex(): number {
  return rows.value.reduce((max, row) => Math.max(max, row.index), -1) + 1;
}

function copyRow() {
  if (!activeRow.value) return;
  copiedRow.value = JSON.parse(JSON.stringify(activeRow.value)) as RowView;
}

function pasteRow() {
  if (!activeRow.value || !copiedRow.value) return;
  const clone = JSON.parse(JSON.stringify(copiedRow.value)) as RowView;
  clone.index = nextRowIndex();
  const at = activeRowIndex.value + 1;
  rows.value = [...rows.value.slice(0, at), clone, ...rows.value.slice(at)];
  activeRowIndex.value = at;
}

function deleteRow() {
  if (!activeRow.value || rows.value.length <= 1) return;
  const at = activeRowIndex.value;
  rows.value = rows.value.filter((_, i) => i !== at);
  activeRowIndex.value = Math.min(at, rows.value.length - 1);
}

function insertRow() {
  const row = activeRow.value;
  if (!row) return;
  const blank: RowView = {
    index: nextRowIndex(),
    pureMusic: false,
    role: '',
    bpm: row.bpm,
    beatSeconds: row.beatSeconds,
    totalBeats: 0,
    startSeconds: 0,
    endSeconds: 0,
    summary: '',
    notes: [],
    techniques: [],
    beatMethod: '',
    beatLink: '',
    followPrevious: false,
    instrument: '',
  };
  const at = activeRowIndex.value + 1;
  rows.value = [...rows.value.slice(0, at), blank, ...rows.value.slice(at)];
  activeRowIndex.value = at;
}

function applyBodyBackground() {
  if (typeof document === 'undefined') return;
  const [modeName, file] = background.value.split('@');
  document.body.style.backgroundImage = `url(/_12/${file})`;
  document.body.style.backgroundSize = modeName === 'stretch' ? '100% 100%' : 'contain';
  document.body.style.backgroundRepeat = '';
  document.body.style.backgroundPosition = '';
}

watch(background, applyBodyBackground, { immediate: true });

watch(
  welcomeDismissed,
  (dismissed) => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = dismissed ? '' : 'hidden';
    }
  },
  { immediate: true },
);

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function runStartup() {
  welcomeError.value = false;
  welcomeErrorMessage.value = '';
  welcomeProgress.value = 0;
  const started = Date.now();
  const ticker = window.setInterval(() => {
    if (welcomeProgress.value < 90) welcomeProgress.value = Math.min(90, welcomeProgress.value + 2);
  }, 25);
  const [healthResult, phonemizerResult] = await Promise.allSettled([
    requestHealth(),
    loadPhonemizerData(),
  ]);
  window.clearInterval(ticker);
  const elapsed = Date.now() - started;
  if (elapsed < 700) await wait(700 - elapsed);
  if (healthResult.status === 'fulfilled') {
    backendStatus.value = healthResult.value.ok ? 'online' : 'offline';
    backendDetail.value = healthResult.value.detail;
  } else {
    backendStatus.value = 'offline';
    backendDetail.value =
      healthResult.reason instanceof Error
        ? healthResult.reason.message
        : String(healthResult.reason);
  }
  if (backendStatus.value !== 'online') {
    welcomeError.value = true;
    welcomeErrorMessage.value = t('welcome.offline');
    return;
  }
  if (phonemizerResult.status === 'rejected') {
    welcomeError.value = true;
    welcomeErrorMessage.value =
      phonemizerResult.reason instanceof Error
        ? phonemizerResult.reason.message
        : String(phonemizerResult.reason);
    return;
  }
  phonemizerData = phonemizerResult.value;
  welcomeProgress.value = 100;
  await wait(120);
  welcomeDismissed.value = true;
}

function dismissWelcome() {
  welcomeDismissed.value = true;
}

function openPanel(title: string, body = t('common.migrating')) {
  panel.value = { title, body };
}

function closePanel() {
  panel.value = null;
}

function placeholderAction(titleKey: MessageKey) {
  openPanel(t(titleKey));
}

function openFileInfo() {
  fileInfoOpen.value = true;
}

function closeFileInfo() {
  fileInfoOpen.value = false;
  if (projectDocument) {
    projectDocument['作者'] = fileAuthor.value;
    projectDocument['组织'] = fileOrganization.value;
    projectDocument['说明'] = fileDescription.value;
  }
}

function focusLyric() {
  lyricInput.value?.focus();
}

let lyricEditOrigin: { text: string; language: string; rowIndex: number } | null = null;

function currentRawRow(): Record<string, unknown> | null {
  if (!projectDocument) return null;
  const rawRows = projectDocument['声乐曲'];
  if (!Array.isArray(rawRows)) return null;
  if (rows.value.length === 0 || activeRowIndex.value < 0) return null;
  const row = rows.value[activeRowIndex.value];
  if (!row) return null;
  const raw = rawRows[row.index];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return raw as Record<string, unknown>;
}

function onLyricFocus() {
  editingLyric.value = true;
  const raw = currentRawRow();
  if (raw && typeof raw['语种'] === 'string' && raw['语种']) language.value = raw['语种'];
  if (rows.value.length > 0 && activeRowIndex.value >= 0 && activeRow.value) {
    lyricEditOrigin = {
      text: activeRow.value.summary,
      language: language.value,
      rowIndex: activeRow.value.index,
    };
  } else {
    lyricEditOrigin = null;
  }
}

function onLyricKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' && event.key !== 'Escape') return;
  event.preventDefault();
  editingLyric.value = false;
  lyricInput.value?.blur();
}

function onLyricBlur() {
  editingLyric.value = false;
  const origin = lyricEditOrigin;
  lyricEditOrigin = null;
  if (
    origin &&
    activeRow.value &&
    activeRow.value.index === origin.rowIndex &&
    activeRow.value.summary === origin.text &&
    language.value === origin.language
  ) {
    return;
  }
  commitLyricInput();
}

function commitLyricInput() {
  const hasActive = rows.value.length > 0 && activeRowIndex.value >= 0 && !!activeRow.value;
  const text = hasActive ? activeRow.value?.summary ?? '' : lyric.value;
  const lang = language.value || 'chinese';
  if (!projectDocument) {
    projectDocument = createBlankProject({ language: lang, title: songTitle.value, now: Date.now() });
  }
  if (!Array.isArray(projectDocument['声乐曲'])) projectDocument['声乐曲'] = [];
  const rawRows = projectDocument['声乐曲'] as unknown[];
  let rawIndex = -1;
  if (hasActive && activeRow.value) {
    rawIndex = activeRow.value.index;
  } else if (rawRows.length === 0) {
    rawRows.push(createBlankRow(lang, true, Date.now()));
    rawIndex = 0;
  } else if (rows.value.length === 0) {
    rawIndex = 0;
  }
  if (rawIndex < 0 || rawIndex >= rawRows.length) {
    rawRows.push(createBlankRow(lang, rawRows.length === 0, Date.now()));
    rawIndex = rawRows.length - 1;
  }
  let rawRow = rawRows[rawIndex];
  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) {
    rawRow = createBlankRow(lang, rawRows.length === 1, Date.now());
    rawRows[rawIndex] = rawRow;
  }
  const target = rawRow as Record<string, unknown>;
  applyLyricToRow(target, text, lang, phonemizerData);
  target['最后编辑时间'] = Date.now();
  projectDocument['正在编辑的行的索引'] = rawIndex;
  const rowDoc = buildRowViews(projectDocument);
  rows.value = rowDoc.rows;
  const viewIndex = rowDoc.rows.findIndex((row) => row.index === rawIndex);
  activeRowIndex.value = viewIndex >= 0 ? viewIndex : 0;
  lyric.value = rowDoc.rows[0]?.summary ?? '';
  if (phonemizerData) plan.value = interpretProject(projectDocument, phonemizerData);
  clearExport();
}

function insertLyric(text: string) {
  activeRowLyric.value += text;
  focusLyric();
}

function onLocaleChange(event: Event) {
  setLocale((event.target as HTMLSelectElement).value as Locale);
}

function stopMonitor() {
  if (monitorHandle !== null) {
    cancelAnimationFrame(monitorHandle);
    monitorHandle = null;
  }
}

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

function scrollToEditorBlock() {
  const element = lyricsBlockRef.value;
  if (!element) return;
  const rect = element.getBoundingClientRect();
  const top = Math.max(0, window.scrollY + rect.top);
  window.scrollTo(0, top);
}

function autoExpandIfNeeded(time: number) {
  if (!autoExpand.value || !isPlaying.value) return;
  let first = -1;
  let last = -1;
  for (let i = 0; i < rows.value.length; i += 1) {
    const row = rows.value[i];
    if (row.notes.length === 0) continue;
    if (time >= row.startSeconds && time < row.endSeconds) {
      if (first === -1) first = i;
      last = i;
    }
  }
  if (first === -1) return;
  if (activeRowIndex.value < first || activeRowIndex.value > last) {
    activeRowIndex.value = first;
    void nextTick(() => scrollToEditorBlock());
  }
}

function startMonitor() {
  stopMonitor();
  const step = () => {
    if (audioContext) {
      const elapsed = audioContext.currentTime - playbackContextStart;
      const duration = plan.value?.totalSeconds ?? Number.POSITIVE_INFINITY;
      currentTime.value = Math.max(0, Math.min(duration, elapsed));
      if (soloRowIndex.value === null) autoExpandIfNeeded(currentTime.value);
    }
    if (isPlaying.value) monitorHandle = requestAnimationFrame(step);
  };
  monitorHandle = requestAnimationFrame(step);
}

function stopSource() {
  if (!sourceNode) return;
  const node = sourceNode;
  sourceNode = null;
  node.onended = null;
  try {
    node.stop();
  } catch {
    // already stopped
  }
  node.disconnect();
}

function stopPlayback() {
  stopMonitor();
  stopSource();
  isPlaying.value = false;
  soloRowIndex.value = null;
  currentTime.value = 0;
}

function clearExport() {
  cancelConvert();
  stopPlayback();
  convertedRows.value = {};
  rowConverting.value = null;
  instrumentSoloSamples.clear();
  mixedSamplesCache = null;
  waveformVersion.value += 1;
  decodedBuffer = null;
  if (exportUrl.value) URL.revokeObjectURL(exportUrl.value);
  exportUrl.value = null;
  exportBlob.value = null;
  synthInfo.value = '';
}

function markAllRowsConverted() {
  const next: Record<number, boolean> = {};
  for (const row of rows.value) next[row.index] = true;
  convertedRows.value = next;
}

function markRowConverted(index: number) {
  convertedRows.value = { ...convertedRows.value, [index]: true };
}

async function convertAll() {
  if (converting.value || rowConverting.value !== null) return;
  if (!plan.value) {
    openPanel(t('toolbar.convertAll'), t('panel.playHint'));
    return;
  }
  const run = ++synthRun;
  converting.value = true;
  statusText.value = t('status.synthesizing');
  try {
    await ensureSynthesized();
    if (run !== synthRun) return;
    markAllRowsConverted();
    statusText.value = synthInfo.value;
  } catch (error) {
    if (run !== synthRun) return;
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    if (run === synthRun) converting.value = false;
  }
}

async function convertRow(row: RowView) {
  if (rowConverting.value !== null || converting.value || busy.value) return;
  if (!plan.value) {
    openPanel(t('editor.convertRow'), t('panel.playHint'));
    return;
  }
  const run = ++synthRun;
  rowConverting.value = row.index;
  statusText.value = t('status.synthesizing');
  try {
    await ensureSynthesized();
    if (run !== synthRun) return;
    markRowConverted(row.index);
    statusText.value = synthInfo.value;
  } catch (error) {
    if (run !== synthRun) return;
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    if (run === synthRun) rowConverting.value = null;
  }
}

function cancelConvert() {
  if (!converting.value) return;
  synthRun++;
  converting.value = false;
  statusText.value = '';
}

function cancelSynthesis() {
  if (converting.value) {
    cancelConvert();
    return;
  }
  if (rowConverting.value !== null) {
    synthRun++;
    rowConverting.value = null;
    statusText.value = '';
    return;
  }
  if (!busy.value) return;
  synthRun++;
  busy.value = false;
  statusText.value = '';
}

async function onPickFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    statusText.value = `${t('status.parsing')} ${file.name} ...`;
    const project = parseDscText(await file.text());
    projectDocument = project;
    fileAuthor.value = typeof project['作者'] === 'string' ? project['作者'] : '';
    fileOrganization.value = typeof project['组织'] === 'string' ? project['组织'] : '';
    fileDescription.value = typeof project['说明'] === 'string' ? project['说明'] : '';
    const title = project['歌曲名称'];
    if (typeof title === 'string' && title.trim()) songTitle.value = title;
    const data = await loadPhonemizerData();
    phonemizerData = data;
    const result = interpretProject(project, data);
    const rowDoc = buildRowViews(project);
    clearExport();
    rows.value = rowDoc.rows;
    activeRowIndex.value = rowDoc.rows.length === 0 ? 0 : rowDoc.editingIndex;
    lyric.value = rowDoc.rows[0]?.summary ?? '';
    plan.value = result;
    openFileName.value = file.name;
    exportName.value = `${file.name.replace(/\.dsc$/i, '')}.wav`;
    const notes = result.requests.reduce((sum, request) => sum + request.notes.length, 0);
    statusText.value = `${t('status.loaded')} ${file.name}: ${result.requests.length} ${t('status.lane')} / ${notes} ${t('status.note')} / ${result.totalSeconds.toFixed(2)} ${t('status.second')}`;
    if (result.warnings.length > 0) openPanel(t('panel.importTips'), result.warnings.join('\n'));
  } catch (error) {
    statusText.value = '';
    openPanel(t('panel.openFailed'), error instanceof Error ? error.message : String(error));
  }
}

async function synthesizeInstruments(
  instrumentRows: InstrumentRowPlan[],
): Promise<Array<{ row: InstrumentRowPlan; samples: Float64Array }>> {
  if (instrumentRows.length === 0) return [];
  const rawByRow = instrumentRows.map(() => new Array<Int16Array | null>(5).fill(null));
  const tasks: Array<{
    rowPos: number;
    row: InstrumentRowPlan;
    slot: InstrumentRowPlan['slots'][number];
  }> = [];
  instrumentRows.forEach((row, rowPos) => {
    for (const slot of row.slots) tasks.push({ rowPos, row, slot });
  });
  let cursor = 0;
  const worker = async () => {
    while (cursor < tasks.length) {
      const task = tasks[cursor++];
      const raw = await requestMidiSynthesis({
        format: 'supercharm-midi-request-v1',
        bpm: task.row.bpm,
        program: task.slot.program,
        pitch_override: task.slot.pitch_override,
        notes: task.row.notes.map((note) => ({
          midi: note.midi,
          duration_beats: note.duration_beats,
          rest: note.rest,
          early_end_beats: note.early_end_beats,
        })),
      });
      rawByRow[task.rowPos][task.slot.slot_index] = raw;
    }
  };
  await Promise.all(Array.from({ length: Math.min(2, tasks.length) }, () => worker()));
  return instrumentRows.map((row, rowPos) => ({
    row,
    samples: mixInstrumentRow(row, rawByRow[rowPos]),
  }));
}

function mixPlanAudio(
  decoded: Array<{ sampleRate: number; channels: number; samples: Int16Array }>,
  instruments: Array<{ row: InstrumentRowPlan; samples: Float64Array }>,
  currentPlan: SynthesisPlan,
): Int16Array {
  const sampleRate = decoded[0]?.sampleRate ?? 16000;
  let length = Math.max(currentPlan.totalSamples, 0);
  for (const instrument of instruments) {
    const start = Math.round(instrument.row.start_seconds * sampleRate);
    length = Math.max(length, start + instrument.samples.length);
  }
  for (const lane of currentPlan.rowLanes) {
    const wav = decoded[lane.request_index];
    if (wav) length = Math.max(length, lane.start_sample + wav.samples.length);
  }
  const sum = new Float64Array(length);
  for (const lane of currentPlan.rowLanes) {
    const wav = decoded[lane.request_index];
    if (!wav) continue;
    const channels = Math.max(1, wav.channels);
    const frameCount = Math.floor(wav.samples.length / channels);
    const rowSamples = new Float64Array(frameCount);
    for (let index = 0; index < frameCount; index += 1) {
      rowSamples[index] = (wav.samples[index * channels] / 32767) * lane.volume;
    }
    const withAmplitude = applyAmplitudeEnvelope(rowSamples, lane.techniques, wav.sampleRate);
    const withEcho = applyEcho(withAmplitude, lane.techniques, wav.sampleRate);
    const start = Math.round(lane.start_seconds * wav.sampleRate);
    for (let index = 0; index < withEcho.length; index += 1) {
      const target = start + index;
      if (target >= length) break;
      sum[target] += withEcho[index];
    }
  }
  for (const instrument of instruments) {
    const start = Math.round(instrument.row.start_seconds * sampleRate);
    for (let index = 0; index < instrument.samples.length; index += 1) {
      const target = start + index;
      if (target >= length) break;
      sum[target] += instrument.samples[index];
    }
  }
  const mixed = new Int16Array(length);
  for (let index = 0; index < length; index += 1) {
    const sample = softLimitSample(sum[index]);
    mixed[index] = Math.max(-32768, Math.min(32767, Math.trunc(sample * 32767)));
  }
  return mixed;
}

async function ensureSynthesized() {
  if (!plan.value) throw new Error(t('panel.playHint'));
  if (exportBlob.value && exportUrl.value) return;
  const [decoded, instrumentLanes] = await Promise.all([
    Promise.all(
      plan.value.requests.map(async (request) => {
        const blob = await requestSynthesis(request);
        return decodeWavPcm16(await blob.arrayBuffer());
      }),
    ),
    synthesizeInstruments(plan.value.instruments ?? []),
  ]);
  if (decoded.length === 0 && instrumentLanes.length === 0) throw new Error(t('panel.emptyLanes'));
  instrumentSoloSamples.clear();
  for (const lane of instrumentLanes) {
    instrumentSoloSamples.set(lane.row.row_index, lane.samples);
  }
  const sampleRate = decoded[0]?.sampleRate ?? 16000;
  const mixed = mixPlanAudio(decoded, instrumentLanes, plan.value);
  mixedSamplesCache = mixed;
  waveformVersion.value += 1;
  const wav = encodeWavPcm16(mixed, sampleRate);
  const blob = new Blob([wav.buffer as ArrayBuffer], { type: 'audio/wav' });
  if (exportUrl.value) URL.revokeObjectURL(exportUrl.value);
  exportBlob.value = blob;
  exportUrl.value = URL.createObjectURL(blob);
  const laneCount = decoded.length + instrumentLanes.length;
  synthInfo.value = `${t('status.synthesized')} ${laneCount} ${t('status.lane')} / ${mixed.length} ${t('status.sample')} / ${(mixed.length / sampleRate).toFixed(2)} ${t('status.second')}`;
  statusText.value = synthInfo.value;
  await nextTick();
}

watch(techniqueView, (value) => {
  if (value !== 'waveform') return;
  if (!plan.value || exportBlob.value || busy.value || converting.value || rowConverting.value !== null) {
    return;
  }
  const run = ++synthRun;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  ensureSynthesized()
    .catch((error) => {
      if (run !== synthRun) return;
      statusText.value = '';
      openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
    })
    .finally(() => {
      if (run === synthRun) busy.value = false;
    });
});

async function playAll() {
  if (!plan.value) {
    openPanel(t('panel.play'), t('panel.playHint'));
    return;
  }
  if (busy.value) return;
  const context = ensureAudioContext();
  const run = ++synthRun;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  try {
    await ensureSynthesized();
    if (run !== synthRun) return;
    markAllRowsConverted();
    if (!context) throw new Error('AudioContext is not available');
    if (context.state === 'suspended') await context.resume();
    if (!decodedBuffer && exportBlob.value) {
      const data = await exportBlob.value.arrayBuffer();
      decodedBuffer = await context.decodeAudioData(data.slice(0));
    }
    if (!decodedBuffer) throw new Error(t('panel.emptyLanes'));
    stopSource();
    stopMonitor();
    if (autoExpand.value && activeRowIndex.value !== -1) {
      await nextTick();
      scrollToEditorBlock();
    }
    const node = context.createBufferSource();
    node.buffer = decodedBuffer;
    node.connect(context.destination);
    sourceNode = node;
    node.onended = () => {
      if (sourceNode === node) stopPlayback();
    };
    playbackContextStart = context.currentTime;
    soloRowIndex.value = null;
    currentTime.value = 0;
    isPlaying.value = true;
    node.start(0);
    startMonitor();
  } catch (error) {
    if (run !== synthRun) return;
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    if (run === synthRun) busy.value = false;
  }
}

async function playRow(row: RowView) {
  if (!plan.value) {
    openPanel(t('panel.play'), t('panel.playHint'));
    return;
  }
  if (busy.value || rowConverting.value !== null) return;
  stopPlayback();
  const context = ensureAudioContext();
  const run = ++synthRun;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  try {
    await ensureSynthesized();
    if (run !== synthRun) return;
    markRowConverted(row.index);
    if (!context) throw new Error('AudioContext is not available');
    if (context.state === 'suspended') await context.resume();
    if (row.pureMusic) {
      const solo = instrumentSoloSamples.get(row.index);
      if (solo && solo.length > 0) {
        stopSource();
        stopMonitor();
        const buffer = context.createBuffer(1, solo.length, 16000);
        const channel = buffer.getChannelData(0);
        for (let i = 0; i < solo.length; i += 1) channel[i] = softLimitSample(solo[i]);
        const node = context.createBufferSource();
        node.buffer = buffer;
        node.connect(context.destination);
        sourceNode = node;
        node.onended = () => {
          if (sourceNode === node) stopPlayback();
        };
        playbackContextStart = context.currentTime - row.startSeconds;
        soloRowIndex.value = row.index;
        currentTime.value = row.startSeconds;
        isPlaying.value = true;
        statusText.value = synthInfo.value;
        node.start(0);
        startMonitor();
        return;
      }
    }
    if (!decodedBuffer && exportBlob.value) {
      const data = await exportBlob.value.arrayBuffer();
      decodedBuffer = await context.decodeAudioData(data.slice(0));
    }
    if (!decodedBuffer) throw new Error(t('panel.emptyLanes'));
    stopSource();
    stopMonitor();
    const total = decodedBuffer.duration;
    let offset = row.startSeconds;
    let duration = Math.max(0, row.endSeconds - row.startSeconds);
    if (!(duration > 0) || offset >= total) {
      offset = 0;
      duration = total;
    } else {
      duration = Math.min(duration, total - offset);
    }
    const node = context.createBufferSource();
    node.buffer = decodedBuffer;
    node.connect(context.destination);
    sourceNode = node;
    node.onended = () => {
      if (sourceNode === node) stopPlayback();
    };
    playbackContextStart = context.currentTime - offset;
    soloRowIndex.value = row.index;
    currentTime.value = offset;
    isPlaying.value = true;
    statusText.value = synthInfo.value;
    node.start(0, offset, duration);
    startMonitor();
  } catch (error) {
    if (run !== synthRun) return;
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    if (run === synthRun) busy.value = false;
  }
}

function toggleActiveRowPlay() {
  if (!activeRow.value) return;
  if (activeRowPlaying.value) {
    stopPlayback();
    return;
  }
  void playRow(activeRow.value);
}

function downloadWav() {
  if (!exportUrl.value) return;
  const link = document.createElement('a');
  link.href = exportUrl.value;
  link.download = exportName.value;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function downloadProject() {
  if (!projectDocument) return;
  const rawName =
    typeof projectDocument['文件名'] === 'string' && projectDocument['文件名']
      ? projectDocument['文件名']
      : typeof projectDocument['歌曲名称'] === 'string' && projectDocument['歌曲名称']
        ? projectDocument['歌曲名称']
        : 'project';
  const fileName = rawName.replace(/[\\/:*?"<>|]+/g, '_');
  const withExt = fileName.toLowerCase().endsWith('.dsc') ? fileName : `${fileName}.dsc`;
  const blob = new Blob([`\uFEFF${JSON.stringify(projectDocument, null, 1)}`], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = withExt;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function runAutoCompose() {
  if (!projectDocument) return;
  if (busy.value || converting.value) return;
  stopPlayback();
  const outcome = autoComposeProject(projectDocument);
  const rowDoc = buildRowViews(projectDocument);
  rows.value = rowDoc.rows;
  const editIndex = Number(projectDocument['正在编辑的行的索引']);
  if (Number.isInteger(editIndex) && editIndex >= 0 && editIndex < rows.value.length) {
    activeRowIndex.value = editIndex;
  } else if (activeRowIndex.value >= rows.value.length) {
    activeRowIndex.value = Math.max(0, rows.value.length - 1);
  }
  if (phonemizerData) {
    plan.value = interpretProject(projectDocument, phonemizerData);
  }
  clearExport();
  statusText.value = outcome.success
    ? t('status.autoComposeDone')
    : t('status.autoComposeFailed');
}

async function exportWav() {
  if (!plan.value) {
    openPanel(t('panel.export'), t('panel.exportHint'));
    return;
  }
  if (busy.value) return;
  const run = ++synthRun;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  try {
    await ensureSynthesized();
    if (run !== synthRun) return;
    downloadWav();
  } catch (error) {
    if (run !== synthRun) return;
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    if (run === synthRun) busy.value = false;
  }
}

async function checkBackend() {
  backendStatus.value = 'checking';
  const result = await requestHealth();
  backendStatus.value = result.ok ? 'online' : 'offline';
  backendDetail.value = result.detail;
}

onMounted(() => {
  void runStartup();
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && fileInfoOpen.value) closeFileInfo();
  });
});
</script>

<template>
  <div class="legacy-shell" :class="`locale-${locale}`">
    <div class="background-dim" :style="{ backgroundColor: overlayColor }"></div>

    <div class="toolbar-wrap">
      <div id="_52" class="toolbar">
        <input id="_53" class="hidden-file" type="file" accept=".dsc,.json" @change="onPickFile" />
        <label for="_53" class="tool-item" :title="t('toolbar.uploadTitle')">
          <img src="/_291.png" alt="" /><br />
          <span>{{ t('toolbar.upload') }}</span>
        </label>

        <span
          class="tool-item download-wrap"
          @mouseenter="showDownloadMenu = true"
          @mouseleave="showDownloadMenu = false"
        >
          <span :title="t('toolbar.downloadTitle')" @click="showDownloadMenu = !showDownloadMenu">
            <img src="/_292.png" alt="" /><br />
            <span>{{ t('toolbar.download') }}</span>
          </span>
          <span v-show="showDownloadMenu" class="download-menu">
            <span class="download-row" @click="placeholderAction('toolbar.downloadMidi')">
              <img src="/_293.png" alt="" /><span>{{ t('toolbar.downloadMidi') }}</span>
            </span>
            <span class="download-row" @click="placeholderAction('toolbar.downloadSimple')">
              <img src="/_295.png" alt="" /><span>{{ t('toolbar.downloadSimple') }}</span>
            </span>
            <span class="download-row" @click="placeholderAction('toolbar.downloadUfdata')">
              <img src="/_286.png" alt="" /><span>{{ t('toolbar.downloadUfdata') }}</span>
            </span>
            <span class="download-row" @click="downloadProject">
              <img src="/_294.png" alt="" /><span>{{ t('toolbar.downloadProject') }}</span>
            </span>
            <span class="download-row" @click="placeholderAction('toolbar.downloadFilter')">
              <img src="/_299.png" alt="" /><span>{{ t('toolbar.downloadFilter') }}</span>
            </span>
            <span class="download-row" @click="placeholderAction('toolbar.downloadGuitar')">
              <img src="/_611.png" alt="" /><span>{{ t('toolbar.downloadGuitar') }}</span>
            </span>
          </span>
        </span>

        <span class="tool-item play-item">
          <span
            v-if="!isPlaying"
            class="play-button"
            :title="t('toolbar.playTitle')"
            @click="playAll"
          >
            <img src="/_480.png" alt="" /><br />
            <span>{{ t('toolbar.play') }}</span>
          </span>
          <span
            v-else
            class="play-button"
            :title="t('toolbar.stopTitle')"
            @click="stopPlayback"
          >
            <img src="/_298.png" alt="" /><br />
            <span>{{ t('toolbar.stop') }}</span>
          </span>
          <span class="expand-box" :title="t('toolbar.expandTitle')" @click.stop>
            <span class="expand-label">{{ t('toolbar.expand') }}</span><br />
            <input v-model="autoExpand" type="checkbox" />
          </span>
        </span>

        <span class="tool-item" :title="t('toolbar.exportTitle')" @click="exportWav">
          <img src="/_501.png" alt="" /><br />
          <span>{{ t('toolbar.export') }}</span>
        </span>

        <span
          v-if="backendStatus === 'offline'"
          class="tool-item"
          :title="`${t('toolbar.connectOfflineTitle')} ${backendDetail}`"
          @click="checkBackend"
        >
          <img src="/_604.png" alt="" /><br />
          <span>{{ t('toolbar.connect') }}</span>
        </span>
        <span v-else-if="backendStatus === 'checking'" class="tool-item" :title="t('toolbar.connectingTitle')">
          <img src="/_736.gif" alt="" /><br />
          <span>{{ t('toolbar.connecting') }}</span>
        </span>
        <span v-else class="tool-item" :title="t('toolbar.onlineTitle')" @dblclick="checkBackend">
          <img src="/_479.gif" alt="" /><br />
          <span>{{ t('toolbar.online') }}</span>
        </span>

        <span class="tool-item" :title="t('toolbar.new')" @click="placeholderAction('toolbar.new')">
          <img src="/_33.png" alt="" /><br />
          <span>{{ t('toolbar.new') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.tempSaveTitle')"
          @click="placeholderAction('toolbar.tempSave')"
        >
          <img src="/_34.png" alt="" /><br />
          <span>{{ t('toolbar.tempSave') }}</span>
        </span>
        <span class="tool-item" :title="t('toolbar.undoTitle')" @click="placeholderAction('toolbar.undo')">
          <img src="/_577.png" alt="" /><br />
          <span>{{ t('toolbar.undo') }}</span>
        </span>
        <span class="tool-item" :title="t('toolbar.redoTitle')" @click="placeholderAction('toolbar.redo')">
          <img src="/_737.png" alt="" /><br />
          <span>{{ t('toolbar.redo') }}</span>
        </span>

        <span class="tool-item mode-item">
          <span>{{ t('toolbar.mode') }}</span><br />
          <select v-model="mode" class="retro-select mode-select">
            <option v-for="opt in MODE_OPTIONS" :key="opt.value" :value="opt.value">
              {{ t(opt.labelKey) }}
            </option>
          </select>
        </span>

        <span
          class="tool-item"
          :title="t('toolbar.autoComposeTitle')"
          @click="runAutoCompose"
        >
          <img src="/_335.png" alt="" /><br />
          <span>{{ t('toolbar.autoCompose') }}</span>
        </span>

        <span class="convert-group">
          <span
            v-show="!converting"
            class="convert-button"
            :title="t('toolbar.convertAllTitle')"
            @click="convertAll"
          >
            <img src="/_310.png" alt="" /><br />
            <span>{{ t('toolbar.convertAll') }}</span>
          </span>
          <span
            v-show="converting"
            class="convert-button"
            :title="t('toolbar.cancelConvertTitle')"
            @click="cancelConvert"
          >
            <img src="/_309.png" alt="" /><br />
            <span>{{ t('toolbar.cancelConvert') }}</span>
          </span>
          <span class="auto-convert" :title="t('toolbar.autoConvertTitle')">
            <span class="small-note">{{ t('toolbar.autoConvert') }}</span><br />
            <input type="checkbox" checked />
          </span>
        </span>

        <span
          class="tool-item"
          :title="t('toolbar.arrangeTitle')"
          @click="placeholderAction('toolbar.arrange')"
        >
          <img src="/_332.png" alt="" /><br />
          <span>{{ t('toolbar.arrange') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.timbreTitle')"
          @click="placeholderAction('toolbar.timbre')"
        >
          <img src="/_781.png" alt="" /><br />
          <span>{{ t('toolbar.timbre') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.beatTitle')"
          @click="placeholderAction('toolbar.beatTitle')"
        >
          <img src="/_525.png" alt="" /><br />
          <span>{{ t('toolbar.beat') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.importAudioTitle')"
          @click="placeholderAction('toolbar.importAudio')"
        >
          <img src="/_490.png" alt="" /><br />
          <span>{{ t('toolbar.importAudio') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.dictionaryTitle')"
          @click="placeholderAction('toolbar.dictionary')"
        >
          <img src="/_370.png" alt="" /><br />
          <span>{{ t('toolbar.dictionary') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.fileInfoTitle')"
          @click="openFileInfo"
        >
          <img src="/_585.png" alt="" /><br />
          <span>{{ t('toolbar.fileInfo') }}</span>
        </span>

        <span class="tool-item background-select">
          <span>{{ t('toolbar.background') }}</span><br />
          <select v-model="background" class="retro-select bg-select">
            <option v-for="opt in BACKGROUND_OPTIONS" :key="opt.value" :value="opt.value">
              {{ t(opt.labelKey) }}
            </option>
          </select>
        </span>

        <span class="tool-item language-select">
          <span>{{ t('toolbar.language') }}</span><br />
          <select :value="locale" class="retro-select lang-select" @change="onLocaleChange">
            <option v-for="opt in localeOptions" :key="opt.code" :value="opt.code">
              {{ opt.label }}
            </option>
          </select>
        </span>

        <span class="tool-item" :title="t('toolbar.helpTitle')" @click="placeholderAction('toolbar.helpTitle')">
          <img src="/_506.png" alt="" /><br />
          <span>{{ t('toolbar.help') }}</span>
        </span>
        <span class="tool-item" :title="t('toolbar.api')" @click="placeholderAction('toolbar.api')">
          <img src="/_9.png" alt="" /><br />
          <span>{{ t('toolbar.api') }}</span>
        </span>
      </div>
    </div>

    <div class="top-spacer"></div><br />

    <div class="song-title-wrap">
      <input
        v-model="songTitle"
        class="song-title-input"
        :placeholder="t('editor.songTitlePlaceholder')"
      />
    </div>
    <br />

    <div id="_111" class="rows-list" :class="{ centered: activeRowIndex === -1 }">
      <div
        v-for="(row, idx) in rowsBefore"
        :key="row.index"
        class="row-line"
      >
        <span
          class="row-lyric"
          :class="{ 'row-playing': playingRowIndices.has(row.index) }"
          @click="selectRow(idx)"
        >
          {{ rowText(row) }}
          <template v-if="playingMarkers[row.index]">
            <img
              v-if="playingMarkers[row.index].kind === 'arrow'"
              src="/_798.png"
              class="row-play-arrow"
              :style="{ left: `${playingMarkers[row.index].percent}%` }"
              alt=""
            />
            <img
              v-else
              src="/_799.png"
              class="row-play-underline"
              :style="{ left: `${playingMarkers[row.index].percent}%` }"
              alt=""
            />
          </template>
        </span>
        <span
          v-if="rowWaiting(row)"
          class="row-waiting"
          :title="t('editor.waitingSynthesis')"
          @click.stop="cancelSynthesis"
        >
          <img src="/_607.png" alt="" />
        </span>
        <img
          src="/_480.png"
          class="row-speaker"
          :title="t('editor.playRow')"
          alt=""
          @click.stop="playRow(row)"
        />
      </div>
    </div>
    <br />

    <div v-show="showLyricsBlock" ref="lyricsBlockRef" class="lyrics-block">
      <div class="section-label lyric-label" @click="focusLyric">{{ t('editor.lyricLabel') }}</div>
      <input
        ref="lyricInput"
        v-model="activeRowLyric"
        class="lyric-input"
        :placeholder="t('editor.lyricPlaceholder')"
        @focus="onLyricFocus"
        @keydown.enter.prevent="onLyricKeydown"
        @keydown.esc.prevent="onLyricKeydown"
        @blur="onLyricBlur"
      />
      <div v-show="editingLyric" class="lyric-extra">
        <span>{{ t('editor.lyricLanguage') }}</span>
        <select v-model="language" class="retro-select">
          <option value="english">{{ t('lyricLang.english') }}</option>
          <option value="chinese">{{ t('lyricLang.chinese') }}</option>
          <option value="japanese">{{ t('lyricLang.japanese') }}</option>
          <option value="cantonese">{{ t('lyricLang.cantonese') }}</option>
        </select>
        &nbsp;&nbsp;&nbsp;
        <span class="clickable" @click="insertLyric('⌒')">{{ t('editor.insertTie') }}</span>
        &nbsp;&nbsp;&nbsp;
        <span class="clickable" @click="insertLyric(',')">{{ t('editor.insertRest') }}</span>
      </div>
      <div class="visually-hidden" aria-live="polite">{{ statusText }} {{ synthInfo }}</div>
      <br /><br />

      <template v-if="showScore">
        <div class="score-head">
          <span class="section-label">{{ t('editor.scoreLabel') }}</span>
          <img
            src="/_26.png"
            class="icon-btn"
            :title="t('editor.copyScore')"
            alt=""
            @click="placeholderAction('editor.copyScore')"
          />&nbsp;
          <img
            src="/_265.png"
            class="icon-btn"
            :title="t('editor.pasteScore')"
            alt=""
            @click="placeholderAction('editor.pasteScore')"
          />&nbsp;&nbsp;
          <img
            src="/_738.png"
            class="icon-btn"
            :title="t('editor.mark')"
            alt=""
            @click="placeholderAction('editor.mark')"
          />&nbsp;
          <img
            src="/_288.png"
            class="icon-btn flip-y"
            :title="t('editor.rowComment')"
            alt=""
            @click="placeholderAction('editor.rowComment')"
          />&nbsp;
        </div>

        <div class="score-strip">
          <div class="ruler-line">
            <svg
              class="ruler-svg"
              :width="staffWidth"
              :height="40"
              :viewBox="`0 0 ${staffWidth} 40`"
              xmlns="http://www.w3.org/2000/svg"
              version="1.1"
            >
              <template v-for="tick in rulerTicks" :key="tick.key">
                <line
                  v-if="!tick.major"
                  :x1="tick.x"
                  :y1="tick.y1"
                  :x2="tick.x"
                  :y2="tick.y2"
                  stroke="rgb(0,0,0)"
                  stroke-width="1"
                />
                <template v-else>
                  <line
                    :x1="tick.x"
                    y1="0"
                    :x2="tick.x"
                    y2="40"
                    stroke="rgb(0,0,0)"
                    stroke-width="1"
                  />
                  <text
                    :x="tick.x + 2"
                    y="0"
                    text-anchor="start"
                    dominant-baseline="text-before-edge"
                    font-size="small"
                    fill="rgb(0 0 100 / 0.3)"
                  >{{ tick.label }}</text>
                </template>
              </template>
            </svg>
            <span class="legend">
              <span>&nbsp;&nbsp;&nbsp;{{ t('editor.rulerWhole') }}&nbsp;</span><br />
              <span>&nbsp;&nbsp;&nbsp;{{ t('editor.rulerQuarter') }}&nbsp;</span>
            </span>
          </div>

          <div class="staff-line">
            <svg
              ref="staffSvgRef"
              class="score-svg"
              :width="staffWidth"
              :height="STAFF_HEIGHT"
              :viewBox="`0 0 ${staffWidth} ${STAFF_HEIGHT}`"
              xmlns="http://www.w3.org/2000/svg"
              version="1.1"
            >
              <line
                v-for="line in staffLines"
                :key="`line-${line.pitch}`"
                x1="0"
                :y1="line.y"
                :x2="staffWidth"
                :y2="line.y"
                :stroke="line.stroke"
                stroke-width="1"
              />
              <path
                v-if="pitchPath"
                :d="pitchPath"
                fill="none"
                stroke="rgb(0 0 255 / 0.6)"
                stroke-width="1"
              />
              <path
                v-if="pitchPath"
                :d="pitchPath"
                fill="none"
                stroke="rgb(0 0 0 / 0.55)"
                stroke-width="1"
              />
              <template v-for="note in staffNotes" :key="note.key">
                <g
                  class="staff-note"
                  style="cursor: ns-resize"
                  @pointerdown="startNoteDrag($event, note, 'move')"
                >
                  <rect
                    :x="note.boxX"
                    :y="note.boxY"
                    :width="note.boxW"
                    :height="note.boxH"
                    fill="rgba(255, 180, 0, 0.6)"
                    stroke="rgba(255, 180, 0, 1)"
                    stroke-width="1"
                  />
                  <text
                    :x="note.x"
                    :y="note.y"
                    text-anchor="middle"
                    dominant-baseline="middle"
                    font-size="16"
                    fill="#000000"
                  >{{ note.display }}</text>
                </g>
                <line
                  :x1="note.endX"
                  y1="0"
                  :x2="note.endX"
                  :y2="STAFF_HEIGHT"
                  stroke="rgb(0,180,0)"
                  stroke-width="1"
                />
                <rect
                  :x="note.endX - 3"
                  y="0"
                  width="6"
                  :height="STAFF_HEIGHT"
                  fill="rgba(0,0,0,0)"
                  style="cursor: ew-resize"
                  @pointerdown="startNoteDrag($event, note, 'resize')"
                />
              </template>
              <line
                v-if="playheadX !== null"
                :x1="playheadX"
                y1="0"
                :x2="playheadX"
                :y2="STAFF_HEIGHT"
                stroke="rgb(255 106 161)"
                stroke-width="3"
              />
            </svg>

            <div class="keyboard" @wheel.prevent="onPitchWheel($event)">
              <div
                class="keyboard-inner"
                :style="{ transform: `translateY(-${pitchScrollRow * STAFF_ROW_HEIGHT}px)` }"
              >
                <div
                  v-for="key in PIANO_KEYS"
                  :key="key.pitch"
                  class="piano-key"
                  :style="{ top: `${key.row * STAFF_ROW_HEIGHT}px` }"
                >
                  <span class="key-name">{{ key.name }}</span>
                  <span class="key-solfege">
                    {{ key.solfege }}<span
                      v-if="key.dots"
                      :class="key.dotsBelow ? 'key-dots dots-below' : 'key-dots dots-above'"
                    >{{ '•'.repeat(key.dots) }}</span>
                  </span>
                  <span v-if="key.hasBlackBelow" class="black-key"></span>
                </div>
              </div>
            </div>

            <div class="staff-scrollbar" @pointerdown="startStaffScrollDrag">
              <img src="/_279.png" class="scrollbar-cap" draggable="false" alt="" />
              <img src="/_278.png" class="scrollbar-track" draggable="false" alt="" />
              <img src="/_277.png" class="scrollbar-cap" draggable="false" alt="" />
              <img
                src="/_280.png"
                class="scrollbar-thumb"
                draggable="false"
                :style="{ top: `${staffScrollThumbTop}px`, height: `${SCROLL_THUMB_HEIGHT}px` }"
                alt=""
              />
            </div>
          </div>

          <div class="technique-line">
            <svg
              class="technique-svg"
              :width="staffWidth"
              :height="techniqueHeight"
              :viewBox="`0 0 ${staffWidth} ${techniqueHeight}`"
              :style="{ height: `${techniqueHeight}px` }"
              xmlns="http://www.w3.org/2000/svg"
              version="1.1"
            >
              <line
                v-if="techniqueView !== 'waveform'"
                x1="0"
                :y1="techniqueHeight / 2"
                :x2="staffWidth"
                :y2="techniqueHeight / 2"
                stroke="rgb(100,100,100)"
                stroke-width="1"
              />
              <path
                v-if="techniqueView === 'waveform' && techniqueWaveformPath"
                :d="techniqueWaveformPath"
                fill="none"
                stroke="rgba(0,25,100,0.5)"
                stroke-width="1"
              />
              <template v-if="techniqueView !== 'waveform'">
                <path
                  v-for="(d, i) in techniqueGuidePaths"
                  :key="`guide-${i}`"
                  :d="d"
                  fill="none"
                  stroke="rgba(144, 65, 45, 0.07)"
                  stroke-width="1"
                />
              </template>
              <path
                v-for="curve in techniqueEventPaths"
                :key="curve.key"
                :d="curve.d"
                :fill="curve.fill"
                :stroke="curve.stroke"
                stroke-width="1"
              />
              <circle
                v-for="handle in techniqueHandles"
                :key="handle.key"
                :cx="handle.cx"
                :cy="handle.cy"
                r="3"
                fill="rgba(180,20,0,0.1)"
                stroke="rgb(180,20,0)"
                stroke-width="1"
                :style="{
                  cursor: handle.kind === 'start' || handle.kind === 'end' ? 'ew-resize' : 'move',
                }"
                @pointerdown="startTechniqueHandleDrag($event, handle)"
              />
              <rect
                v-for="control in techniqueControls"
                :key="control.key"
                :x="control.x - 4"
                :y="control.y - 4"
                width="8"
                height="8"
                :fill="rgbAlpha(control.color, 0.1)"
                :stroke="rgbAlpha(control.color, 1)"
                stroke-width="1"
                :style="{ cursor: control.cursor }"
                @pointerdown="startTechniqueControlDrag($event, control)"
              />
            </svg>
            <div class="tech-height-control" :style="{ height: `${techniqueHeight}px` }">
              <div
                class="tech-mini-scroll"
                :style="{ height: `${techniqueHeight}px` }"
                @pointerdown="startTechResize"
              >
                <img src="/_279.png" class="mini-cap" draggable="false" alt="" />
                <img
                  src="/_278.png"
                  class="mini-track"
                  draggable="false"
                  :style="{ height: `${techMiniTrackHeight}px` }"
                  alt=""
                />
                <img src="/_277.png" class="mini-cap" draggable="false" alt="" />
                <img
                  src="/_280.png"
                  class="mini-thumb"
                  draggable="false"
                  :style="{ top: `${techThumbTop}px`, height: `${TECH_THUMB_HEIGHT}px` }"
                  alt=""
                />
              </div>
              <span class="tech-height-label">{{ t('editor.techniqueHeight') }}</span>
            </div>
          </div>
        </div>

        <div class="technique-toolbar">
          <span class="tech-mode-group">
            <span class="tech-mode-row">
              <img src="/_592.png" alt="" />
              <input v-model="techniqueView" type="radio" value="techniques" name="technique_view" />
              <span>{{ t('editor.showTechniques') }}</span>
            </span>
            <span class="tech-mode-row">
              <img src="/_593.png" alt="" />
              <input v-model="techniqueView" type="radio" value="waveform" name="technique_view" />
              <span>{{ t('editor.showWaveform') }}</span>
            </span>
          </span>
          <span v-for="tech in TECHNIQUE_ITEMS" :key="tech.key" class="technique-item">
            <span class="technique-drag" @pointerdown="startTechniqueCreateDrag($event, tech.key)">
              <img :src="tech.icon" alt="" /><br />
              <span>{{ t(tech.labelKey) }}</span>
            </span><br />
            <input v-model="techniqueView" type="radio" :value="tech.key" name="technique_view" />
            <span class="only-show">{{ t('editor.onlyShow') }}</span>
          </span>
          <template v-if="activeRow?.pureMusic">
            <span v-for="n in 4" :key="n" class="sub-instrument">
              <span class="sub-instrument-title">
                {{ t('editor.pureMusicSubInstrument') }}{{ n }}
              </span>
              <span class="sub-instrument-row">
                <select class="retro-select sub-instrument-select">
                  <option value="">{{ t('editor.notUse') }}</option>
                </select>
                <span class="sub-instrument-audition">{{ t('editor.audition') }}</span>
              </span>
            </span>
          </template>
        </div>

        <div v-if="activeRow" class="row-params">
          <span class="row-params-col convert-col">
            <span
              v-if="activeRowConverted"
              class="row-params-action"
              :title="t('editor.playRow')"
              @click="toggleActiveRowPlay"
            >
              <img :src="activeRowPlaying ? '/_298.png' : '/_480.png'" alt="" /><br />
              <span>{{ activeRowPlaying ? t('toolbar.stop') : t('toolbar.play') }}</span>
            </span>
            <span
              v-else-if="activeRowWaiting"
              class="row-params-action"
              :title="t('editor.waitingSynthesis')"
              @click.stop="cancelSynthesis"
            >
              <img src="/_607.png" alt="" /><br />
              <span>{{ t('editor.waitingConvert') }}</span>
            </span>
            <span v-else class="row-params-action" @click="convertRow(activeRow)">
              <img src="/_488.png" alt="" /><br />
              <span>{{ t('editor.convertRow') }}</span>
            </span>
          </span>

          <span class="row-params-col key-col">
            <label class="param-line">
              <input type="checkbox" checked /> {{ t('editor.auto') }}
            </label>
            <select class="retro-select key-select">
              <option>∮ 1=C4</option>
            </select>
            <span class="param-line">
              <span>{{ t('editor.keySignature') }}</span>
              <img src="/_308.png" class="copy-all" :title="t('editor.copyToAll')" alt="" />
            </span>
          </span>

          <span class="row-params-col bpm-col">
            <span class="bpm-value">{{ Math.round(activeRow.bpm) }}</span>
            <input
              class="retro-range"
              type="range"
              min="40"
              max="200"
              :value="Math.round(activeRow.bpm)"
            /><br />
            <span class="param-line">
              <span>{{ t('editor.beatsPerMinute') }}</span>
              <img src="/_308.png" class="copy-all" :title="t('editor.copyToAll')" alt="" />
            </span>
          </span>

          <span v-if="activeRow.pureMusic" class="row-params-col instrument-col">
            <span class="param-label">{{ t('editor.pureMusicInstrument') }}</span><br />
            <span class="param-line">
              <select class="retro-select instrument-select">
                <option :value="activeRow.instrument">
                  {{ activeRow.instrument || t('editor.notUse') }}
                </option>
              </select>
              <span class="param-action">{{ t('editor.audition') }}</span>
            </span>
          </span>

          <span class="row-params-col volumes-col">
            <span class="volume-line">
              <span>{{ activeRow.pureMusic ? t('editor.mainMelodyVolume') : t('editor.vocalVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" value="0.8" />
              <span>{{ t('editor.beatMelodyVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" value="0.8" />
            </span>
            <span class="volume-line">
              <span>{{ t('editor.arrangeVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" value="0.8" />
              <span>{{ t('editor.beatDrumVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" value="0.8" />
            </span>
          </span>

          <span class="row-params-col toggles-col">
            <label class="param-toggle">
              <input type="checkbox" />
              <span>{{ t('editor.rap') }}</span>
            </label>
            <label class="param-toggle">
              <input type="checkbox" :checked="activeRow.pureMusic" />
              <span>{{ t('editor.pureMusicLabel') }}</span>
            </label>
            <label class="param-toggle">
              <input type="checkbox" />
              <span>{{ t('editor.pureReading') }}</span>
            </label>
          </span>

          <span v-if="activeRow.pureMusic" class="row-params-col beat-col">
            <span class="param-line">
              <span>{{ t('editor.beatMethod') }}</span>
              <select class="retro-select beat-method-select">
                <option>{{ activeRow.beatMethod || '—' }}</option>
              </select>
            </span>
            <span class="param-line">
              <span>{{ t('editor.beatLink') }}</span>
              <select class="retro-select beat-link-select">
                <option>{{ t('editor.auto') }}</option>
                <option>{{ t('editor.beatRestart') }}</option>
                <option>{{ t('editor.beatContinue') }}</option>
              </select>
            </span>
            <span class="param-label">{{ t('editor.beatSection') }}</span>
          </span>

          <span v-if="!activeRow.pureMusic" class="row-params-col vocal-col">
            <span class="param-line">
              <span>{{ t('editor.role') }}</span>
              <select class="retro-select role-select">
                <option>{{ activeRow.role || '—' }}</option>
              </select>
              <img src="/_308.png" class="copy-all" :title="t('editor.copyToAll')" alt="" />
            </span>
            <label class="param-toggle">
              <input type="checkbox" />
              <span>{{ t('editor.consonantAdvance') }}</span>
            </label>
            <span class="param-line">
              <span>{{ t('editor.clearRelativeVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" value="0.5" />
            </span>
          </span>

          <span class="row-params-col follower-col">
            <label class="param-toggle">
              <input
                type="checkbox"
                :checked="activeRow.followPrevious"
                @change="onFollowChange"
              />
              <span>{{ t('editor.followPrevious') }}</span>
            </label>
          </span>

          <span class="row-params-col wet-col">
            <span class="param-line">
              <span>{{ activeRow.pureMusic ? t('editor.arrangeWet') : t('editor.vocalFilterWet') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" value="0.5" />
            </span>
            <template v-if="activeRow.pureMusic">
              <span class="param-line">
                <span>{{ t('editor.beatMelodyWet') }}</span>
                <input class="retro-range" type="range" min="0" max="1" step="0.01" value="0.5" />
              </span>
              <span class="param-line">
                <span>{{ t('editor.beatDrumWet') }}</span>
                <input class="retro-range" type="range" min="0" max="1" step="0.01" value="0.5" />
              </span>
            </template>
            <template v-else>
              <span class="param-line">
                <span>{{ t('editor.vocalFilterData') }}</span>
                <img src="/_509.png" class="row-filter-icon" alt="" />
              </span>
            </template>
          </span>
        </div>

        <div v-if="rows.length > 0" class="row-actions">
          <span class="row-action" :title="t('editor.copyRowTitle')" @click="copyRow">
            <img src="/_26.png" alt="" /><br />
            <span>{{ t('editor.copyRow') }}</span>
          </span>
          <span class="row-action" :title="t('editor.pasteRowTitle')" @click="pasteRow">
            <img src="/_265.png" alt="" /><br />
            <span>{{ t('editor.pasteRow') }}</span>
          </span>
          <span class="row-action" :title="t('editor.deleteRowTitle')" @click="deleteRow">
            <img src="/_28.png" alt="" /><br />
            <span>{{ t('editor.deleteRow') }}</span>
          </span>
          <span class="row-action" :title="t('editor.insertRowTitle')" @click="insertRow">
            <img src="/_258.png" alt="" /><br />
            <span>{{ t('editor.insertRow') }}</span>
          </span>
          <span class="row-action" @click="collapseRow">
            <img src="/_35.png" alt="" /><br />
            <span>{{ t('editor.collapseRow') }}</span>
          </span>
        </div>
      </template>
    </div>

    <div id="_248" class="rows-list rows-after">
      <div
        v-for="(row, idx) in rowsAfter"
        :key="row.index"
        class="row-line"
      >
        <span
          class="row-lyric"
          :class="{ 'row-playing': playingRowIndices.has(row.index) }"
          @click="selectRow(activeRowIndex + 1 + idx)"
        >
          {{ rowText(row) }}
          <template v-if="playingMarkers[row.index]">
            <img
              v-if="playingMarkers[row.index].kind === 'arrow'"
              src="/_798.png"
              class="row-play-arrow"
              :style="{ left: `${playingMarkers[row.index].percent}%` }"
              alt=""
            />
            <img
              v-else
              src="/_799.png"
              class="row-play-underline"
              :style="{ left: `${playingMarkers[row.index].percent}%` }"
              alt=""
            />
          </template>
        </span>
        <span
          v-if="rowWaiting(row)"
          class="row-waiting"
          :title="t('editor.waitingSynthesis')"
          @click.stop="cancelSynthesis"
        >
          <img src="/_607.png" alt="" />
        </span>
        <img
          src="/_480.png"
          class="row-speaker"
          :title="t('editor.playRow')"
          alt=""
          @click.stop="playRow(row)"
        />
      </div>
    </div>

    <div v-if="isPlaying" class="playback-bar">
      <div class="playback-lines">
        <div v-for="item in karaokeRows" :key="item.row.index" class="playback-line">
          <span class="karaoke-base">{{ rowText(item.row) }}</span>
          <span
            class="karaoke-fill"
            :style="{ width: `${item.progress * 100}%`, color: rowPlaybackColor(item.row.index) }"
          >{{ rowText(item.row) }}</span>
        </div>
        <div v-if="karaokeRows.length === 0" class="playback-line playback-empty">&nbsp;</div>
      </div>
    </div>

    <div v-if="fileInfoOpen" class="file-info-overlay">
      <img class="file-info-bg" src="/_589.jpg" alt="" />
      <div class="file-info-top">
        <label class="file-info-back" :title="t('fileInfo.back')" @click="closeFileInfo">
          <img src="/_735.png" alt="" /><br />
          <span>{{ t('fileInfo.back') }}</span>
        </label>
      </div>
      <div class="file-info-content">
        <div class="file-info-title">{{ t('fileInfo.title') }}</div>
        <br />
        <div>{{ t('fileInfo.author') }}</div>
        <input v-model="fileAuthor" type="text" :placeholder="t('fileInfo.authorPlaceholder')" />
        <br />
        <div>{{ t('fileInfo.organization') }}</div>
        <input v-model="fileOrganization" type="text" :placeholder="t('fileInfo.orgPlaceholder')" />
        <br />
        <div>{{ t('fileInfo.description') }}</div>
      </div>
      <div class="file-info-textarea-wrap">
        <textarea
          v-model="fileDescription"
          class="file-info-textarea"
          :placeholder="t('fileInfo.descPlaceholder')"
        ></textarea>
      </div>
    </div>

    <div v-if="!welcomeDismissed" class="welcome-overlay">
      <img
        class="welcome-bg"
        :src="welcomeError ? '/_12/_13_5.jpg' : '/_12/_13_3.jpg'"
        alt=""
      />
      <div class="welcome-center">
        <span class="welcome-card">
          <div class="welcome-title">
            {{ welcomeError ? t('welcome.errorTitle') : t('welcome.title') }}
          </div>
          <div v-if="!welcomeError" class="welcome-progress">
            <div class="welcome-progress-bg"></div>
            <img class="welcome-progress-left" src="/_269.png" :style="progressBarStyle.left" alt="" />
            <img class="welcome-progress-mid" src="/_268.png" :style="progressBarStyle.mid" alt="" />
            <img class="welcome-progress-right" src="/_270.png" :style="progressBarStyle.right" alt="" />
          </div>
          <div class="welcome-message">
            {{ welcomeError ? welcomeErrorMessage : t('welcome.loading') }}
          </div>
          <input
            v-if="welcomeError"
            type="button"
            :value="t('welcome.confirm')"
            @click="dismissWelcome"
          />
        </span>
      </div>
      <div v-if="!welcomeError" class="welcome-copyright">{{ t('welcome.copyright') }}</div>
    </div>

    <div v-if="panel" class="welcome-overlay message-overlay">
      <img class="welcome-bg" src="/_12/_13_5.jpg" alt="" />
      <div class="welcome-center">
        <span class="welcome-card">
          <div class="welcome-title">{{ panel.title }}</div>
          <div class="welcome-message">{{ panel.body }}</div>
          <input type="button" :value="t('welcome.confirm')" @click="closePanel" />
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.legacy-shell {
  position: relative;
  width: 100%;
  box-sizing: border-box;
  padding-bottom: 150px;
}

.background-dim {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: -2;
  pointer-events: none;
}

.toolbar-wrap {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  text-align: right;
  z-index: 10000;
  pointer-events: none;
}

.toolbar {
  display: inline-block;
  min-height: 75px;
  box-sizing: border-box;
  white-space: nowrap;
  border-width: 2px;
  border-style: outset;
  border-radius: 10px;
  backdrop-filter: blur(10px);
  padding: 5px;
  pointer-events: auto;
  text-align: left;
}

.hidden-file {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(1px, 1px, 1px, 1px);
}

.tool-item {
  display: inline-block;
  vertical-align: top;
  cursor: pointer;
  text-align: center;
  user-select: none;
  line-height: 1.25;
}

.toolbar > .tool-item {
  margin-right: 6px;
}

.tool-item img {
  width: 32px;
  height: 32px;
}

.play-item {
  position: relative;
  width: 61px;
  text-align: left;
}

.play-button {
  display: inline-block;
  width: 32px;
  cursor: pointer;
  text-align: center;
}

.expand-box {
  position: absolute;
  left: 38px;
  top: -8px;
  text-align: center;
  white-space: nowrap;
  cursor: default;
}

.expand-label {
  font-size: smaller;
}

.download-wrap {
  position: relative;
}

.download-menu {
  position: absolute;
  top: 52px;
  left: -40px;
  display: inline-block;
  text-align: left;
  background-color: rgba(255, 255, 255, 0.75);
  border-style: outset;
  border-width: 1px;
  padding: 5px;
  z-index: 1000000;
  white-space: nowrap;
}

.download-row {
  display: block;
  cursor: pointer;
  border-top-style: outset;
  border-top-width: 1px;
  border-bottom-style: outset;
  border-bottom-width: 1px;
  padding: 1px 4px;
}

.download-row:hover {
  background-color: aquamarine;
}

.download-row img {
  width: 21px;
  height: 21px;
  vertical-align: middle;
}

.retro-select {
  font-size: 13.3333px;
}

.mode-select {
  width: 170px;
  margin-top: 2px;
  font-size: 16px;
}

.convert-group {
  display: inline-block;
  vertical-align: top;
  width: 68px;
  position: relative;
  margin-right: 6px;
  text-align: center;
}

.convert-button {
  display: inline-block;
  cursor: pointer;
  text-align: center;
}

.convert-button img {
  position: relative;
  left: -5px;
  width: 32px;
  height: 32px;
}

.auto-convert {
  position: absolute;
  left: 52px;
  top: -10px;
  text-align: center;
}

.auto-convert input {
  margin-top: 4px;
}

.small-note {
  font-size: smaller;
  color: brown;
}

.background-select,
.language-select {
  vertical-align: top;
  text-align: center;
}

.bg-select {
  width: 84px;
  margin-top: 2px;
}

.lang-select {
  width: 96px;
  margin-top: 2px;
}

.top-spacer {
  display: inline-block;
  height: 65px;
}

.song-title-wrap {
  text-align: center;
}

.song-title-input {
  font-weight: bold;
  font-size: x-large;
  text-align: center;
  width: 100%;
  border: 0;
  background-color: rgb(0 0 0 / 0);
}

.section-label {
  font-weight: bold;
  font-size: large;
}

.rows-list {
  font-size: 18px;
}

.rows-list.centered {
  text-align: center;
}

.rows-after {
  margin-top: 16px;
}

.row-line {
  line-height: normal;
}

.row-lyric {
  position: relative;
  display: inline-block;
  cursor: pointer;
  color: inherit;
}

.row-lyric.row-playing {
  background-color: rgba(255, 117, 226, 0.4);
}

.row-play-arrow {
  position: absolute;
  top: -34px;
  width: 30px;
  height: 34px;
  transform: translateX(-50%);
  pointer-events: none;
  z-index: 2;
}

.row-play-underline {
  position: absolute;
  top: 100%;
  margin-top: 1px;
  width: 18px;
  height: 6px;
  transform: translateX(-50%);
  pointer-events: none;
  z-index: 2;
}

.row-waiting {
  display: inline-block;
  margin-left: 4px;
  vertical-align: middle;
  cursor: pointer;
  line-height: 1;
}

.row-waiting img {
  width: 16px;
  height: 16px;
}

.row-speaker {
  width: 16px;
  height: 16px;
  margin-left: 4px;
  vertical-align: middle;
  cursor: pointer;
}

.legacy-shell .toolbar {
  font-size: 15px;
}

.legacy-shell.locale-zh-TW .toolbar {
  font-size: 15px;
}

.legacy-shell.locale-en-US .toolbar {
  font-size: 11px;
}

.legacy-shell.locale-ja-JP .toolbar {
  font-size: 10px;
}

.legacy-shell.locale-ko-KR .toolbar {
  font-size: 11px;
}

.lyric-label {
  display: block;
  cursor: pointer;
}

.score-head .section-label {
  display: inline-block;
  cursor: pointer;
}

.lyric-input {
  width: 100%;
  height: 23px;
  font-size: large;
  border: 0;
  background-color: rgb(0 0 0 / 0);
  box-sizing: border-box;
}

.lyric-extra {
  font-size: 14px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.clickable {
  cursor: pointer;
}

.score-head {
  white-space: nowrap;
}

.icon-btn {
  width: 20px;
  height: 20px;
  cursor: pointer;
  vertical-align: middle;
}

.flip-y {
  transform: rotate(180deg);
}

.score-strip {
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
}

.ruler-line,
.staff-line,
.technique-line {
  display: flex;
  align-items: flex-start;
  width: max-content;
  white-space: nowrap;
}

.ruler-svg {
  flex: none;
  background-color: rgb(0 0 0 / 0.1);
  display: block;
}

.legend {
  background-color: rgb(0 0 0 / 0.1);
  display: inline-block;
  text-align: center;
  white-space: nowrap;
  padding: 4px 4px 0 4px;
  box-sizing: border-box;
  line-height: 1.3;
}

.score-svg {
  flex: none;
  background-color: rgb(0 0 255 / 0.03);
  display: block;
}

.keyboard {
  position: relative;
  width: 130px;
  height: 393px;
  flex: none;
  font-size: 0;
  overflow: hidden;
  background-color: rgba(0, 0, 0, 0.03);
}

.keyboard-inner {
  position: relative;
  width: 130px;
  height: 1456px;
  will-change: transform;
}

.piano-key {
  position: absolute;
  left: 5px;
  display: block;
  width: 120px;
  height: 28px;
  box-sizing: border-box;
  border-style: outset;
  border-width: 3px;
  border-color: rgb(250 250 250);
  background-color: rgb(215 215 215);
  font-size: 0;
  line-height: 22px;
  white-space: nowrap;
}

.key-name {
  font-size: 18px;
  padding-left: 4px;
}

.key-solfege {
  font-size: 15px;
  margin-left: 14px;
  position: relative;
  top: 1px;
}

.key-dots {
  font-size: 12px;
  margin-left: 1px;
}

.dots-above {
  vertical-align: super;
}

.dots-below {
  vertical-align: sub;
}

.black-key {
  position: absolute;
  right: 1px;
  bottom: -8px;
  width: 48px;
  height: 14px;
  box-sizing: border-box;
  background-color: rgb(45, 45, 45);
  border: 2px outset rgb(110, 110, 110);
  z-index: 2;
}

.staff-scrollbar {
  position: relative;
  width: 20px;
  height: 393px;
  flex: none;
  overflow: hidden;
  cursor: ns-resize;
  touch-action: none;
  user-select: none;
}

.staff-scrollbar img {
  display: block;
  width: 20px;
}

.scrollbar-cap {
  height: 20px;
}

.scrollbar-track {
  height: 353px;
}

.scrollbar-thumb {
  position: absolute;
  left: 0;
  width: 25px;
  min-height: 34px;
  opacity: 0.5;
}

.technique-svg {
  flex: none;
  background-color: rgb(100 0 100 / 0.05);
  display: block;
}

.tech-height-control {
  display: inline-flex;
  align-items: flex-start;
  background-color: rgb(100 0 100 / 0.05);
}

.tech-mini-scroll {
  position: relative;
  width: 20px;
  flex: none;
  overflow: hidden;
  cursor: ns-resize;
  touch-action: none;
  user-select: none;
}

.tech-mini-scroll img {
  display: block;
  width: 20px;
}

.mini-cap {
  height: 20px;
}

.mini-thumb {
  position: absolute;
  left: 0;
  top: 0;
  width: 20px;
  opacity: 0.8;
  pointer-events: none;
}

.tech-height-label {
  writing-mode: vertical-rl;
  font-size: small;
  padding: 4px 2px;
  white-space: nowrap;
}

.technique-toolbar {
  display: block;
  background-color: rgb(100 0 100 / 0.07);
  padding: 4px 8px;
  width: 100%;
  box-sizing: border-box;
  overflow-x: auto;
  white-space: nowrap;
}

.tech-mode-group {
  display: inline-block;
  vertical-align: top;
  margin-right: 6px;
}

.tech-mode-row {
  display: block;
  line-height: 1.25;
  white-space: nowrap;
}

.tech-mode-row img {
  width: 27px;
  height: 27px;
  vertical-align: middle;
}

.technique-item {
  display: inline-block;
  vertical-align: top;
  text-align: center;
  font-size: 16px;
  margin-right: 4px;
}

.technique-drag {
  display: inline-block;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.technique-drag img {
  width: 32px;
  height: 32px;
  vertical-align: middle;
}

.only-show {
  font-size: x-small;
}

.sub-instrument {
  display: inline-block;
  vertical-align: top;
  width: 250px;
  text-align: center;
  padding-top: 14px;
  white-space: nowrap;
}

.sub-instrument-title {
  display: block;
  font-size: 15px;
  line-height: 1.2;
}

.sub-instrument-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  margin-top: 6px;
}

.sub-instrument-select {
  width: 180px;
}

.sub-instrument-audition,
.param-action {
  cursor: pointer;
  font-size: 13px;
  padding: 0 4px;
  border: 1px outset #cccccc;
  background-color: rgba(255, 255, 255, 0.45);
  white-space: nowrap;
}

.row-params {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 6px 12px;
  padding: 5px 0;
  width: 100%;
  box-sizing: border-box;
  font-size: 14px;
}

.row-params-col {
  display: inline-flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  text-align: center;
}

.row-params-action {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  width: 80px;
}

.row-params-action img {
  width: 32px;
  height: 32px;
}

.param-line {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.param-label {
  font-size: 14px;
}

.copy-all {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.retro-range {
  width: 96px;
  height: 16px;
  margin: 0;
  accent-color: #6fae2e;
  vertical-align: middle;
}

.key-select {
  width: 68px;
}

.bpm-value {
  font-size: x-large;
  line-height: 1;
}

.volume-line {
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.volumes-col {
  gap: 6px;
}

.toggles-col {
  flex-direction: row;
  align-items: center;
  gap: 10px;
}

.param-toggle {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  white-space: nowrap;
}

.param-toggle input {
  width: 16px;
  height: 16px;
}

.beat-method-select,
.beat-link-select,
.role-select {
  width: 68px;
}

.instrument-select {
  width: 150px;
}

.wet-col {
  align-items: flex-start;
  gap: 3px;
}

.row-filter-icon {
  width: 32px;
  height: 32px;
  cursor: pointer;
}

.row-actions {
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 2px;
  text-align: right;
  padding-top: 5px;
  padding-bottom: 5px;
}

.row-action {
  display: inline-block;
  cursor: pointer;
  width: 60px;
  text-align: center;
}

.row-action img {
  width: 32px;
  height: 32px;
}

.playback-bar {
  position: fixed;
  left: 0;
  bottom: 0;
  width: 100%;
  height: 100px;
  box-sizing: border-box;
  border-width: 2px;
  border-style: outset;
  border-radius: 10px;
  backdrop-filter: blur(10px);
  white-space: nowrap;
  text-align: center;
  z-index: 10001;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.playback-lines {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 100%;
}

.playback-line {
  position: relative;
  display: inline-block;
  font-size: xx-large;
  line-height: 1.25;
  white-space: nowrap;
}

.karaoke-base {
  color: gray;
}

.karaoke-fill {
  position: absolute;
  left: 0;
  top: 0;
  overflow: hidden;
  white-space: nowrap;
  text-shadow: rgb(50 50 50) 0 0 3px;
}

.playback-empty {
  min-width: 45px;
}

.welcome-overlay {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: 15000000;
}

.message-overlay {
  z-index: 20000000;
}

.welcome-bg {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  opacity: 0.6;
}

.welcome-center {
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.welcome-card {
  display: inline-block;
  border-style: outset;
  background-color: rgb(200 200 200 / 0.35);
  border-width: 2px;
  padding: 40px;
}

.welcome-title {
  font-size: xx-large;
}

.welcome-progress {
  display: inline-block;
  position: relative;
  width: 400px;
  height: 30px;
}

.welcome-progress-bg {
  position: absolute;
  left: 0;
  top: 0;
  width: 400px;
  height: 30px;
  border-style: inset;
  border-width: 2px;
  box-sizing: border-box;
}

.welcome-progress-left {
  position: absolute;
  left: 3px;
  top: 4px;
  height: 27px;
  width: 10px;
}

.welcome-progress-mid {
  position: absolute;
  left: 13px;
  top: 4px;
  height: 27px;
  width: 1px;
}

.welcome-progress-right {
  position: absolute;
  left: 23px;
  top: 4px;
  height: 27px;
  width: 10px;
}

.welcome-message {
  font-size: xx-large;
  white-space: pre-wrap;
}

.welcome-copyright {
  position: fixed;
  left: 0;
  bottom: 10px;
  width: 100%;
  text-align: right;
  padding-right: 20px;
  box-sizing: border-box;
}

.file-info-overlay {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: 10000006;
  overflow: auto;
}

.file-info-bg {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}

.file-info-top {
  width: 100%;
  text-align: right;
}

.file-info-back {
  display: inline-block;
  cursor: pointer;
  text-align: center;
  position: fixed;
  top: 0;
  right: 48px;
  z-index: 2;
}

.file-info-back img {
  width: 32px;
  height: 32px;
}

.file-info-content {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 1;
  width: 100%;
}

.file-info-title {
  font-size: xx-large;
  text-align: center;
}

.file-info-content input {
  background-color: rgb(0 0 0 / 0);
  border-style: inset;
  border-width: 1px;
  font-size: large;
  width: 400px;
}

.file-info-content input::placeholder,
.file-info-textarea::placeholder {
  color: inherit;
  opacity: 1;
}

.file-info-textarea-wrap {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: 0 solid rgba(0, 0, 0, 0);
  border-top-width: 201px;
  z-index: 0;
}

.file-info-textarea {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  background-color: rgb(0 0 0 / 0);
  border-style: inset;
  border-width: 1px;
  font-size: x-large;
  resize: none;
  z-index: 1000;
}

@media (max-width: 1200px) {
  .toolbar {
    white-space: normal;
    max-width: calc(100vw - 8px);
  }
}
</style>
