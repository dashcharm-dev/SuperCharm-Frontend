<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { locale, localeOptions, setLocale, t } from './i18n';
import type { Locale, MessageKey } from './i18n';
import './core/plugins';
import { audioUrl, decodeGlobalAudio, mixGlobalAudio, normalizeAudio, type GlobalLane } from './core/globalAudio';
import { requestBackendSynthesis, requestHealth, requestMidiSynthesis } from './bridge/api';
import { editableStages, parseDscText } from './core/dsc';
import { buildMidiFile } from './core/midiExport';
import { buildSimplifiedProject } from './core/simpleExport';
import { buildUfdata } from './core/ufdata';
import { isBand, isDraftBand } from './core/timbreGrab';
import ThemeSwitch from './ThemeSwitch.vue';
import TimbreGrab from './TimbreGrab.vue';
import { createThicknessData, readThickness } from './core/thickness';
import { clearTemporary, readTemporary, saveTemporary } from './core/tempProject';
import ToneCurves from './ToneCurves.vue';
import CurvePlot from './CurvePlot.vue';
import { valueEye, composeDraft, saveComposeDraft, autoComposeProject, getEyePresets, getPotentialPresets } from './core/autocompose';
import type { EyeAuxConfig, EyeConfig, EyeSegmentConfig } from './core/autocompose';
import { DEFAULT_BEAT_CONFIG } from './core/defaultBeatConfig';
import { createDefaultTimbre } from './core/defaultTimbre';
import { createBlankProject, createBlankRow } from './core/lyrics';
import { getActiveG2PEngine } from './core/g2p/registry';
import {
  getActiveSynthesisBackend,
  getSynthesisBackend,
} from './core/backends/registry';
import type { BackendPlan } from './core/backends/types';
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
  viewYToPitchExact,
} from './core/rows';
import type { RowMarkerView, RowNoteView, RowTechniqueView, RowView } from './core/rows';
import { instruments } from './core/instruments';
import { mixInstrumentRow, parseInstrumentSlots } from './core/midi';
import { decodeWavPcm16, encodeWavPcm16 } from './core/wav';
import { applyAmplitudeEnvelope, applyEcho, softLimitSample } from './core/exportChain';
import { ProjectHistory } from './core/projectHistory';
import { readScoreNotesClipboard, writeScoreNotesClipboard } from './core/noteClipboard';
import type { PhonemizerData, InstrumentRowPlan } from './core/types';

interface PanelState {
  title: string;
  body: string;
}

type ToolPanelKind = 'arrange' | 'timbre' | 'beat' | 'importAudio' | 'dictionary' | 'autocompose';

interface AutoComposeEyeModel {
  名称: string;
  注释: string;
  眼睛数组: Array<Record<string, unknown>>;
  辅助数组: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

const HarmonicEditor = defineAsyncComponent(() => import('./HarmonicEditor.vue'));
const ComposeSteps = defineAsyncComponent(() => import('./ComposeSteps.vue'));

const composeMenu = [
  ['eyes', 329, 'tool.autoComposeEditEyes'],
  ['paragraphs', 313, 'tool.paragraphs'],
  ['potentials', 322, 'tool.autoComposePotential'],
  ['lengths', 318, 'tool.lengths'],
  ['mapping', 315, 'tool.mapping'],
  ['pauses', 327, 'tool.pauses'],
  ['beats', 336, 'tool.beats'],
  ['middle', 314, 'tool.middle'],
  ['ending', 317, 'tool.ending'],
  ['compose', 335, 'toolbar.autoCompose'],
] as const;

type ComposeStep = (typeof composeMenu)[number][0];

interface AutoComposePanelState {
  eyes: AutoComposeEyeModel[];
  potentials: Array<Record<string, unknown>>;
  selectedEye: number;
  selectedSegment: number;
  selectedPotential: number;
  tab: ComposeStep | null;
  lines: ReturnType<typeof composeDraft>;
}

interface BeatToken {
  key: string;
  kind: 'syllable' | 'separator';
  text: string;
  noteIndex?: number;
  title?: string;
  background?: string;
  clickable?: boolean;
  marked?: boolean;
}

interface EyeThumbnail {
  points: string;
  anchors: Array<{ x: number; y: number }>;
}

interface ArrangeSlotModel {
  instrumentId: string;
  red: number;
  green: number;
  blue: number;
}

interface ArrangeNoteModel {
  instrumentIndex: number;
  pitch: number;
  startTimeKey: number;
  duration: number;
  strength: number;
}

interface ArrangeTrackModel {
  musicSheetType: string;
  echoInstrument: string;
  echoVolume: number;
  name: string;
  note: string;
  color: string;
  typeName: string;
  align: string;
  userDefine: {
    slots: ArrangeSlotModel[];
    volume: number;
    alignPoint: number;
    notes: ArrangeNoteModel[];
  };
}

interface BeatNoteModel {
  乐器名称: string;
  开始时间: number;
  持续时间: number;
  音高: number;
  力度: number;
  技巧数组: unknown[];
  滤波单位是基频倍数不是绝对频率: boolean;
  滤波: Record<string, unknown>;
}

interface BeatPatternModel {
  签名: string;
  名称: string;
  注释: string;
  颜色: string;
  开始: BeatNoteModel[];
  开始长度: number;
  音符数组: BeatNoteModel[];
  [key: string]: unknown;
}

interface BeatPanelState {
  data: Record<string, unknown>;
  selectedPattern: number;
  selectedSection: 'intro' | 'loop';
}

interface TimbrePanelState {
  list: Record<string, unknown>[];
  selected: number;
  opacity: number;
  whitening: number;
}

interface ArrangePanelState {
  tracks: ArrangeTrackModel[];
  selected: number;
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

interface StaffMarker {
  key: string;
  markerIndex: number;
  x: number;
  y: number;
  href: string;
  opacity: number;
  cursor: string;
  offscreen: boolean;
  filter: string;
  title: string;
}

interface TransitionHandleView {
  key: string;
  noteIndex: number;
  side: 'left' | 'right';
  x: number;
  y: number;
}

interface MarkerEditorState {
  rowIndex: number;
  markerIndex: number;
  left: number;
  top: number;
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

const baseBeatWidth = 184;
const scoreStrip = ref<HTMLElement | null>(null);
const rollZoom = ref(100);
const beatWidth = computed(() => baseBeatWidth * rollZoom.value / 100);
const fineBeat = ref(false);
const lockEffects = ref(false);
const panOnly = ref(false);
let cancelNoteDrag: (() => void) | undefined;
let pinch: { distance: number; zoom: number; beat: number } | undefined;

function zoomTimeline(percent: number, anchor?: number, beat?: number) {
  const strip = scoreStrip.value;
  if (!strip) return;
  const x = anchor ?? (strip.scrollLeft === 0 ? 0 : strip.clientWidth / 2);
  const center = beat ?? (strip.scrollLeft + x) / beatWidth.value;
  rollZoom.value = Math.max(25, Math.min(300, Math.round(percent)));
  void nextTick(() => { strip.scrollLeft = center * beatWidth.value - x; });
}

function onRollTouch(event: TouchEvent) {
  const strip = scoreStrip.value;
  // Some mobile browsers ignore touch-action on individual SVG shapes.
  if (event.cancelable && !panOnly.value && event.target instanceof Element &&
      (cancelTechniqueDrag || event.target.closest('.staff-note, .duration-hit, .score-svg circle, .staff-marker'))) {
    event.preventDefault();
  }
  if (!strip || event.touches.length !== 2) {
    pinch = undefined;
    return;
  }
  if (event.cancelable) event.preventDefault();
  cancelNoteDrag?.();
  cancelTechniqueDrag?.();
  const [a, b] = Array.from(event.touches);
  const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  const x = (a.clientX + b.clientX) / 2 - strip.getBoundingClientRect().left;
  if (!pinch) {
    pinch = {
      distance: Math.max(1, distance),
      zoom: rollZoom.value,
      beat: (strip.scrollLeft + x) / beatWidth.value,
    };
    return;
  }
  zoomTimeline(pinch.zoom * distance / pinch.distance, x, pinch.beat);
}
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

const MARKER_ICON_OPTIONS: { name: string; src: string }[] = [
  { name: '旗子', src: '/_590.png' },
  { name: '铅笔', src: '/_738.png' },
  { name: '三角', src: '/_288.png' },
  { name: '箭头', src: '/_608.png' },
];

function markerIconSrc(icon: string): string {
  return MARKER_ICON_OPTIONS.find((item) => item.name === icon)?.src ?? '/_738.png';
}

function buildEyeThumbnail(eye: EyeConfig): EyeThumbnail {
  const width = 150;
  const height = 50;
  const x0 = 3;
  const x1 = width - 4;
  const y0 = 3;
  const ySpan = height - 7;
  const points: string[] = [];
  for (let x = x0; x <= x1; x += 1) {
    const normX = (x - x0) / (x1 - x0);
    let value = valueEye(eye, normX);
    if (value < -0.5) value = -0.5;
    if (value > 1) value = 1;
    const y = y0 + ySpan * (1 - value);
    points.push(`${x},${y.toFixed(2)}`);
  }
  const anchors: Array<{ x: number; y: number }> = [];
  for (const segment of eye.segments) {
    for (const t of [segment.start, segment.end]) {
      const normX = Math.max(0, Math.min(1, t));
      let value = valueEye(eye, normX);
      if (value < -0.5) value = -0.5;
      if (value > 1) value = 1;
      anchors.push({
        x: x0 + (x1 - x0) * normX,
        y: y0 + ySpan * (1 - value),
      });
    }
  }
  return { points: points.join(' '), anchors };
}

function rawEyeToConfig(eye: AutoComposeEyeModel): EyeConfig {
  const segments: EyeSegmentConfig[] = [];
  for (const raw of eye.眼睛数组) {
    if (!raw || typeof raw !== 'object') continue;
    segments.push({
      start: toNumber(raw['开始'], 0),
      peakAt: toNumber(raw['峰的时间'], 0.5),
      end: toNumber(raw['结束'], 1),
      peak: toNumber(raw['峰值'], 0.7),
      leftSharp: toNumber(raw['左尖锐'], 1),
      rightSharp: toNumber(raw['右尖锐'], 1),
      startBase: toNumber(raw['开始基值'], 0),
      endBase: toNumber(raw['结束基值'], 0),
    });
  }
  const aux: EyeAuxConfig[] = [];
  for (const raw of eye.辅助数组) {
    if (!raw || typeof raw !== 'object') continue;
    aux.push({
      start: toNumber(raw['开始'], 0.25),
      peakAt: toNumber(raw['峰的'] ?? raw['峰的时间'], 0.5),
      end: toNumber(raw['结束'], 0.75),
      peak: toNumber(raw['峰值'], 1),
      leftSharp: toNumber(raw['左尖锐'], 1),
      rightSharp: toNumber(raw['右尖锐'], 1),
      increase: raw['增加'] !== false,
    });
  }
  return { name: eye.名称, comment: eye.注释, segments, aux };
}

const panel = ref<PanelState | null>(null);
const welcomeDismissed = ref(false);
const welcomeError = ref(false);
const welcomeProgress = ref(0);
const welcomeErrorMessage = ref('');
const background = ref<string>(BACKGROUND_OPTIONS[0].value);
const backgroundInput = ref<HTMLInputElement | null>(null);
const localBackground = ref('');
let backgroundRevision = 0;

function selectBackground(event: Event) {
  const select = event.target as HTMLSelectElement;
  if (select.value === 'choose') {
    // Cancelling the system picker must leave the current image selected.
    select.value = background.value;
    backgroundInput.value?.click();
    return;
  }
  if (select.value === 'local') return;
  backgroundRevision++;
  background.value = select.value;
  clearLocalBackground();
}

function clearLocalBackground() {
  if (localBackground.value) URL.revokeObjectURL(localBackground.value);
  localBackground.value = '';
}

async function loadLocalBackground(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  const revision = ++backgroundRevision;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (revision !== backgroundRevision) return;
    clearLocalBackground();
    localBackground.value = url;
    background.value = 'local';
  } catch {
    if (revision === backgroundRevision) openPanel(t('toolbar.background'), t('background.invalid'));
  } finally {
    if (localBackground.value !== url) URL.revokeObjectURL(url);
  }
}

onBeforeUnmount(() => {
  backgroundRevision++;
  clearLocalBackground();
});
const songTitle = ref('');
const fileInfoOpen = ref(false);
const fileAuthor = ref('');
const fileOrganization = ref('');
const fileDescription = ref('');
let projectDocument: Record<string, unknown> | null = null;
let mixedSamplesCache: Int16Array | null = null;
const instrumentSoloSamples = new Map<number, Float64Array>();
const waveformVersion = ref(0);
const staffSvgRef = ref<SVGSVGElement | null>(null);
const scoreHeadRef = ref<HTMLElement | null>(null);
const markerEditorPanelRef = ref<HTMLElement | null>(null);
const markerDragPreviewVisible = ref(false);
const markerDeleteHover = ref(false);
const markerDraggingOverStaff = ref(false);
const markerDragOffset = ref({ dx: 0, dy: 0 });
const modifierKeys = ref({ shift: false, ctrl: false, alt: false });
const annotateResizeCursor = computed(() => {
  const { shift, ctrl, alt } = modifierKeys.value;
  if (shift && (ctrl || alt)) return 'url("/_504.cur"), e-resize';
  if (ctrl || alt) return 'url("/_505.cur"), e-resize';
  if (shift) return 'e-resize';
  return 'url("/_503.cur"), e-resize';
});
const DictionEditor = defineAsyncComponent(() => import('./DictionEditor.vue'));
const diction = ref<{ title: string; stages: Record<string, unknown>[]; index: number } | null>(null);
function openDiction(note: StaffNote) {
  const row = activeRow.value;
  const item = row?.notes.find(n => n.id === note.key);
  const data = getActiveG2PEngine().getRuntimeData?.<PhonemizerData>();
  if (!row || !item || !data || panOnly.value || diction.value) return;
  const raw = rawNoteAt(row, item.index);
  const syllable = asDict(raw?.音节发音);
  if (!raw || raw.连音 || raw.休止符 || syllable.休止符) return;
  const ipa = ['左附属辅音','左核心辅音','核心元音','右核心辅音','右附属辅音'].map(k => syllable[k]).join('');
  const title = [note.display, syllable.原生表音法的音节, ipa].filter(Boolean).join('  ');
  diction.value = { title, stages: cloneValue(editableStages(note.display, syllable, data)), index: item.index };
}
function closeDiction(stages?: Record<string, unknown>[]) {
  const row = activeRow.value;
  const current = diction.value;
  diction.value = null;
  if (!stages || !row || !current) return;
  const raw = rawNoteAt(row, current.index);
  if (!raw) return;
  const syllable = asDict(raw.音节发音);
  raw.音节发音 = syllable;
  syllable.发音详细参数 = { ...asDict(syllable.发音详细参数), 核心发音小段数组: cloneValue(stages) };
  commitNoteEdit(row);
}

const toolPanel = ref<ToolPanelKind | null>(null);
const dictionaryText = ref('');
const dictionaryPreview = computed(() =>
  getActiveG2PEngine().analyzeLyrics({
    text: dictionaryText.value,
    language: dictionaryLanguage.value,
  }),
);
const dictionaryLanguage = ref<'chinese' | 'english' | 'japanese' | 'cantonese'>('chinese');
const audioPanel = ref<Record<string, unknown>>({});
const globalPreview = computed(() => audioUrl(audioPanel.value));
let importingAudio: FileReader | undefined;
const timbrePanel = ref<TimbrePanelState>({ list: [], selected: 0, opacity: 1, whitening: 0 });
const beatPanel = ref<BeatPanelState>({ data: {}, selectedPattern: 0, selectedSection: 'loop' });
const arrangePanel = ref<ArrangePanelState>({ tracks: [], selected: 0 });
const toolPanelBg = computed(() => {
  switch (toolPanel.value) {
    case 'arrange':
      return '/_434/_13.jpg';
    case 'timbre':
      return '/_742/_748.jpg';
    case 'beat':
      return '/_510/_566.jpg';
    case 'importAudio':
      return '/_500.jpg';
    case 'dictionary':
      return '/_360/_387.jpg';
    case 'autocompose':
      return '/_311/_13.jpg';
    default:
      return '';
  }
});
const toolPanelTitle = computed(() => {
  switch (toolPanel.value) {
    case 'arrange':
      return t('tool.arrangeTitle');
    case 'timbre':
      return t('toolbar.timbre');
    case 'beat':
      return t('toolbar.beat');
    case 'importAudio':
      return t('toolbar.importAudioTitle');
    case 'dictionary':
      return t('tool.dictionaryTitle');
    case 'autocompose':
      return t(composeMenu.find(([id]) => id === autoComposePanelState.value?.tab)?.[2] ?? 'tool.autoComposeTitle');
    default:
      return '';
  }
});
const markerEditor = ref<MarkerEditorState | null>(null);
const markerHoverKey = ref<string | null>(null);
const markerDragActive = ref<{ rowIndex: number; markerIndex: number } | null>(null);
let markerEditorInitial = '';
let markerEditorAnchorCenterX = 0;
const lyric = ref('');
const language = ref('chinese');
const editingLyric = ref(false);
const showDownloadMenu = ref(false);
const mode = ref('vocal');
const beatMode = computed(() => mode.value.includes('beat') || mode.value.includes('instrument'));
const originalBeatNames = new WeakMap<BeatPatternModel, string>();
interface LocalSinger {
  id: number;
  kind: 'classic' | 'diffsinger';
  name: string;
  folder: string;
  author: string;
  count: number;
  encoding: string;
  invalid?: number;
  duration?: string;
  pitch?: string;
  variance?: string;
  acoustic?: string;
  vocoder?: string;
}
const localSingers = ref<LocalSinger[]>([]);
const singerId = ref(-1);
const selectedSinger = computed(() => localSingers.value.find(s => s.id === singerId.value));
const singerInfo = computed(() => {
  const s = selectedSinger.value;
  return s ? [s.folder, s.author, s.encoding, s.acoustic, s.duration, s.pitch, s.variance, s.vocoder,
    s.count + (s.kind === 'classic' ? ' oto' : ' phones'), s.invalid && '⚠ ' + s.invalid].filter(Boolean).join(' · ') : 'SuperCharm';
});

async function discoverSingers() {
  try {
    const response = await fetch('/api/singers');
    if (!response.ok) return;
    const list = await response.json();
    if (Array.isArray(list)) localSingers.value = list;
  } catch {
    // A static or older deployment can still use the default engine.
  }
}

const backendStatus = ref<'checking' | 'online' | 'offline'>('checking');
const backendDetail = ref('');
const openFileName = ref('');
const lyricInput = ref<HTMLInputElement | null>(null);
const lyricsBlockRef = ref<HTMLElement | null>(null);

const plan = ref<BackendPlan | null>(null);

function createPlanForProject(project: Record<string, unknown>): BackendPlan | null {
  const g2pEngine = getActiveG2PEngine();
  if (!g2pEngine.isReady()) return null;
  return getActiveSynthesisBackend().prepare(project, { g2pEngine });
}

function refreshProjectPlan(project: Record<string, unknown> | null = projectDocument): void {
  if (!project) return;
  plan.value = createPlanForProject(project);
}

function applyLyricWithG2P(row: Record<string, unknown>, text: string, lang: string): void {
  const g2pEngine = getActiveG2PEngine();
  if (!g2pEngine.applyToRow) {
    throw new Error(`G2P engine "${g2pEngine.id}" does not support editor lyric rows`);
  }
  g2pEngine.applyToRow({ row, text, language: lang });
}

const rows = ref<RowView[]>([]);
const activeRowIndex = ref(0);
const mobileToolsOpen = ref(false);
const autoExpand = ref(true);
const techniqueHeight = ref(100);
const techniqueView = ref('techniques');
const rawDataVersion = ref(0);
const eyePresetVersion = ref(0);
const eyeDropdownOpen = ref(false);
const eyeDropdownRef = ref<HTMLElement | null>(null);
const autoComposePanelState = ref<AutoComposePanelState | null>(null);
const pitchScrollRow = ref(STAFF_SCROLL_ROW_DEFAULT);
const converting = ref(false);
const convertedRows = ref<Record<number, boolean>>({});
const rowConverting = ref<number | null>(null);
const copiedRow = ref<Record<string, unknown> | null>(null);
const canUndo = ref(false);
const canRedo = ref(false);
const iframePanel = ref<'help' | 'github' | null>(null);
const commentHover = ref(false);
const commentVersion = ref(0);
const projectHistory = new ProjectHistory();

const isPlaying = ref(false);
const soloRowIndex = ref<number | null>(null);
const currentTime = ref(0);
const busy = ref(false);
const tempFailed = ref(false);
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
  background.value === 'local' || background.value.startsWith('stretch@') ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.8)',
);

const activeRow = computed<RowView | null>(() => {
  if (activeRowIndex.value < 0) return null;
  return rows.value[activeRowIndex.value] ?? null;
});

const techniqueToolbarItems = computed(() => [
  ...TECHNIQUE_ITEMS,
  ...([1, 2, 3, 4] as const).map((slot) => ({
    key: `timbre_switch_${slot}`,
    icon: `/_797_${slot}.png`,
    labelKey: 'technique.timbreSwitch' as MessageKey,
    suffix: String(slot),
  })),
]);

const eyePresets = computed<EyeConfig[]>(() => {
  void rows.value;
  void eyePresetVersion.value;
  return getEyePresets(projectDocument ?? {});
});

const eyeThumbnails = computed<Record<string, EyeThumbnail>>(() => {
  const map: Record<string, EyeThumbnail> = {};
  for (const preset of eyePresets.value) {
    map[preset.name] = buildEyeThumbnail(preset);
  }
  return map;
});

const timbreNameOptions = computed<string[]>(() => {
  void rows.value;
  void rawDataVersion.value;
  const raw = projectDocument?.['音色'];
  if (Array.isArray(raw)) {
    const names = raw
      .map((item) => asDict(item)['名称'])
      .filter((name): name is string => typeof name === 'string' && name.length > 0);
    if (names.length > 0) return names;
  }
  return ['女生1'];
});

const activeRowAutoSettings = computed<Record<string, unknown>>(() => {
  void rawDataVersion.value;
  const raw = currentRawRow();
  return asDict(raw?.['自动谱曲']);
});

const activeEyePreset = computed<EyeConfig | null>(() => {
  const name = activeRowAutoSettings.value['眼睛曲线名称'];
  const found = eyePresets.value.find((preset) => preset.name === name);
  return found ?? eyePresets.value[0] ?? null;
});

const activeEyeThumbnail = computed<EyeThumbnail | null>(() =>
  activeEyePreset.value ? buildEyeThumbnail(activeEyePreset.value) : null,
);

const rowBeatTokens = computed<BeatToken[]>(() => {
  void rawDataVersion.value;
  const row = activeRow.value;
  if (!row) return [];
  const raw = currentRawRow();
  const rawNotes = Array.isArray(raw?.['音符']) ? (raw['音符'] as unknown[]) : [];
  const tokens: BeatToken[] = [];
  for (let index = 0; index < row.notes.length; index += 1) {
    const note = row.notes[index];
    tokens.push({
      key: `n${note.index}`,
      kind: 'syllable',
      text: note.display,
      background: 'rgb(188 206 212 / 0.85)',
    });
    if (index === row.notes.length - 1) continue;
    const rawNote = rawNotes[note.index];
    const rawRecord = rawNote && typeof rawNote === 'object' && !Array.isArray(rawNote)
      ? (rawNote as Record<string, unknown>)
      : {};
    const auto = asDict(rawRecord['自动谱曲']);
    const marked = auto['节拍结束'] === true;
    const syllable = asDict(rawRecord['音节发音']);
    const sourceText = typeof syllable['原文'] === 'string' ? syllable['原文'] : '';
    const isRest = syllable['休止符'] === true || note.rest;
    const wordEnd = syllable['词的结束'] === true;
    const side = sourceText === '' && !isRest && !wordEnd ? '-' : '';
    const next = row.notes[index + 1];
    if (!marked) {
      tokens.push({
        key: `s${note.index}`,
        kind: 'separator',
        noteIndex: note.index,
        marked: false,
        text: side || '\u00a0',
        title: t('editor.beatSplit'),
        background: 'rgb(188 206 212 / 0.6)',
        clickable: true,
      });
    } else if (next?.rest) {
      tokens.push({
        key: `s${note.index}`,
        kind: 'separator',
        noteIndex: note.index,
        marked: true,
        text: side,
        title: t('editor.beatFixedRest'),
        background: 'rgb(150 150 150 / 0.2)',
        clickable: false,
      });
    } else {
      tokens.push({
        key: `s${note.index}`,
        kind: 'separator',
        noteIndex: note.index,
        marked: true,
        text: side ? '- ' : '\u2003',
        title: t('editor.beatMerge'),
        background: 'transparent',
        clickable: true,
      });
    }
  }
  return tokens;
});

const composeSubpage = computed(() => toolPanel.value === 'autocompose' && autoComposePanelState.value?.tab);
const defaultEyeNames = getEyePresets({}).map(item => item.name);
const autoComposeEyes = computed<AutoComposeEyeModel[]>(() => autoComposePanelState.value?.eyes ?? []);
const autoComposeSelectedEye = computed<AutoComposeEyeModel | null>(() => {
  const state = autoComposePanelState.value;
  if (!state) return null;
  return state.eyes[state.selectedEye] ?? null;
});
const autoComposeEyeThumbs = computed<EyeThumbnail[]>(() =>
  autoComposeEyes.value.map((eye) => buildEyeThumbnail(rawEyeToConfig(eye))),
);
const autoComposeSelectedSegments = computed<Array<Record<string, unknown>>>(() => {
  const eye = autoComposeSelectedEye.value;
  return eye && Array.isArray(eye.眼睛数组) ? eye.眼睛数组 : [];
});
const autoComposePotentials = computed<Array<Record<string, unknown>>>(() =>
  autoComposePanelState.value?.potentials ?? [],
);
const autoComposeSelectedPotential = computed<Record<string, unknown> | null>(() => {
  const state = autoComposePanelState.value;
  if (!state) return null;
  return state.potentials[state.selectedPotential] ?? null;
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

// Preview only the edited row. Keep the original notes for the final merge
// so intermediate IME edits never discard pitch, timing or techniques.
const lyricPreview = ref<RowView | null>(null);
watch([editingLyric, activeRowLyric, language, activeRowIndex], ([editing, text, lang], _, cleanup) => {
  if (!editing || lyricPreview.value?.index !== activeRowIndex.value) lyricPreview.value = null;
  if (!editing) return;
  const timer = window.setTimeout(() => {
    const row = activeRow.value;
    if (!row || !getActiveG2PEngine().isReady()) return;
    const draft = { ...currentRawRow() };
    applyLyricWithG2P(draft, text, lang);
    const preview = buildRowViews({ 声乐曲: [draft] }).rows[0];
    if (preview) {
      preview.index = row.index;
      preview.notes.forEach((note, i) => { note.id = 'r' + row.index + '_n' + i; });
    }
    lyricPreview.value = preview ?? null;
  }, 150);
  cleanup(() => window.clearTimeout(timer));
});

const staffWidth = computed(() => {
  const row = lyricPreview.value ?? activeRow.value;
  if (!row) return 1000;
  return Math.max(400, Math.round((row.totalBeats + 2) * beatWidth.value));
});

const rulerTicks = computed<RulerTick[]>(() => {
  const width = staffWidth.value;
  const ticks: RulerTick[] = [];
  const beats = Math.floor(width / beatWidth.value);
  for (let beat = 0; beat <= beats; beat += 1) {
    const x = beat * beatWidth.value;
    if (x <= width) ticks.push({ key: `b${beat}`, x, y1: 0, y2: 40, major: true, label: beat + 1 });
    for (let sub = 1; sub < 8; sub += 1) {
      const sx = x + sub * beatWidth.value / 8;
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
  const row = lyricPreview.value ?? activeRow.value;
  if (!row) return [];
  const scrollRow = pitchScrollRow.value;
  return row.notes.map((note, i) => {
    const x = (note.startBeats + note.durationBeats / 2) * beatWidth.value;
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
      endX: note.endBeats * beatWidth.value,
      restAfter: row.notes[i + 1]?.rest ?? false,
      display: note.display,
    };
  });
});

const transitionHandles = computed<TransitionHandleView[]>(() => {
  const row = activeRow.value;
  if (!row) return [];
  const scrollRow = pitchScrollRow.value;
  const out: TransitionHandleView[] = [];
  for (let index = 0; index < row.notes.length - 1; index += 1) {
    const noteA = row.notes[index];
    const noteB = row.notes[index + 1];
    const pitchA = Math.round(noteA.midi);
    const pitchB = Math.round(noteB.midi);
    if (pitchA === pitchB) continue;
    const rightBeats = Math.max(0, noteA.transitionRightSeconds);
    const leftBeats = Math.max(0, noteB.transitionLeftSeconds);
    out.push({
      key: `tr-${index}`,
      noteIndex: index,
      side: 'right',
      x: noteA.endBeats * beatWidth.value - rightBeats * beatWidth.value,
      y: pitchToViewY(pitchA, scrollRow),
    });
    out.push({
      key: `tl-${index + 1}`,
      noteIndex: index + 1,
      side: 'left',
      x: noteB.startBeats * beatWidth.value + leftBeats * beatWidth.value,
      y: pitchToViewY(pitchB, scrollRow),
    });
  }
  return out;
});

const staffMarkers = computed<StaffMarker[]>(() => {
  const row = activeRow.value;
  if (!row) return [];
  const scrollRow = pitchScrollRow.value;
  const out: StaffMarker[] = [];
  for (let markerIndex = 0; markerIndex < row.markers.length; markerIndex += 1) {
    const marker = row.markers[markerIndex];
    const activeDrag = markerDragActive.value;
    if (
      markerDeleteHover.value &&
      activeDrag &&
      activeDrag.rowIndex === row.index &&
      activeDrag.markerIndex === markerIndex
    ) {
      continue;
    }
    const key = `m${markerIndex}`;
    const x = marker.time * beatWidth.value;
    const y = pitchToViewY(marker.pitch, scrollRow);
    const offscreen = y < 8 || y > STAFF_HEIGHT - 8;
    const hovered = markerHoverKey.value === key;
    out.push({
      key,
      markerIndex,
      x,
      y,
      href: markerIconSrc(marker.icon),
      opacity: offscreen ? Math.min(marker.opacity, 0.2) : hovered ? 1 : marker.opacity,
      cursor: offscreen ? 'default' : 'pointer',
      offscreen,
      filter: `hue-rotate(${marker.hue * 180}deg)`,
      title: offscreen
        ? marker.content
        : `${marker.content ? `${marker.content}\r\n` : ''}${t('editor.markerHint')}`,
    });
  }
  return out;
});

const markerEditorRow = computed<RowView | null>(() => {
  const editor = markerEditor.value;
  if (!editor) return null;
  return rows.value.find((row) => row.index === editor.rowIndex) ?? null;
});

const markerEditorMarker = computed<RowMarkerView | null>(() => {
  const editor = markerEditor.value;
  const row = markerEditorRow.value;
  if (!editor || !row) return null;
  return row.markers[editor.markerIndex] ?? null;
});

const markerEditorContent = computed({
  get: () => markerEditorMarker.value?.content || t('editor.markerContentPlaceholder'),
  set: (value: string) => {
    const marker = markerEditorMarker.value;
    if (!marker) return;
    marker.content = value === t('editor.markerContentPlaceholder') ? '' : value;
  },
});

const markerEditorStyle = computed(() => {
  const editor = markerEditor.value;
  if (!editor) return {};
  return { left: `${editor.left}px`, top: `${editor.top}px` };
});

const pitchPath = computed(() => {
  const row = activeRow.value;
  if (!row || row.notes.length === 0) return '';
  const notes = row.notes;
  const midiToFrequency = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);
  const frequencyToMidi = (frequency: number): number => 69 + 12 * Math.log2(frequency / 440);
  const baseMidiAt = (beat: number): number => {
    let idx = 0;
    for (let i = 0; i < notes.length; i += 1) {
      if (beat >= notes[i].startBeats) idx = i;
    }
    const x = beat * beatWidth.value;
    let transitionMidi: number | null = null;
    for (let i = 0; i < notes.length - 1; i += 1) {
      const noteA = notes[i];
      const noteB = notes[i + 1];
      const rightBeats = Math.max(0, noteA.transitionRightSeconds);
      const leftBeats = Math.max(0, noteB.transitionLeftSeconds);
      const transitionStartPx = Math.round(
        noteA.endBeats * beatWidth.value - rightBeats * beatWidth.value,
      );
      const transitionEndPx = Math.round(
        noteB.startBeats * beatWidth.value + leftBeats * beatWidth.value,
      );
      if (x < transitionStartPx || x > transitionEndPx) continue;
      const angle =
        ((transitionStartPx - x + 1) / (transitionEndPx - transitionStartPx + 2)) * Math.PI;
      const factor = (1 - Math.cos(angle)) / 2;
      const freqA = midiToFrequency(Math.round(noteA.midi));
      const freqB = midiToFrequency(Math.round(noteB.midi));
      transitionMidi = frequencyToMidi(freqA + (freqB - freqA) * factor);
    }
    if (transitionMidi !== null) return transitionMidi;
    return Math.round(notes[idx].midi);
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
    const y = pitchToViewY(midiAt(x / beatWidth.value), scrollRow);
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
    const sx = note.startBeats * beatWidth.value;
    const ex = note.endBeats * beatWidth.value;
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
  articulation_amp: '136 59 12',
  articulation_freq: '149 38 126',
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
    const xStart = Math.floor(event.start * beatWidth.value);
    const xEnd = Math.ceil(event.end * beatWidth.value) + 1;
    const samplePath = (valueAt: (beat: number) => number): string => {
      const points: string[] = [];
      for (let x = xStart; x <= xEnd; x += 1) {
        const beat = x / beatWidth.value;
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
    } else {
      // Match the single-peak fallback in techniqueHandles, including both articulation tools.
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
    const x0 = event.start * beatWidth.value;
    const x1 = event.end * beatWidth.value;
    const xp = event.peakAt * beatWidth.value;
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
    const centerX = ((event.start + event.end) / 2) * beatWidth.value;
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
  const width = Math.max(1, Math.round((total / 16000 / row.beatSeconds) * beatWidth.value));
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

function commitTransitionEdit(row: RowView) {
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
        target['左侧过度时长'] = note.transitionLeftSeconds;
        target['右侧过度时长'] = note.transitionRightSeconds;
      }
      const rowDoc = buildRowViews(projectDocument);
      rows.value = rowDoc.rows;
      const nextIndex = rowDoc.rows.findIndex((item) => item.index === row.index);
      if (nextIndex >= 0) activeRowIndex.value = nextIndex;
      refreshProjectPlan();
    }
  }
  clearExport();
  pushProjectHistory();
  saveTempProject();
}

function startTransitionDrag(event: PointerEvent, handle: TransitionHandleView) {
  if (event.button !== 0) return;
  const row = activeRow.value;
  if (!row) return;
  const note = row.notes[handle.noteIndex];
  const svgRect = staffSvgRef.value?.getBoundingClientRect();
  if (!note || !svgRect || !svgRect.width) return;
  event.preventDefault();
  event.stopPropagation();
  const scaleX = staffWidth.value / svgRect.width;
  const startClientX = event.clientX;
  const startValue =
    handle.side === 'right' ? note.transitionRightSeconds : note.transitionLeftSeconds;
  const maxTotal = Math.max(0, note.durationBeats);
  const onMove = (moveEvent: PointerEvent) => {
    const deltaBeats = ((moveEvent.clientX - startClientX) * scaleX) / beatWidth.value;
    if (deltaBeats === 0) return;
    if (handle.side === 'right') {
      let value = startValue - deltaBeats;
      if (value < 0) value = 0;
      const left = Math.max(0, note.transitionLeftSeconds);
      if (value + left > maxTotal) value = Math.max(0, maxTotal - left);
      if (value === note.transitionRightSeconds) return;
      note.transitionRightSeconds = value;
    } else {
      let value = startValue + deltaBeats;
      if (value < 0) value = 0;
      const right = Math.max(0, note.transitionRightSeconds);
      if (value + right > maxTotal) value = Math.max(0, maxTotal - right);
      if (value === note.transitionLeftSeconds) return;
      note.transitionLeftSeconds = value;
    }
  };
  const finish = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };
  const onUp = () => {
    finish();
    commitTransitionEdit(row);
  };
  const onCancel = () => {
    finish();
    if (handle.side === 'right') note.transitionRightSeconds = startValue;
    else note.transitionLeftSeconds = startValue;
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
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
      refreshProjectPlan();
    }
  }
  clearExport();
  pushProjectHistory();
  saveTempProject();
}

function rawNoteAt(row: RowView, noteIndex: number): Record<string, unknown> | null {
  if (!projectDocument) return null;
  const rawRows = projectDocument['声乐曲'];
  const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
  const rawNotes = rawRow && typeof rawRow === 'object' && !Array.isArray(rawRow)
    ? (rawRow as Record<string, unknown>)['音符']
    : null;
  const rawNote = Array.isArray(rawNotes) ? rawNotes[noteIndex] : null;
  return rawNote && typeof rawNote === 'object' && !Array.isArray(rawNote)
    ? (rawNote as Record<string, unknown>)
    : null;
}

function syncStretchToRaw(
  row: RowView,
  note: RowNoteView,
  ratio: number,
  articulation: {
    leftTransition: number;
    rightTransition: number;
    leftDelay: number;
    leftBuild: number;
    rightFade: number;
    rightEarly: number;
  },
) {
  const rawNote = rawNoteAt(row, note.index);
  if (rawNote) {
    rawNote['左侧过度时长'] = articulation.leftTransition * ratio;
    rawNote['右侧过度时长'] = articulation.rightTransition * ratio;
    rawNote['左侧吐字延迟开始'] = articulation.leftDelay * ratio;
    rawNote['左侧吐字建立耗时'] = articulation.leftBuild * ratio;
    rawNote['右侧吐字消失耗时'] = articulation.rightFade * ratio;
    rawNote['右侧吐字提前结束'] = articulation.rightEarly * ratio;
  }
  if (!projectDocument) return;
  const rawRows = projectDocument['声乐曲'];
  const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) return;
  const targetRow = rawRow as Record<string, unknown>;
  const rawTechniques = targetRow['技巧'];
  if (Array.isArray(rawTechniques)) {
    for (const technique of row.techniques) {
      const raw = rawTechniques[technique.rawIndex];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const rawTech = raw as Record<string, unknown>;
      rawTech['开始'] = technique.start;
      rawTech['峰的时间'] = technique.peakAt;
      rawTech['结束'] = technique.end;
    }
  }
  const rawMarkers = targetRow['标记'];
  if (Array.isArray(rawMarkers)) {
    for (const marker of row.markers) {
      const raw = rawMarkers[marker.rawIndex];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      (raw as Record<string, unknown>)['时间'] = marker.time;
    }
  }
}

let lastNoteTap: { key: string; time: number } | undefined;
function startNoteDrag(event: PointerEvent, staffNote: StaffNote, mode: 'move' | 'resize') {
  if (event.button !== 0 || !event.isPrimary || cancelNoteDrag || panOnly.value) return;
  finishPendingLyrics();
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
  const fineGrain = event.ctrlKey || event.altKey || fineBeat.value;
  const stretchMode = !event.shiftKey && !lockEffects.value;
  const grid = fineGrain ? 1 / 8 : 1 / 4;
  const rawNote = rawNoteAt(row, note.index);
  const articulationSnapshot = {
    leftTransition: note.transitionLeftSeconds,
    rightTransition: note.transitionRightSeconds,
    leftDelay: toNumber(rawNote?.['左侧吐字延迟开始'], 0),
    leftBuild: toNumber(rawNote?.['左侧吐字建立耗时'], 0.09375),
    rightFade: toNumber(rawNote?.['右侧吐字消失耗时'], 0.09375),
    rightEarly: toNumber(rawNote?.['右侧吐字提前结束'], 0),
  };
  const screenPxPerBeat = beatWidth.value / scaleX;
  const minClientX = startX - initialDuration * screenPxPerBeat + (1 / 8) * screenPxPerBeat;
  const maxClientX = startX + 2 * screenPxPerBeat;
  const cumStart = note.startBeats;
  const oldRangeEnd = cumStart + initialDuration;
  const techSnapshot = row.techniques.map((tech) => ({
    start: tech.start,
    peakAt: tech.peakAt,
    end: tech.end,
  }));
  const markerSnapshot = row.markers.map((marker) => marker.time);
  let lastDuration = initialDuration;
  const pointerId = event.pointerId;
  const target = event.currentTarget as SVGElement;
  target.setPointerCapture(pointerId);
  const onMove = (moveEvent: PointerEvent) => {
    if (moveEvent.pointerId !== pointerId) return;
    if (mode === 'move') {
      const deltaY = (moveEvent.clientY - startY) * scaleY;
      note.midi = viewYToPitch(initialY + deltaY, scrollRow);
      return;
    }
    const clampedX = Math.max(minClientX, Math.min(maxClientX, moveEvent.clientX));
    const rawDelta = ((clampedX - startX) * scaleX) / beatWidth.value;
    const nextDuration = Math.max(1 / 8, initialDuration + Math.round(rawDelta / grid) * grid);
    const deltaBeats = nextDuration - initialDuration;
    if (nextDuration === lastDuration) return;
    lastDuration = nextDuration;
    note.durationBeats = nextDuration;
    relayoutRowNoteTimes(row);
    if (!stretchMode) return;
    const ratio = initialDuration > 0 ? nextDuration / initialDuration : 1;
    note.transitionLeftSeconds = articulationSnapshot.leftTransition * ratio;
    note.transitionRightSeconds = articulationSnapshot.rightTransition * ratio;
    const remapBeat = (oldBeat: number): number => {
      if (cumStart <= oldBeat && oldBeat <= oldRangeEnd) {
        return cumStart + (oldBeat - cumStart) * ratio;
      }
      if (oldRangeEnd < oldBeat) return oldBeat + deltaBeats;
      return oldBeat;
    };
    row.techniques.forEach((technique, index) => {
      const snapshot = techSnapshot[index];
      if (!snapshot) return;
      technique.start = remapBeat(snapshot.start);
      technique.peakAt = remapBeat(snapshot.peakAt);
      technique.end = remapBeat(snapshot.end);
    });
    row.markers.forEach((marker, index) => {
      const snapshot = markerSnapshot[index];
      if (snapshot === undefined) return;
      marker.time = remapBeat(snapshot);
    });
  };
  const finish = (cancel: boolean) => {
    cancelNoteDrag = undefined;
    target.removeEventListener('pointermove', onMove);
    target.removeEventListener('pointerup', onEnd);
    target.removeEventListener('pointercancel', onEnd);
    target.removeEventListener('lostpointercapture', onEnd);
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
    if (cancel) {
      note.midi = initialMidi;
      note.durationBeats = initialDuration;
      note.transitionLeftSeconds = articulationSnapshot.leftTransition;
      note.transitionRightSeconds = articulationSnapshot.rightTransition;
      relayoutRowNoteTimes(row);
      row.techniques.forEach((tech, i) => Object.assign(tech, techSnapshot[i]));
      row.markers.forEach((marker, i) => { marker.time = markerSnapshot[i]; });
      return;
    }
    if (initialMidi === note.midi && lastDuration === initialDuration) return;
    if (mode === 'resize' && stretchMode) {
      const ratio = initialDuration > 0 ? lastDuration / initialDuration : 1;
      syncStretchToRaw(row, note, ratio, articulationSnapshot);
    }
    commitNoteEdit(row);
  };
  const onEnd = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    finish(e.type !== 'pointerup');
    if (mode !== 'move' || e.pointerType !== 'touch' || e.type !== 'pointerup'
      || Math.hypot(e.clientX - startX, e.clientY - startY) > 6 || note.midi !== initialMidi) {
      lastNoteTap = undefined;
      return;
    }
    if (lastNoteTap?.key === staffNote.key && e.timeStamp - lastNoteTap.time < 350) {
      lastNoteTap = undefined;
      openDiction(staffNote);
    } else lastNoteTap = { key: staffNote.key, time: e.timeStamp };
  };
  cancelNoteDrag = () => finish(true);
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerup', onEnd);
  target.addEventListener('pointercancel', onEnd);
  target.addEventListener('lostpointercapture', onEnd);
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
      refreshProjectPlan();
    }
  }
  clearExport();
  pushProjectHistory();
  saveTempProject();
}

function applyMarkerToRaw(raw: Record<string, unknown>, marker: RowMarkerView) {
  raw['时间'] = marker.time;
  raw['音高'] = marker.pitch;
  raw['图标'] = marker.icon;
  raw['不透明'] = marker.opacity;
  raw['色相'] = marker.hue;
  raw['内容'] = marker.content;
}

function commitRowMarkers(row: RowView) {
  if (projectDocument) {
    const rawRows = projectDocument['声乐曲'];
    const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
    if (rawRow && typeof rawRow === 'object' && !Array.isArray(rawRow)) {
      const targetRow = rawRow as Record<string, unknown>;
      const rawList = row.markers.map((marker) => {
        const raw: Record<string, unknown> = {};
        applyMarkerToRaw(raw, marker);
        return raw;
      });
      targetRow['标记'] = rawList;
      row.markers.forEach((marker, index) => {
        marker.rawIndex = index;
      });
      const rowDoc = buildRowViews(projectDocument);
      rows.value = rowDoc.rows;
      const nextIndex = rowDoc.rows.findIndex((item) => item.index === row.index);
      if (nextIndex >= 0) activeRowIndex.value = nextIndex;
      refreshProjectPlan();
    }
  }
  clearExport();
  pushProjectHistory();
}

function isOverStaffSvg(clientX: number, clientY: number): boolean {
  const rect = staffSvgRef.value?.getBoundingClientRect();
  if (!rect) return false;
  return (
    rect.left <= clientX && clientX <= rect.right && rect.top <= clientY && clientY <= rect.bottom
  );
}

function isOverScoreHead(clientX: number, clientY: number): boolean {
  const rect = scoreHeadRef.value?.getBoundingClientRect();
  if (!rect) return false;
  return (
    rect.left <= clientX && clientX <= rect.right && rect.top <= clientY && clientY <= rect.bottom
  );
}

function startMarkerCreateDrag(event: PointerEvent) {
  if (event.button !== 0) return;
  if (!activeRow.value) return;
  event.preventDefault();
  closeMarkerEditor();
  const startX = event.clientX;
  const startY = event.clientY;
  markerDragPreviewVisible.value = true;
  markerDragOffset.value = { dx: 0, dy: 0 };
  const onMove = (moveEvent: PointerEvent) => {
    markerDragOffset.value = {
      dx: moveEvent.clientX - startX,
      dy: moveEvent.clientY - startY,
    };
    markerDraggingOverStaff.value = isOverStaffSvg(moveEvent.clientX, moveEvent.clientY);
  };
  const finish = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };
  const onUp = (upEvent: PointerEvent) => {
    finish();
    const over = isOverStaffSvg(upEvent.clientX, upEvent.clientY);
    markerDragPreviewVisible.value = false;
    markerDragOffset.value = { dx: 0, dy: 0 };
    markerDraggingOverStaff.value = false;
    if (!over) return;
    const row = activeRow.value;
    const rect = staffSvgRef.value?.getBoundingClientRect();
    if (!row || !rect || !rect.width || !rect.height) return;
    const scaleX = staffWidth.value / rect.width;
    const scaleY = STAFF_HEIGHT / rect.height;
    const maxBeats = Math.max(0.125, row.totalBeats);
    const localX = (upEvent.clientX - rect.left) * scaleX;
    const localY = (upEvent.clientY - rect.top) * scaleY;
    const time = clampNumber(localX / beatWidth.value, 0.125, maxBeats - 0.125);
    const pitch = viewYToPitchExact(localY, pitchScrollRow.value);
    row.markers.push({
      rawIndex: -1,
      time,
      pitch,
      icon: '铅笔',
      opacity: 1,
      hue: 0,
      content: '',
    });
    commitRowMarkers(row);
  };
  const onCancel = () => {
    finish();
    markerDragPreviewVisible.value = false;
    markerDragOffset.value = { dx: 0, dy: 0 };
    markerDraggingOverStaff.value = false;
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
}

function startMarkerDrag(event: PointerEvent, staffMarker: StaffMarker) {
  if (event.button !== 0 || staffMarker.offscreen) return;
  const row = activeRow.value;
  if (!row) return;
  const marker = row.markers[staffMarker.markerIndex];
  const rect = staffSvgRef.value?.getBoundingClientRect();
  if (!marker || !rect || !rect.width || !rect.height) return;
  event.preventDefault();
  event.stopPropagation();
  closeMarkerEditor();
  const scaleX = staffWidth.value / rect.width;
  const scaleY = STAFF_HEIGHT / rect.height;
  const startClientX = event.clientX;
  const startClientY = event.clientY;
  const startTime = marker.time;
  const scrollRow = pitchScrollRow.value;
  const startY = pitchToViewY(marker.pitch, scrollRow);
  const maxBeats = Math.max(0.125, row.totalBeats);
  const visibleA = viewYToPitchExact(STAFF_HEIGHT - 8, scrollRow);
  const visibleB = viewYToPitchExact(8, scrollRow);
  const minPitch = Math.min(visibleA, visibleB);
  const maxPitch = Math.max(visibleA, visibleB);
  markerDragActive.value = { rowIndex: row.index, markerIndex: staffMarker.markerIndex };
  markerDragPreviewVisible.value = true;
  markerHoverKey.value = null;
  const onMove = (moveEvent: PointerEvent) => {
    if (isOverScoreHead(moveEvent.clientX, moveEvent.clientY)) {
      markerDeleteHover.value = true;
      return;
    }
    markerDeleteHover.value = false;
    const time = clampNumber(
      startTime + ((moveEvent.clientX - startClientX) * scaleX) / beatWidth.value,
      0.125,
      maxBeats - 0.125,
    );
    let pitch = viewYToPitchExact(
      startY + (moveEvent.clientY - startClientY) * scaleY,
      scrollRow,
    );
    if (pitch < minPitch) pitch = minPitch;
    if (pitch > maxPitch) pitch = maxPitch;
    if (time === marker.time && pitch === marker.pitch) return;
    marker.time = time;
    marker.pitch = pitch;
  };
  const finish = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };
  const resetDrag = () => {
    markerDeleteHover.value = false;
    markerDragActive.value = null;
    markerDragPreviewVisible.value = false;
    markerDraggingOverStaff.value = false;
    markerDragOffset.value = { dx: 0, dy: 0 };
  };
  const onUp = (upEvent: PointerEvent) => {
    finish();
    if (isOverScoreHead(upEvent.clientX, upEvent.clientY)) {
      row.markers.splice(staffMarker.markerIndex, 1);
    }
    resetDrag();
    commitRowMarkers(row);
  };
  const onCancel = () => {
    finish();
    resetDrag();
    commitRowMarkers(row);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
}

function closeMarkerEditor() {
  if (!markerEditor.value) return;
  document.body.removeEventListener('click', onMarkerEditorDocumentClick, true);
  document.removeEventListener('keyup', onMarkerEditorDocumentKeyup, true);
  const editor = markerEditor.value;
  markerEditor.value = null;
  markerHoverKey.value = null;
  const row = rows.value.find((item) => item.index === editor.rowIndex);
  const marker = row?.markers[editor.markerIndex];
  let changed = false;
  if (row && marker) {
    const current = JSON.stringify({
      icon: marker.icon,
      opacity: marker.opacity,
      hue: marker.hue,
      content: marker.content,
    });
    changed = current !== markerEditorInitial;
  }
  markerEditorInitial = '';
  if (changed && row) {
    commitRowMarkers(row);
    saveTempProject();
  }
}

function onMarkerEditorDocumentClick(event: MouseEvent) {
  const panel = markerEditorPanelRef.value;
  if (!panel) return;
  if (panel.contains(event.target as Node)) return;
  closeMarkerEditor();
}

function onMarkerEditorDocumentKeyup(event: KeyboardEvent) {
  if (event.key === 'Enter') closeMarkerEditor();
}

function openMarkerEditor(event: MouseEvent, staffMarker: StaffMarker) {
  if (staffMarker.offscreen) return;
  event.preventDefault();
  event.stopPropagation();
  const row = activeRow.value;
  if (!row) return;
  const marker = row.markers[staffMarker.markerIndex];
  if (!marker) return;
  closeMarkerEditor();
  markerEditorInitial = JSON.stringify({
    icon: marker.icon,
    opacity: marker.opacity,
    hue: marker.hue,
    content: marker.content,
  });
  const target = event.currentTarget as Element | null;
  const targetRect = target?.getBoundingClientRect();
  const staffRect = staffSvgRef.value?.getBoundingClientRect();
  let centerX = targetRect
    ? (targetRect.left + targetRect.right) / 2
    : staffRect
      ? staffRect.left + (staffMarker.x * staffRect.width) / staffWidth.value
      : 0;
  let top = targetRect
    ? targetRect.bottom
    : staffRect
      ? staffRect.top + (staffMarker.y * staffRect.height) / STAFF_HEIGHT
      : 0;
  centerX += window.scrollX;
  top += window.scrollY;
  markerEditorAnchorCenterX = centerX;
  markerEditor.value = {
    rowIndex: row.index,
    markerIndex: staffMarker.markerIndex,
    left: Math.max(0, centerX),
    top,
  };
  document.body.addEventListener('click', onMarkerEditorDocumentClick, true);
  document.addEventListener('keyup', onMarkerEditorDocumentKeyup, true);
  void nextTick(() => {
    const width = markerEditorPanelRef.value?.getBoundingClientRect().width ?? 0;
    if (markerEditor.value) {
      markerEditor.value.left = Math.max(0, markerEditorAnchorCenterX - width / 2);
    }
  });
}

function onMarkerHover(marker: StaffMarker, hovering: boolean) {
  if (marker.offscreen) return;
  markerHoverKey.value = hovering ? marker.key : null;
}

function setMarkerIcon(name: string) {
  const marker = markerEditorMarker.value;
  if (marker) marker.icon = name;
}

function onMarkerContentFocus(event: FocusEvent) {
  const input = event.target as HTMLInputElement | null;
  const marker = markerEditorMarker.value;
  if (input && marker && !marker.content) input.select();
}

function onMarkerOpacityInput(event: Event) {
  const marker = markerEditorMarker.value;
  const input = event.target as HTMLInputElement | null;
  if (marker && input) marker.opacity = Number(input.value);
}

function onMarkerHueInput(event: Event) {
  const marker = markerEditorMarker.value;
  const input = event.target as HTMLInputElement | null;
  if (marker && input) marker.hue = Number(input.value);
}

const markerToolButtonStyle = computed(() => {
  const dragging = markerDragPreviewVisible.value;
  return {
    cursor: dragging ? (markerDraggingOverStaff.value ? 'crosshair' : 'grabbing') : 'grab',
    transform: dragging
      ? `translate(${markerDragOffset.value.dx}px, ${markerDragOffset.value.dy}px)`
      : 'none',
  };
});

const markerToolButtonTitle = computed(() =>
  markerDragPreviewVisible.value ? t('editor.markerDragTitle') : t('editor.mark'),
);

let cancelTechniqueDrag: (() => void) | undefined;
const techniqueDropX = ref<number | null>(null);

function trackTechniquePointer(
  event: PointerEvent,
  move: (e: PointerEvent) => void,
  complete: (e: PointerEvent) => void,
  rollback: () => void,
) {
  const target = event.currentTarget as Element;
  const id = event.pointerId;
  const onMove = (e: PointerEvent) => {
    if (e.pointerId === id) move(e);
  };
  const finish = (e?: PointerEvent) => {
    if (e && e.pointerId !== id) return;
    cancelTechniqueDrag = undefined;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', finish);
    window.removeEventListener('lostpointercapture', finish);
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
    if (e?.type === 'pointerup') complete(e);
    else rollback();
  };
  target.setPointerCapture(id);
  cancelTechniqueDrag = () => finish();
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
  window.addEventListener('lostpointercapture', finish);
}

// The visible controls are only 6–8 px across. Pick the closest one on
// touch so overlapping hit areas don't hide neighbouring parameters.
function pickTechniquePoint(event: PointerEvent) {
  if (event.pointerType !== 'touch' || panOnly.value || !event.isPrimary) return;
  const rect = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  let nearest = 16;
  let begin: (() => void) | undefined;
  for (const handle of techniqueHandles.value) {
    const distance = Math.hypot(x - handle.cx, y - handle.cy);
    if (distance < nearest) {
      nearest = distance;
      begin = () => startTechniqueHandleDrag(event, handle);
    }
  }
  for (const control of techniqueControls.value) {
    const distance = Math.hypot(x - control.x, y - control.y);
    if (distance < nearest) {
      nearest = distance;
      begin = () => startTechniqueControlDrag(event, control);
    }
  }
  begin?.();
}

function startTechniqueHandleDrag(event: PointerEvent, handle: TechniqueHandle) {
  if (event.button !== 0 || !event.isPrimary || panOnly.value || cancelTechniqueDrag) return;
  finishPendingLyrics();
  const row = activeRow.value;
  if (!row) return;
  const tech = row.techniques[handle.eventIndex];
  if (!tech) return;
  const snapshot = { ...tech };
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
  const maxBeat = staffWidth.value / beatWidth.value;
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
      const dxBeats = ((moveEvent.clientX - startClientX) * scaleX) / beatWidth.value;
      tech.start = clampNumber(initial.start + dxBeats, 0, initial.peakAt);
      return;
    }
    if (handle.kind === 'end') {
      const dxBeats = ((moveEvent.clientX - startClientX) * scaleX) / beatWidth.value;
      tech.end = clampNumber(initial.end + dxBeats, initial.peakAt, maxBeat);
      return;
    }
    if (!moveEvent.shiftKey) {
      const dxBeats = ((moveEvent.clientX - startClientX) * scaleX) / beatWidth.value;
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
  trackTechniquePointer(event, onMove, () => {
    const keys = Object.keys(snapshot) as (keyof RowTechniqueView)[];
    if (keys.some(key => tech[key] !== snapshot[key])) commitTechniqueEdit(row);
  }, () => Object.assign(tech, snapshot));
}

function startTechniqueControlDrag(event: PointerEvent, control: TechniqueControl) {
  if (event.button !== 0 || !event.isPrimary || panOnly.value || cancelTechniqueDrag) return;
  finishPendingLyrics();
  const row = activeRow.value;
  if (!row) return;
  const tech = row.techniques[control.eventIndex];
  if (!tech) return;
  const snapshot = { ...tech };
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
  const maxBeat = staffWidth.value / beatWidth.value;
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
      let delta = dx / beatWidth.value;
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
        tech.phase = initial.phase - dx / beatWidth.value;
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
  trackTechniquePointer(event, onMove, () => {
    const keys = Object.keys(snapshot) as (keyof RowTechniqueView)[];
    if (keys.some(key => tech[key] !== snapshot[key])) commitTechniqueEdit(row);
  }, () => Object.assign(tech, snapshot));
}

function startTechniqueCreateDrag(event: PointerEvent, type: string) {
  if (event.button !== 0 || !event.isPrimary || panOnly.value || cancelTechniqueDrag) return;
  finishPendingLyrics();
  const row = activeRow.value;
  if (!row) return;
  const svg = document.querySelector('.technique-svg') as SVGSVGElement | null;
  if (!svg) return;
  event.preventDefault();
  document.body.style.cursor = 'grabbing';
  const reset = () => {
    techniqueDropX.value = null;
    document.body.style.cursor = '';
  };
  const onMove = (moveEvent: PointerEvent) => {
    const rect = svg.getBoundingClientRect();
    const inside =
      moveEvent.clientX >= rect.left &&
      moveEvent.clientX <= rect.right &&
      moveEvent.clientY >= rect.top &&
      moveEvent.clientY <= rect.bottom;
    techniqueDropX.value = inside ? moveEvent.clientX - rect.left : null;
    document.body.style.cursor = inside ? 'crosshair' : 'grabbing';
  };
  const onUp = (upEvent: PointerEvent) => {
    reset();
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
    const maxBeat = staffWidth.value / beatWidth.value;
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
    if (techniqueView.value !== type) techniqueView.value = 'techniques';
    row.techniques.push(tech);
    commitTechniqueEdit(row);
  };
  trackTechniquePointer(event, onMove, onUp, reset);
}

const playheadX = computed<number | null>(() => {
  const row = activeRow.value;
  if (!row || !isPlaying.value) return null;
  const time = currentTime.value;
  if (time < row.startSeconds || time > row.endSeconds) return null;
  return ((time - row.startSeconds) / row.beatSeconds) * beatWidth.value;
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

function finishPendingLyrics() {
  if (editingLyric.value || lyricCommitTimer !== null) commitLyricsAndHide();
}

function selectRow(index: number) {
  finishPendingLyrics();
  activeRowIndex.value = index;
}

function collapseRow() {
  finishPendingLyrics();
  activeRowIndex.value = -1;
}

const rowSettings = computed(() => {
  void rawDataVersion.value;
  void activeRow.value;
  return { ...currentRawRow() };
});

const rowBeatNames = computed(() => {
  void rawDataVersion.value;
  const list = asDict(projectDocument?.打节拍).打节拍;
  const entries = Array.isArray(list) ? list : DEFAULT_BEAT_CONFIG.打节拍;
  return [...new Set([activeRow.value?.beatMethod ?? '', ...entries.map(item => String(asDict(item).名称 ?? ''))])];
});

function changeRowSetting(field: string, event?: Event) {
  const current = currentRawRow();
  if (!current) return;
  const input = event?.target as HTMLInputElement | undefined;
  const modes = ['纯音乐', '说唱', '纯朗读'];
  const value = input?.type === 'checkbox' ? input.checked :
    input?.type === 'range' || field === '调号' ? Number(input?.value) : input?.value;
  const bpm = field === '每分钟拍数';
  const next = bpm && Number(value) > 130 ? Number(value) * 2 - 130 : value;
  const delta = bpm && mode.value.includes('import') && input
    ? Number(next) - Number(current[field] ?? 120) : 0;
  for (const item of rawRowsArray()) {
    const row = asDict(item);
    if (input && !delta && row !== current) continue;
    if (field === '角色') {
      if (row['纯音乐']) continue;
      const roles = Array.isArray(row[field]) ? [...row[field]] : [];
      roles[0] = Array.isArray(current[field]) ? current[field][0] : activeRow.value?.role;
      row[field] = roles;
    } else {
      if (field === '纯音乐' && value && (!Array.isArray(row.乐器) || !row.乐器[0])) {
        row.乐器 = [...instrumentSlots.value];
      }
      if (modes.includes(field) && value) for (const key of modes) row[key] = false;
      row[field] = delta ? Math.max(40, Math.min(270, Number(row[field] ?? 120) + delta))
        : input ? next : current[field] ?? (bpm ? 120 : 60);
    }
  }
  refreshProjectViews(activeRow.value?.index ?? -1);
  rawDataVersion.value++;
  pushProjectHistory();
  saveTempProject();
}

function rawRowsArray(): unknown[] {
  const project = ensureProjectDocument();
  if (!Array.isArray(project['声乐曲'])) project['声乐曲'] = [];
  return project['声乐曲'] as unknown[];
}

function refreshProjectViews(selectRawIndex: number): void {
  const project = ensureProjectDocument();
  if (selectRawIndex < -1) selectRawIndex = -1;
  project['正在编辑的行的索引'] = selectRawIndex;
  const rowDoc = buildRowViews(project);
  rows.value = rowDoc.rows;
  activeRowIndex.value = rowDoc.editingIndex;
  lyric.value = rowDoc.rows[0]?.summary ?? '';
  refreshProjectPlan(project);
  clearExport();
}

function copyRow() {
  finishPendingLyrics();
  if (!projectDocument || !activeRow.value) return;
  const rawRows = rawRowsArray();
  const rawRow = rawRows[activeRow.value.index];
  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) return;
  copiedRow.value = JSON.parse(JSON.stringify(rawRow)) as Record<string, unknown>;
}

function pasteRow() {
  finishPendingLyrics();
  if (!projectDocument || !activeRow.value || !copiedRow.value) return;
  const rawRows = rawRowsArray();
  const target = rawRows[activeRow.value.index];
  if (!target || typeof target !== 'object' || Array.isArray(target)) return;
  const cloned = JSON.parse(JSON.stringify(copiedRow.value)) as Record<string, unknown>;
  for (const key of Object.keys(target as Record<string, unknown>)) {
    delete (target as Record<string, unknown>)[key];
  }
  const targetRecord = target as Record<string, unknown>;
  Object.assign(targetRecord, cloned);
  targetRecord['最后编辑时间'] = Date.now();
  refreshProjectViews(activeRow.value.index);
  pushProjectHistory();
  saveTempProject();
}

function deleteRow() {
  finishPendingLyrics();
  if (!projectDocument || !activeRow.value) return;
  const rawRows = rawRowsArray();
  if (rawRows.length <= 1) return;
  const deleteRawIndex = activeRow.value.index;
  rawRows.splice(deleteRawIndex, 1);
  refreshProjectViews(-1);
  pushProjectHistory();
  saveTempProject();
}

async function addSentence() {
  finishPendingLyrics();
  // A blank project already contains its first editable row.
  if (!activeRow.value || activeRow.value.notes.length || activeRowLyric.value.trim()) insertRow();
  await nextTick();
  if (lyricInput.value === document.activeElement) onLyricFocus();
  else focusLyric();
  lyricInput.value?.scrollIntoView({ block: 'center', inline: 'nearest' });
}

function insertRow() {
  finishPendingLyrics();
  const rawRows = rawRowsArray();
  const selectedRawIndex = activeRow.value ? activeRow.value.index : -1;
  let srcRawIndex = selectedRawIndex;
  if (selectedRawIndex === -1) {
    srcRawIndex = rawRows.length - 1;
  } else {
    for (let index = selectedRawIndex; index >= 0; index -= 1) {
      const candidate = rawRows[index];
      if (
        candidate &&
        typeof candidate === 'object' &&
        !Array.isArray(candidate) &&
        !(candidate as Record<string, unknown>)['纯音乐']
      ) {
        srcRawIndex = index;
        break;
      }
    }
  }
  const srcRow =
    srcRawIndex >= 0 &&
    rawRows[srcRawIndex] &&
    typeof rawRows[srcRawIndex] === 'object' &&
    !Array.isArray(rawRows[srcRawIndex])
      ? (rawRows[srcRawIndex] as Record<string, unknown>)
      : null;
  let pureSrcRow: Record<string, unknown> | null = srcRow;
  for (let index = srcRawIndex; index >= 0; index -= 1) {
    const candidate = rawRows[index];
    if (
      candidate &&
      typeof candidate === 'object' &&
      !Array.isArray(candidate) &&
      (candidate as Record<string, unknown>)['纯音乐'] === true
    ) {
      pureSrcRow = candidate as Record<string, unknown>;
      break;
    }
  }
  const language =
    srcRow && typeof srcRow['语种'] === 'string' ? srcRow['语种'] : languageAtCursor();
  const newRow = createBlankRow(
    language,
    selectedRawIndex === 0 && !sourceHasPhraseStart(srcRow),
    Date.now(),
  );
  if (srcRow) {
    for (const key of [
      '角色',
      '打节拍配置名称',
      '声乐曲音量',
      '编曲修饰音量',
      '打节拍旋律音量',
      '打节拍鼓音量',
      '被上面的人声滤波干湿比',
      '编曲修饰被人声滤波干湿比',
      '打节拍旋律被人声滤波干湿比',
      '打节拍鼓被人声滤波干湿比',
    ]) {
      if (srcRow[key] !== undefined) newRow[key] = JSON.parse(JSON.stringify(srcRow[key]));
    }
  }
  if (pureSrcRow && pureSrcRow['乐器'] !== undefined) {
    newRow['乐器'] = JSON.parse(JSON.stringify(pureSrcRow['乐器']));
  }
  const insertAt = selectedRawIndex === -1 ? rawRows.length : selectedRawIndex + 1;
  rawRows.splice(insertAt, 0, newRow);
  refreshProjectViews(insertAt);
  pushProjectHistory();
  saveTempProject();
}

function languageAtCursor(): string {
  return language.value || 'chinese';
}

function sourceHasPhraseStart(rawRow: Record<string, unknown> | null): boolean {
  if (!rawRow) return false;
  const auto = rawRow['自动谱曲'];
  return (
    !!auto &&
    typeof auto === 'object' &&
    !Array.isArray(auto) &&
    (auto as Record<string, unknown>)['自然段开始'] === true
  );
}

function copyScore() {
  if (!activeRow.value) return;
  void writeScoreNotesClipboard(activeRow.value.notes);
}

async function pasteScore() {
  if (!projectDocument || !activeRow.value) return;
  const copiedNotes = await readScoreNotesClipboard();
  if (!copiedNotes || copiedNotes.length === 0) return;
  const rawRows = rawRowsArray();
  const rawRow = rawRows[activeRow.value.index];
  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) return;
  const rawNotes = (rawRow as Record<string, unknown>)['音符'];
  if (!Array.isArray(rawNotes)) return;
  const count = Math.min(rawNotes.length, copiedNotes.length);
  for (let index = 0; index < count; index += 1) {
    const rawNote = rawNotes[index];
    const copied = copiedNotes[index];
    if (!rawNote || typeof rawNote !== 'object' || Array.isArray(rawNote)) continue;
    const target = rawNote as Record<string, unknown>;
    target['音高'] = copied.midi;
    target['时长'] = copied.durationBeats;
    target['左侧过度时长'] = copied.leftTransition;
    target['右侧过度时长'] = copied.rightTransition;
  }
  (rawRow as Record<string, unknown>)['最后编辑时间'] = Date.now();
  refreshProjectViews(activeRow.value.index);
  pushProjectHistory();
  saveTempProject();
}

function onCommentMouseOut(): void {
  commentHover.value = false;
  commentVersion.value += 1;
}

function rowCommentOf(row: RowView): string {
  void commentVersion.value;
  if (!projectDocument) return '';
  const rawRows = Array.isArray(projectDocument['声乐曲'])
    ? (projectDocument['声乐曲'] as unknown[])
    : [];
  const rawRow = rawRows[row.index];
  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) return '';
  const comment = (rawRow as Record<string, unknown>)['注释'];
  return typeof comment === 'string' ? comment : '';
}

function rowCommentTitle(row: RowView): string {
  const comment = rowCommentOf(row);
  if (!comment) return t('editor.rowCommentAddTitle');
  return `${comment}\r\n${t('editor.rowCommentEditTitle')}`;
}

function setRowComment(row: RowView, value: string): void {
  if (!projectDocument) return;
  const rawRows = Array.isArray(projectDocument['声乐曲'])
    ? (projectDocument['声乐曲'] as unknown[])
    : [];
  const rawRow = rawRows[row.index];
  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) return;
  (rawRow as Record<string, unknown>)['注释'] = value;
  commentVersion.value += 1;
}

function editRowComment(event: MouseEvent): void {
  const row = activeRow.value;
  if (!row) return;
  event.preventDefault();
  event.stopPropagation();
  const target = event.currentTarget as HTMLElement | null;
  const rect = target?.getBoundingClientRect();
  const input = document.createElement('input');
  input.type = 'text';
  const placeholder = t('editor.rowCommentPlaceholder');
  const current = rowCommentOf(row);
  input.value = current || placeholder;
  input.style.position = 'absolute';
  input.style.left = `${Math.round((rect?.right ?? 0) + 2)}px`;
  input.style.top = `${Math.round(rect?.top ?? 0)}px`;
  input.style.zIndex = '20000';
  document.body.appendChild(input);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    input.remove();
    document.removeEventListener('click', onClickOutside, true);
    document.removeEventListener('keyup', onKeyUp, true);
    document.body.focus();
  };
  const onClickOutside = (clickEvent: MouseEvent) => {
    if (clickEvent.target !== input) close();
  };
  const onKeyUp = (keyEvent: KeyboardEvent) => {
    if (keyEvent.key === 'Enter') close();
  };
  input.addEventListener('input', () => {
    const value = input.value === placeholder ? '' : input.value;
    setRowComment(row, value);
  });
  input.addEventListener('focus', () => {
    if (input.value === placeholder) input.select();
  });
  input.focus();
  document.addEventListener('click', onClickOutside, true);
  document.addEventListener('keyup', onKeyUp, true);
}

function applyBodyBackground() {
  if (typeof document === 'undefined') return;
  if (background.value === 'local') {
    document.body.style.backgroundImage = 'none';
    return;
  }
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
  const g2pEngine = getActiveG2PEngine();
  const backend = getActiveSynthesisBackend();
  const [healthResult, g2pResult] = await Promise.allSettled([
    backend.health ? backend.health() : requestHealth(),
    g2pEngine.init(),
    discoverSingers(),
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
  if (backendStatus.value !== 'online' && !localSingers.value.length) {
    welcomeError.value = true;
    welcomeErrorMessage.value = t('welcome.offline');
    return;
  }
  if (g2pResult.status === 'rejected') {
    welcomeError.value = true;
    welcomeErrorMessage.value =
      g2pResult.reason instanceof Error
        ? g2pResult.reason.message
        : String(g2pResult.reason);
    return;
  }
  if (backendStatus.value === 'offline' && localSingers.value.length) {
    singerId.value = localSingers.value[0].id;
  }
  restoreAvatarSettings();
  const savedTemplate = await loadTempProject();
  if (savedTemplate) {
    applyProjectDocument(savedTemplate, { resetHistory: true });
  } else {
    initializeBlankProject(true);
  }
  welcomeProgress.value = 100;
  await wait(120);
  welcomeDismissed.value = true;
}

function dismissWelcome() {
  welcomeDismissed.value = true;
}

let arrangeCopiedTrack: ArrangeTrackModel | null = null;

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function asDict(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function toNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readFieldInput(event: Event, kind: 'text' | 'number' | 'bool'): unknown {
  const input = event.target as HTMLInputElement | HTMLSelectElement | null;
  if (!input) return '';
  if (kind === 'bool') return (input as HTMLInputElement).checked;
  if (kind === 'number') return Number((input as HTMLInputElement).value);
  return input.value;
}

function setField(target: object | null | undefined, key: string, value: unknown): void {
  if (!target) return;
  (target as Record<string, unknown>)[key] = value;
}

function parseArrangement(raw: unknown): ArrangeTrackModel[] {
  const source = asDict(raw);
  const count = Math.max(0, Math.floor(toNumber(source['musica_array_length'], 0)));
  const tracks: ArrangeTrackModel[] = [];
  for (let index = 0; index < count; index += 1) {
    const prefix = `musica_${index}`;
    const slotCount = Math.max(
      1,
      Math.floor(toNumber(source[`${prefix}_user_define_instrument_count`], 1)),
    );
    const slots: ArrangeSlotModel[] = [];
    for (let slotIndex = 0; slotIndex < slotCount; slotIndex += 1) {
      slots.push({
        instrumentId: String(source[`${prefix}_user_define_instrument_${slotIndex}`] ?? '0'),
        red: Math.floor(toNumber(source[`${prefix}_user_define_instrument_red_${slotIndex}`], 255)),
        green: Math.floor(toNumber(source[`${prefix}_user_define_instrument_green_${slotIndex}`], 0)),
        blue: Math.floor(toNumber(source[`${prefix}_user_define_instrument_blue_${slotIndex}`], 0)),
      });
    }
    const noteCount = Math.max(
      0,
      Math.floor(toNumber(source[`${prefix}_user_define_music_sheet_length`], 0)),
    );
    const notes: ArrangeNoteModel[] = [];
    for (let noteIndex = 0; noteIndex < noteCount; noteIndex += 1) {
      const notePrefix = `${prefix}_user_define_music_sheet_${noteIndex}`;
      notes.push({
        instrumentIndex: Math.floor(toNumber(source[`${notePrefix}_instrument_index`], 0)),
        pitch: Math.floor(toNumber(source[`${notePrefix}_pitch`], 60)),
        startTimeKey: toNumber(source[`${notePrefix}_start`], 0),
        duration: toNumber(source[`${notePrefix}_duration`], 0.5),
        strength: toNumber(source[`${notePrefix}_strength`], 1),
      });
    }
    tracks.push({
      musicSheetType: String(source[`${prefix}_music_sheet_type`] || 'user_edit'),
      echoInstrument: String(source[`${prefix}_echo_instrument`] ?? '0'),
      echoVolume: toNumber(source[`${prefix}_echo_volume`], 1),
      name: String(source[`${prefix}_name`] || t('common.untitled')),
      note: String(source[`${prefix}_note`] || t('tool.arrangeNotePlaceholder')),
      color: String(source[`${prefix}_color`] || 'blue'),
      typeName: String(source[`${prefix}_type`] || ''),
      align: String(source[`${prefix}_align`] || 'left'),
      userDefine: {
        slots,
        volume: toNumber(source[`${prefix}_user_define_volume`], 1),
        alignPoint: toNumber(source[`${prefix}_user_define_align_point`], 0),
        notes,
      },
    });
  }
  return tracks;
}

function serializeArrangement(tracks: ArrangeTrackModel[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  out['musica_array_length'] = tracks.length;
  tracks.forEach((track, index) => {
    const prefix = `musica_${index}`;
    out[`${prefix}_music_sheet_type`] = track.musicSheetType;
    out[`${prefix}_user_define_volume`] = track.userDefine.volume;
    out[`${prefix}_user_define_align_point`] = track.userDefine.alignPoint;
    out[`${prefix}_user_define_instrument_count`] = track.userDefine.slots.length;
    track.userDefine.slots.forEach((slot, slotIndex) => {
      out[`${prefix}_user_define_instrument_${slotIndex}`] = slot.instrumentId;
      out[`${prefix}_user_define_instrument_red_${slotIndex}`] = slot.red;
      out[`${prefix}_user_define_instrument_green_${slotIndex}`] = slot.green;
      out[`${prefix}_user_define_instrument_blue_${slotIndex}`] = slot.blue;
    });
    out[`${prefix}_user_define_music_sheet_length`] = track.userDefine.notes.length;
    track.userDefine.notes.forEach((note, noteIndex) => {
      const notePrefix = `${prefix}_user_define_music_sheet_${noteIndex}`;
      out[`${notePrefix}_instrument_index`] = note.instrumentIndex;
      out[`${notePrefix}_pitch`] = note.pitch;
      out[`${notePrefix}_start`] = note.startTimeKey;
      out[`${notePrefix}_duration`] = note.duration;
      out[`${notePrefix}_strength`] = note.strength;
    });
    out[`${prefix}_echo_instrument`] = track.echoInstrument;
    out[`${prefix}_echo_volume`] = track.echoVolume;
    out[`${prefix}_name`] = track.name;
    out[`${prefix}_note`] = track.note;
    out[`${prefix}_color`] = track.color;
    out[`${prefix}_type`] = track.typeName;
    out[`${prefix}_align`] = track.align;
  });
  return out;
}

function normalizeBeatData(raw: unknown): Record<string, unknown> {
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

function renderableBeatNotes(value: unknown): BeatNoteModel[] {
  return Array.isArray(value) ? (value as BeatNoteModel[]) : [];
}

const arrangeSelectedTrack = computed(() => arrangePanel.value.tracks[arrangePanel.value.selected] ?? null);
const timbreSelected = computed(() => timbrePanel.value.list[timbrePanel.value.selected] ?? null);
const beatPatternList = computed<BeatPatternModel[]>(() => {
  const value = beatPanel.value.data['打节拍'];
  return Array.isArray(value) ? (value as BeatPatternModel[]) : [];
});
const beatCurrentPattern = computed(() => beatPatternList.value[beatPanel.value.selectedPattern] ?? null);
const beatCurrentNotes = computed(() => {
  const pattern = beatCurrentPattern.value;
  if (!pattern) return [];
  return renderableBeatNotes(
    beatPanel.value.selectedSection === 'intro' ? pattern['开始'] : pattern['音符数组'],
  );
});
const beatInstrumentNames = computed(() => {
  const names: string[] = [];
  for (const listKey of ['旋律乐器', '鼓乐器']) {
    const list = beatPanel.value.data[listKey];
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const name = asDict(item)['名称'];
      if (typeof name === 'string' && name && !names.includes(name)) names.push(name);
    }
  }
  return names;
});

function updateTimbreField(key: string, event: Event) {
  const item = timbreSelected.value;
  if (!item) return;
  const input = event.target as HTMLInputElement | HTMLSelectElement | null;
  if (!input) return;
  if (input instanceof HTMLInputElement && input.type === 'checkbox') item[key] = input.checked;
  else if (input instanceof HTMLInputElement && input.type === 'number') item[key] = Number(input.value);
  else item[key] = input.value;
}

function openToolPanel(kind: ToolPanelKind) {
  finishPendingLyrics();
  closeMarkerEditor();
  stopPlayback();
  const project = ensureProjectDocument();
  if (kind === 'arrange') {
    arrangePanel.value = { tracks: parseArrangement(project['编曲']), selected: 0 };
  } else if (kind === 'timbre') {
    const rawTimbres = Array.isArray(project['音色']) ? project['音色'] : [];
    const list = rawTimbres.length > 0 ? cloneValue(rawTimbres) : [cloneValue(asDict(createDefaultTimbre()))];
    const { opacity, whitening } = timbrePanel.value;
    previewError.value = '';
    oldToneNames = list.map(item => String(asDict(item).名称));
    timbrePanel.value = {
      list: list.map((item) => asDict(item)),
      selected: 0,
      opacity,
      whitening,
    };
  } else if (kind === 'beat') {
    previewError.value='';
    beatPanel.value = {
      data: normalizeBeatData(project['打节拍']),
      selectedPattern: 0,
      selectedSection: 'loop',
    };
    for (const pattern of beatPatternList.value) originalBeatNames.set(pattern, pattern.名称);
  } else if (kind === 'importAudio') {
    const raw = asDict(project['全局音频']);
    audioPanel.value = normalizeAudio(raw);
  } else if (kind === 'autocompose') {
    const eyes = getEyePresets(project).map((eye) => ({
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
      辅助数组: eye.aux.map((item) => ({
        开始: item.start,
        峰的: item.peakAt,
        结束: item.end,
        峰值: item.peak,
        左尖锐: item.leftSharp,
        右尖锐: item.rightSharp,
        增加: item.increase,
      })),
    }));
    const potentials = getPotentialPresets(project).map((curve) => ({
      m开始x: curve.start,
      m峰的x: curve.peakAt,
      m结束x: curve.end,
      m峰值: curve.peak,
      m左尖锐: curve.leftSharp,
      m右尖锐: curve.rightSharp,
      m增加: curve.increase,
    }));
    autoComposePanelState.value = {
      eyes,
      potentials,
      selectedEye: 0,
      selectedSegment: 0,
      selectedPotential: 0,
      tab: null,
      lines: composeDraft(project),
    };
  } else {
    const lang = currentRawRow()?.['语种'] ?? language.value;
    dictionaryLanguage.value =
      lang === 'english' || lang === 'japanese' || lang === 'cantonese' ? lang : 'chinese';
    dictionaryText.value = activeRowLyric.value;
  }
  toolPanel.value = kind;
  document.body.style.overflow = 'hidden';
}

function applyToolPanel(close: boolean) {
  const kind = toolPanel.value;
  if (!kind) return;
  const project = ensureProjectDocument();
  let changed = false;
  if (kind === 'arrange') {
    project['编曲'] = serializeArrangement(arrangePanel.value.tracks);
    changed = true;
  } else if (kind === 'timbre') {
    if (!commitTones(project)) return;
    stopPreview();
    try {
      localStorage.setItem(
        'supercharm.timbrePreview',
        JSON.stringify({ show: showAvatar.value, opacity: timbrePanel.value.opacity, whitening: timbrePanel.value.whitening }),
      );
    } catch {
      // ignore storage failures
    }
    changed = true;
  } else if (kind === 'beat') {
    stopPreview();
    const patterns = beatPatternList.value;
    const names = patterns.map(p=>p.名称.trim());
    if (names.some(n=>!n) || new Set(names).size!==names.length) {
      previewError.value=t('tool.beatNameError');
      return;
    }
    const replacements = new Map(patterns.map((p,i)=>[originalBeatNames.get(p),names[i]]));
    for(const item of rawRowsArray()){
      const row=asDict(item);
      const name=String(row.打节拍配置名称 ?? '');
      row.打节拍配置名称=replacements.get(name) ?? (names.includes(name) ? name : names[0]);
    }
    patterns.forEach((p,i)=>{p.名称=names[i];originalBeatNames.set(p,names[i]);});
    project['打节拍'] = cloneValue(beatPanel.value.data);
    refreshProjectViews(activeRow.value?.index ?? -1);
    rawDataVersion.value++;
    changed = true;
  } else if (kind === 'importAudio') {
    if (importingAudio?.readyState === FileReader.LOADING) {
      importingAudio.addEventListener('load', () => {
        if (toolPanel.value === 'importAudio') applyToolPanel(close);
      }, { once: true });
      return;
    }
    project['全局音频'] = normalizeAudio(audioPanel.value);
    changed = true;
  } else if (kind === 'autocompose' && autoComposePanelState.value) {
    saveComposeDraft(project, autoComposePanelState.value.lines);
    project['谱曲'] = {
      ...asDict(project['谱曲']),
      眼睛: cloneValue(autoComposePanelState.value.eyes),
      整体势: cloneValue(autoComposePanelState.value.potentials),
    };
    eyePresetVersion.value += 1;
    rawDataVersion.value += 1;
    changed = true;
  }
  if (changed) {
    clearExport();
    pushProjectHistory();
  }
  if (close) {
    toolPanel.value = null;
    document.body.style.overflow = '';
    saveTempProject();
  } else {
    saveTempProject();
  }
}

function closeToolPanel() {
  if (grabIndex.value !== null) { grabEditor.value?.save(); return; }
  const kind = toolPanel.value;
  if (kind === 'autocompose' && autoComposePanelState.value?.tab) {
    autoComposePanelState.value.tab = null;
    return;
  }
  applyToolPanel(true);
  if (kind === 'timbre') {
    refreshProjectPlan(ensureProjectDocument());
  }
}

function bumpRawData() {
  rawDataVersion.value += 1;
  clearExport();
  pushProjectHistory();
  saveTempProject();
}

function ensureRowAutoSettings(rawRow: Record<string, unknown>): Record<string, unknown> {
  let auto = rawRow['自动谱曲'];
  if (!auto || typeof auto !== 'object' || Array.isArray(auto)) {
    auto = {};
    rawRow['自动谱曲'] = auto;
  }
  return auto as Record<string, unknown>;
}

function toggleNoteBeatEnd(noteIndex: number) {
  const raw = currentRawRow();
  if (!raw) return;
  const rawNotes = Array.isArray(raw['音符']) ? raw['音符'] : [];
  const rawNote = rawNotes[noteIndex];
  if (!rawNote || typeof rawNote !== 'object' || Array.isArray(rawNote)) return;
  const auto = ensureRowAutoSettings(rawNote as Record<string, unknown>);
  auto['节拍结束'] = auto['节拍结束'] !== true;
  bumpRawData();
}

function selectEyeCurve(name: string) {
  const raw = currentRawRow();
  if (!raw) return;
  const auto = ensureRowAutoSettings(raw);
  auto['眼睛曲线名称'] = name;
  eyeDropdownOpen.value = false;
  bumpRawData();
}

function applyEyeCurveToAllRows() {
  if (!projectDocument) return;
  const rawRows = projectDocument['声乐曲'];
  if (!Array.isArray(rawRows)) return;
  const sourceName =
    typeof activeRowAutoSettings.value['眼睛曲线名称'] === 'string' &&
    activeRowAutoSettings.value['眼睛曲线名称']
      ? (activeRowAutoSettings.value['眼睛曲线名称'] as string)
      : activeEyePreset.value?.name ?? '';
  if (!sourceName) return;
  for (const row of rawRows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rawRow = row as Record<string, unknown>;
    if (rawRow['纯音乐'] === true) continue;
    ensureRowAutoSettings(rawRow)['眼睛曲线名称'] = sourceName;
  }
  bumpRawData();
}

function openAutoComposePanel() {
  eyeDropdownOpen.value = false;
  openToolPanel('autocompose');
}

function selectComposeStep(step: ComposeStep) {
  const state = autoComposePanelState.value;
  if (!state) return;
  if (step !== 'compose') {
    state.tab = step;
    return;
  }
  if (!window.confirm(t('toolbar.autoComposeTitle'))) return;
  applyToolPanel(true);
  runAutoCompose();
  saveTempProject();
}

function duplicateEye(index: number) {
  const state = autoComposePanelState.value;
  if (!state) return;
  const eye = cloneValue(state.eyes[index]);
  const name = eye.名称 + ' - ' + t('tool.copySuffix');
  eye.名称 = name;
  let n = 2;
  while (state.eyes.some(item => item.名称 === eye.名称)) eye.名称 = name + ' ' + n++;
  state.selectedEye = state.eyes.push(eye) - 1;
}

function renameEye(eye: AutoComposeEyeModel, event: Event) {
  const input = event.target as HTMLInputElement;
  const name = input.value.trim();
  const state = autoComposePanelState.value;
  if (!state || !name || state.eyes.some(item => item !== eye && item.名称 === name)) {
    input.value = eye.名称;
    return;
  }
  for (const line of state.lines) {
    if (line.auto.眼睛曲线名称 === eye.名称) line.auto.眼睛曲线名称 = name;
  }
  eye.名称 = name;
}

function autoComposeEyeAdd() {
  const state = autoComposePanelState.value;
  if (!state) return;
  state.eyes.push({
    名称: t('tool.eyePresetAdd') + (state.eyes.length + 1),
    注释: '',
    眼睛数组: [
      {
        开始: 0,
        峰的时间: 0.5,
        结束: 1,
        峰值: 0.7,
        左尖锐: 1,
        右尖锐: 1,
        开始基值: 0,
        结束基值: 0,
      },
    ],
    辅助数组: [],
  });
  state.selectedEye = state.eyes.length - 1;
  state.selectedSegment = 0;
}

function autoComposeEyeDelete(index: number) {
  const state = autoComposePanelState.value;
  if (!state || state.eyes.length <= 1) return;
  if (defaultEyeNames.includes(state.eyes[index].名称)) return;
  const [removed] = state.eyes.splice(index, 1);
  for (const line of state.lines) {
    if (line.auto.眼睛曲线名称 === removed.名称) line.auto.眼睛曲线名称 = '';
  }
  if (index <= state.selectedEye) state.selectedEye = Math.max(0, state.selectedEye - 1);
  state.selectedSegment = 0;
}

function autoComposeSegmentAdd() {
  const eye = autoComposeSelectedEye.value;
  if (!eye) return;
  eye.眼睛数组.push({
    开始: 0,
    峰的时间: 0.5,
    结束: 1,
    峰值: 0.7,
    左尖锐: 1,
    右尖锐: 1,
    开始基值: 0,
    结束基值: 0,
  });
  if (autoComposePanelState.value) {
    autoComposePanelState.value.selectedSegment = eye.眼睛数组.length - 1;
  }
}

function autoComposeSegmentDelete(index: number) {
  const eye = autoComposeSelectedEye.value;
  if (!eye || eye.眼睛数组.length <= 1) return;
  eye.眼睛数组.splice(index, 1);
  if (autoComposePanelState.value) {
    autoComposePanelState.value.selectedSegment = Math.max(
      0,
      Math.min(index, eye.眼睛数组.length - 1),
    );
  }
}

function autoComposePotentialAdd() {
  const state = autoComposePanelState.value;
  if (!state) return;
  state.potentials.push({
    m开始x: 0,
    m峰的x: 0.5,
    m结束x: 1,
    m峰值: 0.7,
    m左尖锐: 1,
    m右尖锐: 1,
    m增加: true,
  });
  state.selectedPotential = state.potentials.length - 1;
}

function autoComposePotentialDelete() {
  const state = autoComposePanelState.value;
  if (!state || state.potentials.length <= 1) return;
  state.potentials.splice(state.selectedPotential, 1);
  state.selectedPotential = Math.max(
    0,
    Math.min(state.selectedPotential, state.potentials.length - 1),
  );
}

const instrumentSlots = computed(() => {
  void rawDataVersion.value;
  const raw = rowSettings.value.乐器;
  return Array.from({ length: 5 }, (_, i) => String(
    (Array.isArray(raw) ? raw[i] : i === 0 ? raw : '') || (i === 0 ? 'MidiInstrument✾defalult✾72' : ''),
  ));
});
const instrumentOptions = computed(() => instruments.map(([id, zh, en]) => ({
  value: 'MidiInstrument✾defalult✾' + id,
  label: locale.value.startsWith('zh') ? zh : en,
})));

async function auditionInstrument(value: string) {
  stopPreview();
  const run = previewRun;
  const slot = parseInstrumentSlots(value)[0];
  if (!slot) return;
  try {
    const pitches = slot.pitch_override === null ? [48, 60, 72, 60, 62, 64] : [60];
    const pcm = await requestMidiSynthesis({
      format: 'supercharm-midi-request-v1', bpm: 88, program: slot.program,
      pitch_override: slot.pitch_override,
      notes: pitches.map((midi, i) => ({
        midi, duration_beats: pitches.length === 1 || i % 3 === 2 ? 1 : .5,
        rest: false, early_end_beats: 0,
      })),
    });
    if (run !== previewRun) return;
    const bytes = encodeWavPcm16(pcm, 16000);
    preview = new Audio(URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' })));
    preview.onended = stopPreview;
    await preview.play();
  } catch (error) {
    if (run !== previewRun) return;
    stopPreview();
    openPanel(t('panel.synthesizeFailed'), String(error));
  }
}

function changeInstrument(slot: number, event: Event) {
  const raw = currentRawRow();
  if (!raw) return;
  const slots = [...instrumentSlots.value];
  slots[slot] = (event.target as HTMLSelectElement).value;
  raw.乐器 = slots;
  refreshProjectViews(activeRow.value?.index ?? -1);
  rawDataVersion.value++;
  pushProjectHistory();
  saveTempProject();
  void auditionInstrument(slots[slot]);
}

function onTimbreSlotChange(slot: number, event: Event) {
  if (!projectDocument) return;
  const select = event.target as HTMLSelectElement | null;
  const raw = currentRawRow();
  if (!select || !raw) return;
  const rawIndex = activeRow.value?.index ?? 0;
  let roles = Array.isArray(raw['角色']) ? [...(raw['角色'] as unknown[])] : [];
  while (roles.length < 5) roles.push('');
  roles[slot] = select.value;
  raw['角色'] = roles;
  const rowDoc = buildRowViews(projectDocument);
  rows.value = rowDoc.rows;
  const nextIndex = rowDoc.rows.findIndex((item) => item.index === rawIndex);
  if (nextIndex >= 0) activeRowIndex.value = nextIndex;
  refreshProjectPlan();
  rawDataVersion.value += 1;
  clearExport();
  pushProjectHistory();
  saveTempProject();
}

function runAutoComposeRow() {
  const row = activeRow.value;
  if (!row || !projectDocument) return;
  if (row.notes.length === 0) return;
  const project = ensureProjectDocument();
  const rawRows = project['声乐曲'];
  if (!Array.isArray(rawRows)) return;
  const targetRaw = rawRows[row.index];
  if (!targetRaw || typeof targetRaw !== 'object' || Array.isArray(targetRaw)) return;
  const targetRecord = targetRaw as Record<string, unknown>;
  const vocalOrdinal = rawRows
    .slice(0, row.index)
    .filter((item) => item && typeof item === 'object' && (item as Record<string, unknown>)['纯音乐'] !== true)
    .length;
  const cloneProject = cloneValue(project);
  const outcome = autoComposeProject(cloneProject);
  const composedRows = Array.isArray(cloneProject['声乐曲'])
    ? (cloneProject['声乐曲'] as unknown[])
    : [];
  const targetText = typeof targetRecord['音节'] === 'string' ? targetRecord['音节'] : '';
  const targetLanguage = targetRecord['语种'];
  const composedVocals = composedRows.filter(
    (item) =>
      item &&
      typeof item === 'object' &&
      !Array.isArray(item) &&
      (item as Record<string, unknown>)['纯音乐'] !== true,
  );
  let composedTarget: unknown =
    composedVocals[Math.min(vocalOrdinal, Math.max(0, composedVocals.length - 1))] ?? null;
  if (targetText) {
    const matches = composedRows.filter((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
      const record = item as Record<string, unknown>;
      return record['音节'] === targetText && record['语种'] === targetLanguage;
    });
    if (matches.length > 0) {
      composedTarget = matches[Math.min(vocalOrdinal, matches.length - 1)];
    }
  }
  if (!composedTarget) {
    openPanel(t('tool.autoComposeTitle'), outcome.warnings.join('\n'));
    return;
  }
  rawRows[row.index] = cloneValue(composedTarget);
  const rowDoc = buildRowViews(project);
  rows.value = rowDoc.rows;
  const nextIndex = rowDoc.rows.findIndex((item) => item.index === row.index);
  if (nextIndex >= 0) activeRowIndex.value = nextIndex;
  refreshProjectPlan(project);
  rawDataVersion.value += 1;
  clearExport();
  pushProjectHistory();
  saveTempProject();
}

function arrangeAddTrack() {
  arrangePanel.value.tracks.push({
    musicSheetType: 'user_edit',
    echoInstrument: '0',
    echoVolume: 1,
    name: t('common.untitled'),
    note: t('tool.arrangeNotePlaceholder'),
    color: 'blue',
    typeName: '',
    align: 'left',
    userDefine: {
      slots: [{ instrumentId: '0', red: 255, green: 0, blue: 0 }],
      volume: 1,
      alignPoint: 0,
      notes: [],
    },
  });
  arrangePanel.value.selected = arrangePanel.value.tracks.length - 1;
}

function arrangeDeleteTrack() {
  const tracks = arrangePanel.value.tracks;
  if (tracks.length === 0) return;
  tracks.splice(arrangePanel.value.selected, 1);
  arrangePanel.value.selected = Math.max(0, Math.min(arrangePanel.value.selected, tracks.length - 1));
}

function arrangeCopyTrack() {
  const track = arrangeSelectedTrack.value;
  if (track) arrangeCopiedTrack = cloneValue(track);
}

function arrangePasteTrack() {
  if (!arrangeCopiedTrack) return;
  arrangePanel.value.tracks.push(cloneValue(arrangeCopiedTrack));
  arrangePanel.value.selected = arrangePanel.value.tracks.length - 1;
}

function arrangeInsertTrack() {
  arrangeAddTrack();
}

function arrangeAddSlot() {
  arrangeSelectedTrack.value?.userDefine.slots.push({
    instrumentId: '0',
    red: 0,
    green: 128,
    blue: 255,
  });
}

function arrangeRemoveSlot() {
  const slots = arrangeSelectedTrack.value?.userDefine.slots;
  if (slots && slots.length > 1) slots.pop();
}

function arrangeAddNote() {
  const track = arrangeSelectedTrack.value;
  if (!track) return;
  track.userDefine.notes.push({
    instrumentIndex: 0,
    pitch: 60,
    startTimeKey: 0,
    duration: 0.5,
    strength: 1,
  });
}

function setSlotColor(slot: ArrangeSlotModel | null | undefined, event: Event) {
  const input = event.target as HTMLInputElement | null;
  if (!slot || !input) return;
  const match = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(input.value);
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(input.value);
  const channels = match
    ? [Number(match[1]), Number(match[2]), Number(match[3])]
    : hex
      ? [parseInt(hex[1], 16), parseInt(hex[2], 16), parseInt(hex[3], 16)]
      : [255, 0, 0];
  slot.red = channels[0];
  slot.green = channels[1];
  slot.blue = channels[2];
}

function arrangeRemoveNote(index: number) {
  arrangeSelectedTrack.value?.userDefine.notes.splice(index, 1);
}

function uniqueBeatName(name: string) {
  let result = name;
  for (let i = 2; beatPatternList.value.some(p => p.名称 === result); i++) result = name + i;
  return result;
}

async function renderBeats(...args: Parameters<typeof import('./core/beatAudio').renderBeats>) {
  return (await import('./core/beatAudio')).renderBeats(...args);
}

async function previewBeat() {
  stopPreview();
  const pattern=beatCurrentPattern.value;
  if (!pattern) return;
  const run=previewRun;
  previewError.value='';
  previewBusy.value=true;
  try {
    const length=Math.min(120, Math.max(1, Number(pattern.开始长度) + 2*toNumber(pattern.周期长度,2)));
    const row={音符:[{时长:length}], 每分钟拍数:88, 打节拍配置名称:pattern.名称};
    const samples=await renderBeats([row],{...beatPanel.value.data,打节拍:[pattern]},Math.round(length*16000*60/88));
    if (run!==previewRun) return;
    if (!samples) throw new Error(t('panel.emptyLanes'));
    const bytes=encodeWavPcm16(Int16Array.from(samples,v=>32767*softLimitSample(v)),16000);
    preview=new Audio(URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer],{type:'audio/wav'})));
    preview.onended=stopPreview;
    await preview.play();
  } catch(error) {
    if (run===previewRun) {stopPreview(); previewError.value=String(error);}
  }
}

function beatAddPattern() {
  const patterns = beatPatternList.value;
  const template = patterns[beatPanel.value.selectedPattern];
  const next = cloneValue(
    template ?? {
      签名: '大市唱打节拍1.0',
      名称: t('common.untitled'),
      注释: '',
      颜色: 'blue',
      开始: [],
      开始长度: 0,
      音符数组: [],
    },
  );
  next.名称 = uniqueBeatName(next.名称);
  patterns.push(next);
  beatPanel.value.data['打节拍'] = patterns;
  beatPanel.value.selectedPattern = patterns.length - 1;
}

function beatDeletePattern() {
  const patterns = beatPatternList.value;
  if (patterns.length <= 1) return;
  const index = beatPanel.value.selectedPattern;
  patterns.splice(index, 1);
  beatPanel.value.selectedPattern = Math.max(0, Math.min(index, patterns.length - 1));
}

function beatAddNote() {
  const pattern = beatCurrentPattern.value;
  if (!pattern) return;
  const list = renderableBeatNotes(beatPanel.value.selectedSection === 'intro' ? pattern['开始'] : pattern['音符数组']);
  const instrument = beatInstrumentNames.value[0] ?? '';
  list.push({
    乐器名称: instrument,
    开始时间: 0,
    持续时间: 0.5,
    音高: 60,
    力度: 1,
    技巧数组: [],
    滤波单位是基频倍数不是绝对频率: false,
    滤波: {
      最小值y: -1,
      最大值y: 1,
      最小值x: 0,
      最大值x: 50,
      只能为正: false,
      控制点数组: [],
    },
  });
  if (beatPanel.value.selectedSection === 'intro') pattern['开始'] = list;
  else pattern['音符数组'] = list;
}

function beatRemoveNote(index: number) {
  const pattern = beatCurrentPattern.value;
  if (!pattern) return;
  const list = renderableBeatNotes(beatPanel.value.selectedSection === 'intro' ? pattern['开始'] : pattern['音符数组']);
  list.splice(index, 1);
  if (beatPanel.value.selectedSection === 'intro') pattern['开始'] = list;
  else pattern['音符数组'] = list;
}

function beatExportConfig() {
  const pattern = beatCurrentPattern.value;
  if (!pattern) return;
  saveLegacyTextFile(`${pattern['名称'] || t('common.untitled')}.json`, JSON.stringify(pattern, null, 1));
}

function beatImportConfig(event: Event) {
  const input = event.target as HTMLInputElement | null;
  const file = input?.files?.[0];
  if (!file) return;
  void file.text().then((text) => {
    try {
      const parsed = JSON.parse(text) as BeatPatternModel;
      if (!parsed || typeof parsed !== 'object') return;
      if (!Array.isArray(parsed['开始'])) parsed['开始'] = [];
      if (!Array.isArray(parsed['音符数组'])) parsed['音符数组'] = [];
      if (typeof parsed['开始长度'] !== 'number') parsed['开始长度'] = 0;
      const patterns = beatPatternList.value;
      parsed.名称 = uniqueBeatName(String(parsed.名称 || file.name));
      patterns.push(parsed);
      beatPanel.value.data['打节拍'] = patterns;
      beatPanel.value.selectedPattern = patterns.length - 1;
    } catch (error) {
      openPanel(t('tool.beatTitle'), error instanceof Error ? error.message : String(error));
    }
    if (input) input.value = '';
  });
}

function onImportAudioFile(event: Event) {
  const input = event.target as HTMLInputElement | null;
  const file = input?.files?.[0];
  if (!file) return;
  importingAudio?.abort();
  const reader = new FileReader();
  importingAudio = reader;
  reader.onerror = () => openPanel(t('panel.openFailed'), file.name);
  reader.onload = () => {
    audioPanel.value['原始数据'] = typeof reader.result === 'string' ? reader.result.split(',')[1] : '';
    audioPanel.value['文件名'] = file.name;
  };
  reader.readAsDataURL(file);
  if (input) input.value = '';
}

function exportGlobalAudio() {
  const raw = globalPreview.value;
  if (typeof raw !== 'string' || !raw) return;
  const link = document.createElement('a');
  link.href = raw;
  link.download = String(audioPanel.value['文件名'] || 'audio');
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function clearGlobalAudio() {
  importingAudio?.abort();
  audioPanel.value['原始数据'] = '';
  audioPanel.value['文件名'] = null;
}

const grabEditor = ref<InstanceType<typeof TimbreGrab> | null>(null);
const grabIndex = ref<number | null>(null);
const grabDraft = ref<Record<string, unknown>>({});
function startGrab(index:number, draft:Record<string, unknown> = {}) {
  grabDraft.value = draft;
  grabIndex.value = index;
}
function finishGrab() {
  grabIndex.value = null;
  grabDraft.value = {};
}
function downloadGrabDraft(data:Record<string, unknown>) {
  saveLegacyTextFile(t('tool.grab') + '.dsc_timbre_grab', JSON.stringify(data));
}
const toneUpload = ref<HTMLInputElement>();
const toneClipboard = ref<Record<string, unknown> | null>(null);
const showAvatar = ref(false);
function restoreAvatarSettings() {
  try {
    const saved = asDict(JSON.parse(localStorage.getItem('supercharm.timbrePreview') ?? '{}'));
    showAvatar.value = Boolean(saved.show);
    timbrePanel.value.opacity = toNumber(saved.opacity, .6);
    timbrePanel.value.whitening = toNumber(saved.whitening, .3);
  } catch {
    showAvatar.value = false;
  }
}
const avatar = computed(() => {
  void rawDataVersion.value;
  const tones = projectDocument?.['音色'];
  const selected = toolPanel.value === 'timbre' ? timbreSelected.value :
    Array.isArray(tones) ? tones.find(tone => tone.名称 === activeRow.value?.role) ?? tones[0] : null;
  return showAvatar.value && selected?.头像 ? 'data:image/png;base64,' + selected.头像 : '';
});
let oldToneNames: string[] = [];
const previewBusy = ref(false);
const previewError = ref('');
let preview: HTMLAudioElement | null = null;
let previewRun = 0;
function stopPreview() {
  ++previewRun;
  if (preview) {
    preview.pause();
    URL.revokeObjectURL(preview.src);
    preview = null;
  }
  previewBusy.value = false;
}
async function auditionTone() {
  stopPreview();
  const run = previewRun;
  const tone = timbreSelected.value;
  if (!tone) return;
  previewError.value = '';
  previewBusy.value = true;
  try {
    const doc = createBlankProject();
    doc.音色 = [cloneValue(tone)];
    const row = (doc.声乐曲 as Record<string, unknown>[])[0];
    row.角色 = [tone.名称, '', '', '', ''];
    applyLyricWithG2P(row, '啊', 'chinese');
    Object.assign((row.音符 as object[])[0], { 时长: 1.5, 音高: 60 });
    const plan = createPlanForProject(doc);
    if (!plan?.requests.length) throw new Error(t('panel.playHint'));
    const audio = await getActiveSynthesisBackend().synthesizeRequest(plan.requests[0]);
    if (run !== previewRun) return;
    preview = new Audio(URL.createObjectURL(audio));
    preview.onended = stopPreview;
    await preview.play();
  } catch (e) {
    if (run === previewRun) {
      stopPreview();
      previewError.value = String(e);
    }
  }
}

function uniqueTone(name: string) {
  let next = name;
  for (let n = 2; timbrePanel.value.list.some(tone => tone.名称 === next); n++) next = name + n;
  return next;
}

function newRecordedVoice() {
  const voice = createDefaultTimbre();
  asDict(voice.滤波).控制点数组 = [];
  return voice;
}

const addingZhao = ref(false);
const hasThicknessVoice = computed(() => timbrePanel.value.list.some(tone => tone.类型 === '厚度'));
async function addZhaoVoice() {
  if (addingZhao.value || hasThicknessVoice.value) return;
  const state = timbrePanel.value;
  addingZhao.value = true;
  previewError.value = '';
  try {
    const response = await fetch('/data/unfiltered-vocal-source.bin');
    if (!response.ok) throw new Error(t('panel.openFailed'));
    const data = createThicknessData(await response.arrayBuffer());
    if (!readThickness(data)) throw new Error(t('tool.unsupportedThickness'));
    if (toolPanel.value !== 'timbre' || state !== timbrePanel.value || hasThicknessVoice.value) return;
    state.selected = state.list.push({
      ...newRecordedVoice(), 类型: '厚度', 名称: uniqueTone('赵磊'),
      注释: t('tool.zhaoDescription'), 音色: { 数据: data },
    }) - 1;
  } catch (error) {
    previewError.value = String(error);
  } finally {
    addingZhao.value = false;
  }
}

function saveGrab(data: Record<string, unknown>) {
  const state = timbrePanel.value;
  const index = grabIndex.value;
  if (index === null) return;
  if (index < 0) {
    const fresh = newRecordedVoice();
    fresh.名称 = uniqueTone(t('tool.grab'));
    fresh.注释 = String(data.原始文件名);
    state.selected = state.list.push(fresh) - 1;
  }
  Object.assign(state.list[index < 0 ? state.selected : index], { 类型: '攫取', 音色: data });
  finishGrab();
}

async function importTones() {
  const input = toneUpload.value;
  if (!input?.files) return;
  previewError.value = '';
  const state = timbrePanel.value;
  for (const file of Array.from(input.files)) {
    try {
      const data = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
      if (data && Array.isArray(data.N倍频数组)) {
        if (!data.原始数据 || !data.N倍频数组.every(isDraftBand))
          throw new Error(t('tool.noBands'));
        if (!data.N倍频数组.length || !data.N倍频数组.every(isBand)) {
          if (input.files.length !== 1) throw new Error(t('tool.noBands'));
          startGrab(-1,data);
        } else {
          startGrab(-1);
          saveGrab(data);
        }
      } else {
        if (data?.签名 !== '大市唱音色1.0' || !data.音色 || typeof data.音色 !== 'object')
          throw new Error(t('panel.openFailed'));
        data.名称 = uniqueTone(String(data.名称 || file.name));
        state.selected = state.list.push(data) - 1;
      }
    } catch (e) { previewError.value = file.name + ' ' + String(e); }
  }
  input.value = '';
}
function exportTone(grab = false) {
  const item = timbreSelected.value;
  if (!item) return;
  downloadBlob(new Blob([JSON.stringify(grab ? item.音色 : item)], { type: 'application/json' }),
    String(item.名称) + (grab ? '.dsc_timbre_grab' : '.dsc.timbre'));
}
function choosePortrait(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  const tone = timbreSelected.value;
  if (!file || !tone) return;
  const reader = new FileReader();
  reader.onload = () => {
    tone.头像 = String(reader.result).split(',')[1];
    showAvatar.value = true;
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function pasteTone() {
  if (!toneClipboard.value) return;
  const copy = cloneValue(toneClipboard.value);
  copy.名称 = uniqueTone(String(copy.名称) + ' - ' + t('tool.copySuffix'));
  timbrePanel.value.selected = timbrePanel.value.list.push(copy) - 1;
}

function commitTones(project: Record<string, unknown>) {
  const names = timbrePanel.value.list.map(tone => String(tone.名称 ?? '').trim());
  if (names.some(name => !name) || new Set(names).size !== names.length) {
    previewError.value = t('tool.toneNameError');
    return false;
  }
  timbrePanel.value.list.forEach((tone,i) => { tone.名称 = names[i]; });
  for (const row of rawRowsArray()) {
    const roles = asDict(row).角色;
    if (!Array.isArray(roles)) continue;
    roles.forEach((role,i) => {
      if (!role) return;
      const pos = oldToneNames.indexOf(role);
      if (pos >= 0) roles[i] = names[pos];
      else if (!names.includes(role)) roles[i] = i === 0 ? names[0] : '';
    });
  }
  oldToneNames = names;
  project.音色 = cloneValue(timbrePanel.value.list);
  rawDataVersion.value += 1;
  refreshProjectViews(activeRow.value?.index ?? -1);
  return true;
}

function addTimbre() {
  const fresh = cloneValue(asDict(createDefaultTimbre()));
  fresh['名称'] = uniqueTone(t('common.untitled'));
  timbrePanel.value.list.push(fresh);
  timbrePanel.value.selected = timbrePanel.value.list.length - 1;
}

function copyTimbre() {
  toneClipboard.value = cloneValue(timbreSelected.value);
}

function deleteTimbre() {
  if (timbrePanel.value.list.length <= 1) return;
  const index = timbrePanel.value.selected;
  oldToneNames.splice(index, 1);
  timbrePanel.value.list.splice(index, 1);
  timbrePanel.value.selected = Math.max(0, Math.min(index, timbrePanel.value.list.length - 1));
}

function openPanel(title: string, body = '') {
  if (/SUPERCHARM_(TIMIDITY|SF2)/.test(body)) body = t('tool.midiUnavailable');
  panel.value = { title, body };
}

function updateHistoryButtons() {
  canUndo.value = projectHistory.canUndo;
  canRedo.value = projectHistory.canRedo;
}

function pushProjectHistory() {
  if (!projectDocument) return;
  projectHistory.push(projectDocument);
  updateHistoryButtons();
}

function resetProjectHistory() {
  if (projectDocument) projectHistory.reset(projectDocument);
  updateHistoryButtons();
}

function ensureProjectDocument(): Record<string, unknown> {
  if (!projectDocument) {
    projectDocument = createBlankProject({
      language: language.value || 'chinese',
      title: songTitle.value.trim() ? songTitle.value : '',
      now: Date.now(),
    });
  }
  return projectDocument;
}

function fileNameForProject(project: Record<string, unknown>): string {
  const rawName =
    typeof project['文件名'] === 'string' && project['文件名']
      ? project['文件名']
      : typeof project['歌曲名称'] === 'string' && project['歌曲名称']
        ? project['歌曲名称']
        : t('common.untitled');
  const fileName = rawName.replace(/[\\/:*?"<>|]+/g, '_');
  return fileName.toLowerCase().endsWith('.dsc') ? fileName : `${fileName}.dsc`;
}

function applyProjectDocument(
  project: Record<string, unknown>,
  options: { fileName?: string; resetHistory?: boolean } = {},
): void {
  projectDocument = project;
  rawDataVersion.value++;
  fileAuthor.value = typeof project['作者'] === 'string' ? project['作者'] : '';
  fileOrganization.value = typeof project['组织'] === 'string' ? project['组织'] : '';
  fileDescription.value = typeof project['说明'] === 'string' ? project['说明'] : '';
  const title = project['歌曲名称'];
  songTitle.value = typeof title === 'string' ? title : '';
  const rowDoc = buildRowViews(project);
  rows.value = rowDoc.rows;
  activeRowIndex.value = rowDoc.rows.length === 0 ? 0 : rowDoc.editingIndex;
  if (rowDoc.rows.length > 0) {
    const activeView = rowDoc.rows[activeRowIndex.value] ?? rowDoc.rows[0];
    const rawRow = Array.isArray(project['声乐曲']) ? project['声乐曲'][activeView.index] : null;
    if (
      rawRow &&
      typeof rawRow === 'object' &&
      !Array.isArray(rawRow) &&
      typeof (rawRow as Record<string, unknown>)['语种'] === 'string'
    ) {
      language.value = (rawRow as Record<string, unknown>)['语种'] as string;
    }
  }
  lyric.value = rowDoc.rows[0]?.summary ?? '';
  refreshProjectPlan(project);
  if (options.fileName !== undefined) openFileName.value = options.fileName;
  clearExport();
  if (options.resetHistory !== false) resetProjectHistory();
}

function saveTempProject(): void {
  if (!projectDocument) return;
  projectDocument['歌曲名称'] = songTitle.value;
  try {
    void saveTemporary(JSON.stringify(projectDocument)).then(
      () => { tempFailed.value = false; },
      () => { tempFailed.value = true; },
    );
  } catch {
    tempFailed.value = true;
  }
}

function clearTempProject(): void {
  try {
    clearTemporary();
    tempFailed.value = false;
  } catch {
    // ignore storage failures
  }
}

async function loadTempProject(): Promise<Record<string, unknown> | null> {
  try {
    const text = await readTemporary();
    if (!text) return null;
    const project = JSON.parse(text) as unknown;
    if (project && typeof project === 'object' && !Array.isArray(project)) {
      return project as Record<string, unknown>;
    }
  } catch {
    // ignore broken saved template
  }
  return null;
}

function initializeBlankProject(resetHistory = true): void {
  const blank = createBlankProject({ language: 'chinese', title: '', now: Date.now() });
  applyProjectDocument(blank, { resetHistory });
  language.value = 'chinese';
  openFileName.value = '';
  exportName.value = `${t('common.untitled')}.wav`;
  statusText.value = '';
}

function newProject(): void {
  if (busy.value || converting.value) return;
  stopPlayback();
  clearTempProject();
  closePanel();
  fileInfoOpen.value = false;
  initializeBlankProject(true);
  editingLyric.value = false;
  lyricEditOrigin = null;
}

function undoProject(): void {
  if (busy.value || converting.value) return;
  const previous = projectHistory.undo();
  updateHistoryButtons();
  if (previous && typeof previous === 'object' && !Array.isArray(previous)) {
    stopPlayback();
    applyProjectDocument(previous as Record<string, unknown>, { resetHistory: false });
    saveTempProject();
  }
}

function redoProject(): void {
  if (busy.value || converting.value) return;
  const next = projectHistory.redo();
  updateHistoryButtons();
  if (next && typeof next === 'object' && !Array.isArray(next)) {
    stopPlayback();
    applyProjectDocument(next as Record<string, unknown>, { resetHistory: false });
    saveTempProject();
  }
}

function tempSaveProject(): void {
  finishPendingLyrics();
  ensureProjectDocument();
  saveTempProject();
}

function closePanel() {
  panel.value = null;
}

function openHelpPanel() {
  iframePanel.value = 'help';
}

function closeHelpPanel() {
  if (iframePanel.value === 'help') iframePanel.value = null;
}

function openGithubPanel() {
  iframePanel.value = 'github';
}

function closeGithubPanel() {
  if (iframePanel.value === 'github') iframePanel.value = null;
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

let lyricCommitTimer: number | null = null;
let lyricPointerInside = false;

function cancelLyricCommit() {
  if (lyricCommitTimer !== null) {
    window.clearTimeout(lyricCommitTimer);
    lyricCommitTimer = null;
  }
}

function commitLyricsAndHide() {
  cancelLyricCommit();
  lyricPreview.value = null;
  // Vue defers v-model updates during composition. Read the visible text on commit.
  if (editingLyric.value && lyricInput.value) activeRowLyric.value = lyricInput.value.value;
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

function scheduleLyricCommit() {
  cancelLyricCommit();
  lyricCommitTimer = window.setTimeout(() => {
    lyricCommitTimer = null;
    commitLyricsAndHide();
  }, 200);
}

function onLyricFocus() {
  cancelLyricCommit();
  const wasEditing = editingLyric.value && lyricEditOrigin !== null;
  editingLyric.value = true;
  if (wasEditing) return;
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
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key !== 'Enter' && event.key !== 'Escape') return;
  event.preventDefault();
  lyricInput.value?.blur();
  commitLyricsAndHide();
}

function onLyricBlur(event: FocusEvent) {
  if (!editingLyric.value) return;
  const related = event.relatedTarget as Node | null;
  if ((related && lyricsBlockRef.value?.contains(related)) || lyricPointerInside) {
    return;
  }
  scheduleLyricCommit();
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
  applyLyricWithG2P(target, text, lang);
  target['最后编辑时间'] = Date.now();
  projectDocument['正在编辑的行的索引'] = rawIndex;
  const rowDoc = buildRowViews(projectDocument);
  rows.value = rowDoc.rows;
  const viewIndex = rowDoc.rows.findIndex((row) => row.index === rawIndex);
  activeRowIndex.value = viewIndex >= 0 ? viewIndex : 0;
  lyric.value = rowDoc.rows[0]?.summary ?? '';
  refreshProjectPlan();
  clearExport();
  pushProjectHistory();
  saveTempProject();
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
  stopPreview();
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
    const g2pEngine = getActiveG2PEngine();
    if (!g2pEngine.isReady()) await g2pEngine.init();
    applyProjectDocument(project, { fileName: file.name, resetHistory: true });
    const result = plan.value;
    if (!result) throw new Error(t('panel.playHint'));
    exportName.value = `${file.name.replace(/\.dsc$/i, '')}.wav`;
    statusText.value = `${t('status.loaded')} ${file.name}: ${result.requests.length} ${t('status.lane')} / ${result.stats.notes} ${t('status.note')} / ${result.totalSeconds.toFixed(2)} ${t('status.second')}`;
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
  currentPlan: BackendPlan,
  imported?: GlobalLane,
  beat?: Float64Array,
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
  if (imported && !beat && !currentPlan.requests.length && !currentPlan.instruments?.length) {
    length = Math.max(1, imported.samples.length + imported.offset);
  }
  const sum = new Float64Array(length);
  if (imported) mixGlobalAudio(sum, imported);
  if (beat) {
    for (let i = 0; i < Math.min(beat.length, sum.length); i++) sum[i] += beat[i];
  }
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
  const currentPlan = plan.value;
  if (!currentPlan) throw new Error(t('panel.playHint'));
  if (exportBlob.value && exportUrl.value) return;
  const backend =
    getSynthesisBackend(currentPlan.backendId) ?? getActiveSynthesisBackend();
  const selectedMode = mode.value;
  const run = synthRun;
  const withImport = selectedMode.includes('import');
  const importOnly = selectedMode === 'import_global_audio';
  const withVoice = selectedMode.includes('vocal');
  const requests = withVoice ? currentPlan.requests : [];
  const unsupported = requests.map(asDict).find(r => r.unsupportedThickness !== undefined);
  const singer = selectedSinger.value;
  if (!singer && unsupported) throw new Error(t('tool.unsupportedThickness') + ' · ' + unsupported.unsupportedThickness);
  const [decoded, instrumentLanes, imported, beat] = await Promise.all([
    Promise.all(
      requests.map(async (request) => {
        const { notes, pitch_notes, total_seconds } = asDict(request);
        const blob = singer
          ? await requestBackendSynthesis('singer-' + singer.id, { notes, pitch_notes, total_seconds })
          : await backend.synthesizeRequest(request);
        return decodeWavPcm16(await blob.arrayBuffer());
      }),
    ),
    synthesizeInstruments(importOnly || selectedMode === 'beat' ? [] : currentPlan.instruments ?? []),
    withImport ? decodeGlobalAudio(asDict(projectDocument?.全局音频)) : undefined,
    beatMode.value ? renderBeats(projectDocument?.声乐曲,normalizeBeatData(projectDocument?.打节拍),currentPlan.totalSamples) : undefined,
  ]);
  if (run !== synthRun || selectedMode !== mode.value || currentPlan !== plan.value) return;
  if (!beat && !imported && decoded.length === 0 && instrumentLanes.length === 0) throw new Error(t('panel.emptyLanes'));
  instrumentSoloSamples.clear();
  for (const lane of instrumentLanes) {
    instrumentSoloSamples.set(lane.row.row_index, lane.samples);
  }
  const sampleRate = decoded[0]?.sampleRate ?? 16000;
  const mixed = mixPlanAudio(decoded, instrumentLanes, currentPlan, imported, beat);
  mixedSamplesCache = mixed;
  waveformVersion.value += 1;
  const wav = encodeWavPcm16(mixed, sampleRate);
  const blob = new Blob([wav.buffer as ArrayBuffer], { type: 'audio/wav' });
  if (exportUrl.value) URL.revokeObjectURL(exportUrl.value);
  exportBlob.value = blob;
  exportUrl.value = URL.createObjectURL(blob);
  const laneCount = decoded.length + instrumentLanes.length + (imported ? 1 : 0) + (beat ? 1 : 0);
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

function projectBaseName(project: Record<string, unknown>): string {
  return fileNameForProject(project).replace(/\.dsc$/i, '');
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function saveLegacyTextFile(fileName: string, content: string) {
  downloadBlob(
    new Blob([`\uFEFF${content}`], { type: 'text/plain;charset=utf-8' }),
    fileName,
  );
}

function downloadMidi() {
  const project = ensureProjectDocument();
  project['歌曲名称'] = songTitle.value.trim();
  const bytes = buildMidiFile(project);
  downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/midi' }), t('download.midiFileName'));
  showDownloadMenu.value = false;
}

function downloadSimplifiedProject() {
  const project = ensureProjectDocument();
  project['歌曲名称'] = songTitle.value.trim();
  const simplified = buildSimplifiedProject(project);
  saveLegacyTextFile(
    `${projectBaseName(project)}${t('download.simplifiedSuffix')}.dsc`,
    JSON.stringify(simplified, null, 1),
  );
  showDownloadMenu.value = false;
}

function downloadUfdata() {
  const project = ensureProjectDocument();
  project['歌曲名称'] = songTitle.value.trim();
  saveLegacyTextFile(`${projectBaseName(project)}.ufdata`, buildUfdata(project));
  showDownloadMenu.value = false;
}

function downloadSongFilterImage() {
  const project = ensureProjectDocument();
  const rawRows = Array.isArray(project['声乐曲']) ? project['声乐曲'] : [];
  if (rawRows.length === 1) {
    const only = rawRows[0];
    if (only && typeof only === 'object' && Array.isArray((only as Record<string, unknown>)['音符'])) {
      if (((only as Record<string, unknown>)['音符'] as unknown[]).length === 0) return;
    }
  }
  const totalFrames = plan.value?.totalSamples ?? 0;
  const width = Math.max(1, Math.ceil(totalFrames / 64));
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = 'rgb(255,255,255)';
  context.fillRect(0, 0, width, height);
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, `${t('download.filterFileName')}.png`);
  }, 'image/png');
  showDownloadMenu.value = false;
}

async function downloadAutoInstrument() {
  if (!plan.value) {
    openPanel(t('panel.play'), t('panel.playHint'));
    return;
  }
  const instruments = plan.value.instruments ?? [];
  if (instruments.length === 0) return;
  if (busy.value) return;
  const run = ++synthRun;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  try {
    const lanes = await synthesizeInstruments(instruments);
    let length = 0;
    for (const lane of lanes) {
      length = Math.max(length, Math.round(lane.row.start_seconds * 16000) + lane.samples.length);
    }
    const mix = new Float64Array(length);
    for (const lane of lanes) {
      const start = Math.round(lane.row.start_seconds * 16000);
      for (let index = 0; index < lane.samples.length; index += 1) {
        mix[start + index] += lane.samples[index];
      }
    }
    const pcm = new Int16Array(length);
    for (let index = 0; index < length; index += 1) {
      const value = Math.max(-1, Math.min(1, softLimitSample(mix[index])));
      pcm[index] = Math.max(-32768, Math.min(32767, Math.trunc(value * 32767)));
    }
    const wav = encodeWavPcm16(pcm, 16000);
    if (run !== synthRun) return;
    const project = ensureProjectDocument();
    project['歌曲名称'] = songTitle.value.trim();
    downloadBlob(
      new Blob([wav.buffer as ArrayBuffer], { type: 'audio/wav' }),
      `${projectBaseName(project)}${t('download.autoInstrumentSuffix')}`,
    );
  } catch (error) {
    if (run === synthRun) {
      statusText.value = '';
      openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
    }
  } finally {
    if (run === synthRun) busy.value = false;
  }
  showDownloadMenu.value = false;
}

function downloadProject() {
  const project = ensureProjectDocument();
  project['歌曲名称'] = songTitle.value.trim();
  const withExt = fileNameForProject(project);
  const blob = new Blob([`\uFEFF${JSON.stringify(project, null, 1)}`], {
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
  refreshProjectPlan();
  clearExport();
  pushProjectHistory();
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

let enlargedSlider: HTMLInputElement | null = null;
let sliderStep = 1;

function resetSlider() {
  enlargedSlider?.style.removeProperty('width');
  enlargedSlider = null;
  sliderStep = 1;
}

let lastTap: PointerEvent | undefined;
let lastTouchGrow = -Infinity;

function onSliderTap(event: PointerEvent) {
  if (event.pointerType !== 'touch') return;
  if (lastTap && lastTap.target === event.target && event.timeStamp - lastTap.timeStamp < 350 &&
      Math.hypot(event.clientX - lastTap.clientX, event.clientY - lastTap.clientY) < 20) {
    lastTouchGrow = event.timeStamp;
    lastTap = undefined;
    enlargeSlider(event);
  } else {
    lastTap = event;
  }
}

function enlargeSlider(event: MouseEvent) {
  if (event.type === 'dblclick' && event.timeStamp - lastTouchGrow < 500) return;
  const slider = event.target;
  if (!(slider instanceof HTMLInputElement) || !slider.matches('.retro-range:enabled')) return;
  if (slider !== enlargedSlider) resetSlider();
  enlargedSlider = slider;
  sliderStep = Math.min(6, sliderStep + 1);
  slider.style.width = 96 * sliderStep + 'px';
}

watch(activeRowIndex, resetSlider);

onMounted(() => {
  document.addEventListener('click', event => {
    // Commit before toolbar handlers can rebuild the view from stale project data.
    if (event.target instanceof Node && !lyricsBlockRef.value?.contains(event.target)) {
      finishPendingLyrics();
    }
    if (event.target !== enlargedSlider) resetSlider();
  }, true);
  const legacyWindow = window as unknown as Record<string, unknown>;
  legacyWindow.closeHelpPanel = closeHelpPanel;
  legacyWindow.closeGithubPanel = closeGithubPanel;
  void runStartup();
  const syncModifierKeys = (event: KeyboardEvent | MouseEvent) => {
    modifierKeys.value = {
      shift: event.shiftKey,
      ctrl: event.ctrlKey,
      alt: event.altKey,
    };
  };
  window.addEventListener('keydown', (event) => {
    syncModifierKeys(event);
    if (event.key !== 'Escape' || event.repeat || event.defaultPrevented) return;
    if (event.isComposing || event.keyCode === 229) return;
    if (!welcomeDismissed.value || panel.value || iframePanel.value) return;
    if (diction.value) return;
    if (toolPanel.value) closeToolPanel();
    else if (markerEditor.value) closeMarkerEditor();
    else if (fileInfoOpen.value) closeFileInfo();
    else if (eyeDropdownOpen.value) eyeDropdownOpen.value = false;
    else if (activeRow.value) collapseRow();
  });
  window.addEventListener('pagehide', finishPendingLyrics);
  window.addEventListener('keyup', syncModifierKeys);
  window.addEventListener('pointermove', syncModifierKeys);
  window.addEventListener('blur', () => {
    modifierKeys.value = { shift: false, ctrl: false, alt: false };
  });
  document.addEventListener(
    'pointerdown',
    (event) => {
      const target = event.target as Node | null;
      if (
        eyeDropdownOpen.value &&
        eyeDropdownRef.value &&
        target &&
        !eyeDropdownRef.value.contains(target)
      ) {
        eyeDropdownOpen.value = false;
      }
      if (!(target instanceof Element && target.closest('.download-wrap'))) showDownloadMenu.value = false;
      const insideLyrics = Boolean(target && lyricsBlockRef.value?.contains(target));
      if (insideLyrics) {
        lyricPointerInside = true;
        cancelLyricCommit();
        return;
      }
      lyricPointerInside = false;
    },
    true,
  );
  window.addEventListener(
    'pointerup',
    () => {
      if (!lyricPointerInside) return;
      window.setTimeout(() => {
        lyricPointerInside = false;
      }, 0);
    },
    true,
  );
});
</script>

<template>
  <ThemeSwitch />
  <div class="legacy-shell" :class="`locale-${locale}`">
    <img v-if="localBackground" :key="localBackground" :src="localBackground"
      class="local-background" alt="" draggable="false" />
    <div class="background-dim" :style="{ backgroundColor: overlayColor }"></div>

    <div class="toolbar-wrap">
      <div id="_52" class="toolbar" :class="{ compact: !mobileToolsOpen }">
        <button class="mobile-tools" type="button" :aria-expanded="mobileToolsOpen"
          @click="mobileToolsOpen = !mobileToolsOpen">
          {{ t('tool.moreTools') }} {{ mobileToolsOpen ? '▴' : '▾' }}
        </button>
        <input id="_53" class="hidden-file" type="file" accept=".dsc,.json" @change="onPickFile" />
        <label for="_53" class="tool-item" :title="t('toolbar.uploadTitle')">
          <img src="/_291.png" alt="" /><br />
          <span>{{ t('toolbar.upload') }}</span>
        </label>

        <span
          class="tool-item download-wrap"
          @pointerenter="$event.pointerType === 'mouse' && (showDownloadMenu = true)"
          @pointerleave="$event.pointerType === 'mouse' && (showDownloadMenu = false)"
        >
          <span :title="t('toolbar.downloadTitle')" @click="showDownloadMenu = !showDownloadMenu">
            <img src="/_292.png" alt="" /><br />
            <span>{{ t('toolbar.download') }}</span>
          </span>
          <span v-show="showDownloadMenu" class="download-menu">
            <span class="download-row" @click="downloadMidi">
              <img src="/_293.png" alt="" /><span>{{ t('toolbar.downloadMidi') }}</span>
            </span>
            <span class="download-row" @click="downloadSimplifiedProject">
              <img src="/_295.png" alt="" /><span>{{ t('toolbar.downloadSimple') }}</span>
            </span>
            <span class="download-row" @click="downloadUfdata">
              <img src="/_286.png" alt="" /><span>{{ t('toolbar.downloadUfdata') }}</span>
            </span>
            <span class="download-row" @click="downloadProject">
              <img src="/_294.png" alt="" /><span>{{ t('toolbar.downloadProject') }}</span>
            </span>
            <span class="download-row" @click="downloadSongFilterImage">
              <img src="/_299.png" alt="" /><span>{{ t('toolbar.downloadFilter') }}</span>
            </span>
            <span class="download-row" @click="downloadAutoInstrument">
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

        <span class="tool-item" :title="t('toolbar.new')" @click="newProject">
          <img src="/_33.png" alt="" /><br />
          <span>{{ t('toolbar.new') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.tempSaveTitle')"
          @click="tempSaveProject"
        >
          <img src="/_34.png" alt="" /><br />
          <span>{{ t('toolbar.tempSave') }}</span>
        </span>
        <span
          class="tool-item"
          :class="{ disabled: !canUndo }"
          :title="t('toolbar.undoTitle')"
          @click="undoProject"
        >
          <img src="/_577.png" alt="" /><br />
          <span>{{ t('toolbar.undo') }}</span>
        </span>
        <span
          class="tool-item"
          :class="{ disabled: !canRedo }"
          :title="t('toolbar.redoTitle')"
          @click="redoProject"
        >
          <img src="/_737.png" alt="" /><br />
          <span>{{ t('toolbar.redo') }}</span>
        </span>

        <span class="tool-item mode-item">
          <span>{{ t('toolbar.mode') }}</span><br />
          <select v-model="mode" class="retro-select mode-select" @change="cancelSynthesis(); clearExport()">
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
          @click="openToolPanel('arrange')"
        >
          <img src="/_332.png" alt="" /><br />
          <span>{{ t('toolbar.arrange') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.timbreTitle')"
          @click="openToolPanel('timbre')"
        >
          <img src="/_781.png" alt="" /><br />
          <span>{{ t('toolbar.timbre') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.beatTitle')"
          @click="openToolPanel('beat')"
        >
          <img src="/_525.png" alt="" /><br />
          <span>{{ t('toolbar.beat') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.importAudioTitle')"
          @click="openToolPanel('importAudio')"
        >
          <img src="/_490.png" alt="" /><br />
          <span>{{ t('toolbar.importAudio') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.dictionaryTitle')"
          @click="openToolPanel('dictionary')"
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

        <label v-if="localSingers.length" class="tool-item" :title="singerInfo">
          {{ t('toolbar.singer') }}<br />
          <select v-model="singerId" class="retro-select singer-select" :disabled="converting || rowConverting !== null" @change="clearExport">
            <option :value="-1">SuperCharm</option>
            <optgroup v-for="kind in ['classic', 'diffsinger']" :key="kind" :label="kind === 'classic' ? 'UTAU' : 'DiffSinger'">
              <option v-for="bank in localSingers.filter(s => s.kind === kind)" :key="bank.id" :value="bank.id">
                {{ bank.name }}
              </option>
            </optgroup>
          </select>
        </label>

        <span class="tool-item background-select">
          <span>{{ t('toolbar.background') }}</span><br />
          <input ref="backgroundInput" class="hidden-file" type="file" accept="image/*"
            tabindex="-1" :aria-label="t('background.choose')" @change="loadLocalBackground" />
          <select :value="background" class="retro-select bg-select"
            :aria-label="t('toolbar.background')" @change="selectBackground">
            <option v-if="localBackground" value="local">{{ t('background.local') }}</option>
            <option value="choose">{{ t('background.choose') }}</option>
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

        <span class="tool-item" :title="t('toolbar.helpTitle')" @click="openHelpPanel">
          <img src="/_506.png" alt="" /><br />
          <span>{{ t('toolbar.help') }}</span>
        </span>
        <span class="tool-item" :title="t('toolbar.github')" @click="openGithubPanel">
          <img src="/github.svg" alt="" /><br />
          <span>{{ t('toolbar.github') }}</span>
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

    <button type="button" class="add-sentence" :disabled="busy || converting"
      @mousedown.prevent @click="addSentence">
＋ {{ t('tool.addSentence') }}
</button>
    <div v-show="showLyricsBlock" ref="lyricsBlockRef" class="lyrics-block">
      <div class="section-label lyric-label" @click="focusLyric">{{ t('editor.lyricLabel') }}</div>
      <input
        ref="lyricInput"
        v-model="activeRowLyric"
        class="lyric-input"
        :placeholder="t('editor.lyricPlaceholder')"
        @focus="onLyricFocus"
        @keydown="onLyricKeydown"
        @blur="onLyricBlur"
      />
      <div v-show="editingLyric" class="lyric-extra">
        <span>{{ t('editor.lyricLanguage') }}</span>
        <select v-model="language" class="retro-select" @change="focusLyric">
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
      <div v-if="tempFailed" role="alert" style="position:fixed;bottom:0;left:0;background:white;color:darkred;z-index:9999">{{ t('tool.saveError') }}</div>
      <div class="visually-hidden" aria-live="polite">{{ statusText }} {{ synthInfo }}</div>
      <br /><br />

      <template v-if="showScore">
        <div
          ref="scoreHeadRef"
          class="score-head"
          :class="{ 'marker-delete-hover': markerDeleteHover }"
        >
          <span class="section-label">{{ t('editor.scoreLabel') }}</span>
          <img
            src="/_26.png"
            class="icon-btn"
            :title="t('editor.copyScore')"
            alt=""
            @click="copyScore"
          />&nbsp;
          <img
            src="/_265.png"
            class="icon-btn"
            :title="t('editor.pasteScore')"
            alt=""
            @click="pasteScore"
          />&nbsp;&nbsp;
          <img
            src="/_738.png"
            class="icon-btn"
            :title="markerToolButtonTitle"
            :style="markerToolButtonStyle"
            draggable="false"
            alt=""
            @pointerdown="startMarkerCreateDrag"
          />&nbsp;
          <img
            src="/_477.png"
            class="icon-btn"
            :title="t('editor.markerTrash')"
            :style="{ display: markerDragPreviewVisible ? 'inline-block' : 'none' }"
            alt=""
          />&nbsp;
          <span class="marker-toolbar-spacer"></span>
          <img
            src="/_288.png"
            class="icon-btn flip-y"
            :title="activeRow ? rowCommentTitle(activeRow) : t('editor.rowComment')"
            :style="{ opacity: commentHover || (activeRow && rowCommentOf(activeRow)) ? 1 : 0.1 }"
            alt=""
            @mouseover="commentHover = true"
            @mouseout="onCommentMouseOut"
            @dblclick="editRowComment"
            @contextmenu="editRowComment"
          />&nbsp;
        </div>

        <div class="roll-tools">
          <button type="button" :aria-label="t('tool.zoomOut')" :disabled="rollZoom <= 25"
            @click="zoomTimeline(rollZoom - 25)">
−
</button>
          <button type="button" :aria-label="t('tool.zoomReset')" @click="zoomTimeline(100)">
            {{ rollZoom }}%
          </button>
          <button type="button" :aria-label="t('tool.zoomIn')" :disabled="rollZoom >= 300"
            @click="zoomTimeline(rollZoom + 25)">
＋
</button>
          <button type="button" :aria-pressed="panOnly" @click="panOnly = !panOnly">
            {{ t('tool.rollPan') }}
          </button>
          <button type="button" :aria-pressed="fineBeat" :disabled="panOnly" @click="fineBeat = !fineBeat">
            {{ t('tool.fineBeat') }}
          </button>
          <button type="button" :aria-pressed="lockEffects" :disabled="panOnly" @click="lockEffects = !lockEffects">
            {{ t('tool.lockEffects') }}
          </button>
          <small>{{ t('tool.rollHelp') }}</small>
        </div>
        <div ref="scoreStrip" class="score-strip" :class="{ 'pan-only': panOnly }"
          @touchstart="onRollTouch" @touchmove="onRollTouch"
          @touchend="pinch = undefined" @touchcancel="pinch = undefined">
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

          <div class="staff-line" @wheel.prevent="onPitchWheel">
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
                class="pitch-curve"
                stroke="rgb(0 0 0 / 0.55)"
                stroke-width="1"
              />
              <template v-for="note in staffNotes" :key="note.key">
                <line
                  :x1="note.endX"
                  y1="0"
                  :x2="note.endX"
                  :y2="STAFF_HEIGHT"
                  class="duration-line"
                  stroke="rgb(0,180,0)"
                  stroke-width="1"
                />
                <rect
                  class="duration-hit"
                  :x="note.endX"
                  y="0"
                  width="1"
                  :height="STAFF_HEIGHT"
                  fill="transparent"
                  :style="{ cursor: annotateResizeCursor }"
                  :title="t('editor.noteResizeTooltip')"
                  @pointerdown="startNoteDrag($event, note, 'resize')"
                />
              </template>
              <g
                v-for="note in staffNotes"
                :key="'pitch-' + note.key"
                class="staff-note"
                style="cursor: ns-resize"
                @dblclick.stop.prevent="openDiction(note)"
                @pointerdown="startNoteDrag($event, note, 'move')"
              >
                <rect class="pitch-hit" :x="note.x - 16" :y="note.y - 18"
                  width="32" height="36" fill="transparent" />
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
                  :key="note.display"
                  :x="note.x"
                  :y="note.y"
                  text-anchor="middle"
                  dominant-baseline="middle"
                  font-size="16"
                  fill="#000000"
                >{{ note.display }}</text>
              </g>
              <circle
                v-for="handle in transitionHandles"
                :key="handle.key"
                :cx="handle.x"
                :cy="handle.y"
                r="5"
                fill="rgb(0 0 255 / 0.1)"
                stroke="rgb(0 0 255 / 0.2)"
                stroke-width="1"
                style="cursor: e-resize"
                @pointerdown.stop="startTransitionDrag($event, handle)"
              />
              <g
                v-for="marker in staffMarkers"
                :key="marker.key"
                class="staff-marker"
                :style="{ cursor: marker.cursor }"
                @pointerdown.stop="startMarkerDrag($event, marker)"
                @mouseenter="onMarkerHover(marker, true)"
                @mouseleave="onMarkerHover(marker, false)"
                @dblclick.stop="openMarkerEditor($event, marker)"
                @contextmenu.stop="openMarkerEditor($event, marker)"
              >
                <title>{{ marker.title }}</title>
                <image
                  :href="marker.href"
                  :x="marker.x - 10"
                  :y="marker.y - 10"
                  width="20"
                  height="20"
                  :style="{
                    opacity: marker.opacity,
                    filter: marker.filter,
                    cursor: marker.cursor,
                  }"
                />
              </g>
              <line
                v-if="playheadX !== null"
                class="playhead"
                :x1="playheadX"
                y1="0"
                :x2="playheadX"
                :y2="STAFF_HEIGHT"
                pointer-events="none"
                stroke="rgb(255 106 161)"
                stroke-width="3"
              />
            </svg>

            <div class="keyboard">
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
              @pointerdown.capture="pickTechniquePoint"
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
              <line v-if="techniqueDropX !== null" :x1="techniqueDropX" :x2="techniqueDropX"
                y1="0" :y2="techniqueHeight" stroke="#176e50" stroke-width="2" pointer-events="none" />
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

        <div class="technique-toolbar" :class="{ 'pan-only': panOnly }">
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
          <span v-for="tech in techniqueToolbarItems" :key="tech.key" class="technique-item">
            <span class="technique-drag" @pointerdown="startTechniqueCreateDrag($event, tech.key)">
              <img :src="tech.icon" draggable="false" alt="" /><br />
              <span>{{ t(tech.labelKey) }}{{ 'suffix' in tech ? tech.suffix : '' }}</span>
            </span>
            <select
              v-if="'suffix' in tech && activeRow && !activeRow.pureMusic"
              class="tech-timbre-select"
              :value="activeRow.roles[Number(tech.suffix)] || ''"
              @change="onTimbreSlotChange(Number(tech.suffix), $event)"
            >
              <option value="">{{ t('editor.notUse') }}</option>
              <option v-for="name in timbreNameOptions" :key="name" :value="name">{{ name }}</option>
            </select>
            <br />
            <input v-model="techniqueView" type="radio" :value="tech.key" name="technique_view" />
            <span class="only-show">{{ t('editor.onlyShow') }}</span>
          </span>
          <template v-if="activeRow?.pureMusic">
            <span v-for="n in 4" :key="n" class="sub-instrument">
              <span class="sub-instrument-title">
                {{ t('editor.pureMusicSubInstrument') }}{{ n }}
              </span>
              <span class="sub-instrument-row">
                <select class="retro-select sub-instrument-select" :value="instrumentSlots[n]" @change="changeInstrument(n,$event)">
                  <option value="">{{ t('editor.notUse') }}</option>
                  <option v-for="item in instrumentOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
                </select>
                <button class="sub-instrument-audition" :disabled="!instrumentSlots[n]" @click="auditionInstrument(instrumentSlots[n])">{{ t('editor.audition') }}</button>
              </span>
            </span>
          </template>
        </div>

        <div v-if="activeRow" class="row-params" @pointerup="onSliderTap" @dblclick="enlargeSlider">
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
            <select class="retro-select key-select" :value="rowSettings.调号 ?? 60" :disabled="!!rowSettings.调号自动" @change="changeRowSetting('调号',$event)">
              <option v-for="n in 48" :key="n" :value="84-n">∮ 1={{ ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][(84-n)%12] }}{{ Math.floor((84-n)/12)-1 }}</option>
            </select>
            <span class="param-line">
              <span>{{ t('editor.keySignature') }}</span>
              <img src="/_308.png" class="copy-all" @click="changeRowSetting('调号')" :title="t('editor.copyToAll')" alt="" />
            </span>
          </span>

          <span class="row-params-col bpm-col">
            <span class="bpm-value">{{ Math.round(activeRow.bpm) }}</span>
            <input
              class="retro-range"
              type="range"
              min="40"
              max="200"
              :value="Math.round(activeRow.bpm > 130 ? (activeRow.bpm + 130)/2 : activeRow.bpm)" @change="changeRowSetting('每分钟拍数',$event)"
            /><br />
            <span class="param-line">
              <span>{{ t('editor.beatsPerMinute') }}</span>
              <img src="/_308.png" class="copy-all" @click="changeRowSetting('每分钟拍数')" :title="t('editor.copyToAll')" alt="" />
            </span>
          </span>

          <span v-if="activeRow.pureMusic" class="row-params-col instrument-col">
            <span class="param-label">{{ t('editor.pureMusicInstrument') }}</span><br />
            <span class="param-line">
              <select class="retro-select instrument-select" :value="instrumentSlots[0]" @change="changeInstrument(0,$event)">
                <option v-for="item in instrumentOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
              </select>
              <button class="param-action" @click="auditionInstrument(instrumentSlots[0])">{{ t('editor.audition') }}</button>
            </span>
          </span>

          <span class="row-params-col volumes-col">
            <span class="volume-line">
              <span>{{ activeRow.pureMusic ? t('editor.mainMelodyVolume') : t('editor.vocalVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['声乐曲音量'] ?? 0.84)" @change="changeRowSetting('声乐曲音量',$event)" />
              <span>{{ t('editor.beatMelodyVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['打节拍旋律音量'] ?? 0.8)" @change="changeRowSetting('打节拍旋律音量',$event)" />
            </span>
            <span class="volume-line">
              <span>{{ t('editor.arrangeVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['编曲修饰音量'] ?? 0.8)" @change="changeRowSetting('编曲修饰音量',$event)" />
              <span>{{ t('editor.beatDrumVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['打节拍鼓音量'] ?? 0.8)" @change="changeRowSetting('打节拍鼓音量',$event)" />
            </span>
          </span>

          <span class="row-params-col toggles-col">
            <label class="param-toggle">
              <input type="checkbox" :checked="!!rowSettings['说唱']" @change="changeRowSetting('说唱',$event)" />
              <span>{{ t('editor.rap') }}</span>
            </label>
            <label class="param-toggle">
              <input type="checkbox" :checked="!!rowSettings['纯音乐']" @change="changeRowSetting('纯音乐',$event)" />
              <span>{{ t('editor.pureMusicLabel') }}</span>
            </label>
            <label class="param-toggle">
              <input type="checkbox" :checked="!!rowSettings['纯朗读']" @change="changeRowSetting('纯朗读',$event)" />
              <span>{{ t('editor.pureReading') }}</span>
            </label>
          </span>

          <span v-if="activeRow.pureMusic || beatMode" class="row-params-col beat-col">
            <span class="param-line">
              <span>{{ t('editor.beatMethod') }}</span>
              <select class="retro-select beat-method-select" :value="activeRow.beatMethod || rowBeatNames.find(Boolean)" @change="changeRowSetting('打节拍配置名称',$event)">
                <option v-for="name in rowBeatNames" :key="name" :value="name">{{ name || '—' }}</option>
              </select>
            </span>
            <span class="param-line">
              <span>{{ t('editor.beatLink') }}</span>
              <select class="retro-select beat-link-select" :value="activeRow.beatLink || '自动'" @change="changeRowSetting('打节拍衔接',$event)">
                <option value="自动">{{ t('editor.auto') }}</option>
                <option value="重新开始">{{ t('editor.beatRestart') }}</option>
                <option value="继续上一行">{{ t('editor.beatContinue') }}</option>
              </select>
            </span>
            <span class="param-label">{{ t('editor.beatSection') }}</span>
          </span>

          <span v-if="!activeRow.pureMusic" class="row-params-col vocal-col">
            <span class="param-line">
              <span>{{ t('editor.role') }}</span>
              <select class="retro-select role-select" :value="timbreNameOptions.includes(activeRow.role) ? activeRow.role : timbreNameOptions[0]" @change="onTimbreSlotChange(0,$event)">
                <option v-for="name in timbreNameOptions" :key="name">{{ name }}</option>
              </select>
              <img src="/_308.png" class="copy-all" @click="changeRowSetting('角色')" :title="t('editor.copyToAll')" alt="" />
            </span>
            <label class="param-toggle">
              <input type="checkbox" :checked="!!rowSettings['当前音节开始的清擦音放在前面的音节']" @change="changeRowSetting('当前音节开始的清擦音放在前面的音节',$event)" />
              <span>{{ t('editor.consonantAdvance') }}</span>
            </label>
            <span class="param-line">
              <span>{{ t('editor.clearRelativeVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['声乐曲清擦相对音量'] ?? 1)" @change="changeRowSetting('声乐曲清擦相对音量',$event)" />
            </span>
          </span>

          <span class="row-params-col follower-col">
            <label class="param-toggle">
              <input
                type="checkbox"
                :checked="activeRow.followPrevious"
                @change="changeRowSetting('跟随上一行一起播放',$event)"
              />
              <span>{{ t('editor.followPrevious') }}</span>
            </label>
          </span>

          <span class="row-params-col wet-col">
            <span class="param-line">
              <span>{{ activeRow.pureMusic ? t('editor.arrangeWet') : t('editor.vocalFilterWet') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings[activeRow.pureMusic ? '编曲修饰被人声滤波干湿比' : '被上面的人声滤波干湿比'] ?? 0.5)" @change="changeRowSetting(activeRow.pureMusic ? '编曲修饰被人声滤波干湿比' : '被上面的人声滤波干湿比',$event)" />
            </span>
            <template v-if="activeRow.pureMusic">
              <span class="param-line">
                <span>{{ t('editor.beatMelodyWet') }}</span>
                <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['打节拍旋律被人声滤波干湿比'] ?? 0.5)" @change="changeRowSetting('打节拍旋律被人声滤波干湿比',$event)" />
              </span>
              <span class="param-line">
                <span>{{ t('editor.beatDrumWet') }}</span>
                <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['打节拍鼓被人声滤波干湿比'] ?? 0.5)" @change="changeRowSetting('打节拍鼓被人声滤波干湿比',$event)" />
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

        <div v-if="activeRow && !activeRow.pureMusic" class="auto-compose-row">
          <span
            class="auto-compose-row-btn"
            :title="t('editor.autoComposeRowTitle')"
            @click="runAutoComposeRow"
          >
            <img src="/_724.png" width="32" height="32" alt="" /><br />
            <span>{{ t('toolbar.autoCompose') }}</span>
          </span>&nbsp;&nbsp;&nbsp;&nbsp;
          <span class="beat-config-span" :title="t('editor.beatConfigTip')">
            <span class="beat-tokens-line">
              <template v-for="token in rowBeatTokens" :key="token.key">
                <span
                  v-if="token.kind === 'syllable'"
                  class="beat-syllable"
                  :style="{ backgroundColor: token.background }"
                >{{ token.text }}</span>
                <span
                  v-else
                  class="beat-separator"
                  :class="{ clickable: token.clickable }"
                  :title="token.title"
                  :style="{
                    backgroundColor: token.background,
                    cursor: token.clickable ? 'pointer' : 'default',
                  }"
                  @click="token.clickable && toggleNoteBeatEnd(token.noteIndex ?? 0)"
                >{{ token.text }}</span>
              </template>
            </span>
            <br /><br />
            <span class="beat-caption">{{ t('editor.beat') }}</span>
          </span>&nbsp;&nbsp;&nbsp;&nbsp;
          <span class="eye-curve-col">
            <span class="eye-curve-label-block">
              <span>{{ t('editor.eyeCurve') }}</span><br />
              <img
                src="/_308.png"
                width="16"
                height="16"
                class="eye-icon"
                :title="t('editor.copyToAll')"
                alt=""
                @click="applyEyeCurveToAllRows"
              />
              <img
                src="/_31.png"
                width="16"
                height="16"
                class="eye-icon"
                :title="t('editor.syllableToEyeCurve')"
                alt=""
                @click="openAutoComposePanel"
              />
            </span>
            <span ref="eyeDropdownRef" class="eye-dropdown">
              <span class="eye-dropdown-trigger" @click="eyeDropdownOpen = !eyeDropdownOpen">
                <span class="eye-thumb-wrap">
                  <svg
                    v-if="activeEyeThumbnail"
                    width="150"
                    height="50"
                    class="eye-thumbnail"
                    xmlns="http://www.w3.org/2000/svg"
                    version="1.1"
                  >
                    <polyline
                      :points="activeEyeThumbnail.points"
                      fill="none"
                      stroke="rgb(0 50 0)"
                      stroke-width="1"
                    />
                    <circle
                      v-for="(anchor, anchorIndex) in activeEyeThumbnail.anchors"
                      :key="anchorIndex"
                      :cx="anchor.x"
                      :cy="anchor.y"
                      r="3"
                      fill="rgba(180, 20, 0, 0.1)"
                      stroke="rgba(180, 20, 0, 0.6)"
                      stroke-width="1"
                    />
                  </svg>
                  <img src="/_30.png" width="15" height="18" class="eye-dropdown-arrow" alt="" />
                </span>
                <span class="eye-dropdown-name">{{ activeEyePreset?.name ?? '' }}</span>
              </span>
              <div v-if="eyeDropdownOpen" class="eye-dropdown-list">
                <div
                  v-for="(preset, presetIndex) in eyePresets"
                  :key="`${preset.name}-${presetIndex}`"
                  class="eye-dropdown-item"
                  :class="{ selected: preset.name === activeEyePreset?.name }"
                  @click.stop="selectEyeCurve(preset.name)"
                >
                  <svg
                    v-if="eyeThumbnails[preset.name]"
                    width="150"
                    height="50"
                    class="eye-thumbnail"
                    xmlns="http://www.w3.org/2000/svg"
                    version="1.1"
                  >
                    <polyline
                      :points="eyeThumbnails[preset.name].points"
                      fill="none"
                      stroke="rgb(0 50 0)"
                      stroke-width="1"
                    />
                    <circle
                      v-for="(anchor, anchorIndex) in eyeThumbnails[preset.name].anchors"
                      :key="anchorIndex"
                      :cx="anchor.x"
                      :cy="anchor.y"
                      r="3"
                      fill="rgba(180, 20, 0, 0.1)"
                      stroke="rgba(180, 20, 0, 0.6)"
                      stroke-width="1"
                    />
                  </svg>
                  <div>{{ preset.name }}</div>
                </div>
              </div>
            </span>
          </span>&nbsp;&nbsp;
          <span class="auto-compose-detail-link" @click="openAutoComposePanel">
            {{ t('editor.eyeCurveDetail') }}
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
          <span class="row-action" title="Esc" aria-keyshortcuts="Escape" @click="collapseRow">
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
            <div class="welcome-progress-track">
              <div class="welcome-progress-fill" :style="{ width: welcomeProgress + '%' }">
                <img src="/_269.png" alt="" />
                <img src="/_268.png" alt="" />
                <img src="/_270.png" alt="" />
              </div>
            </div>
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

    <img v-if="avatar" class="tone-avatar" :src="avatar" alt="" :style="{
      opacity: timbrePanel.opacity, filter: 'brightness(' + (1+timbrePanel.whitening) + ') var(--avatar-tone, )',
    }" />
    <DictionEditor v-if="diction" :title="diction.title" :stages="diction.stages" @close="closeDiction" />
    <div v-if="toolPanel" class="tool-editor-overlay" :class="{ 'compose-overlay': toolPanel === 'autocompose', 'compose-sub': composeSubpage }">
      <img class="tool-editor-bg" :src="toolPanelBg" :style="avatar ? { opacity: .75 } : undefined" alt="" />
      <div class="tool-editor-back">
        <button v-if="toolPanel === 'autocompose'" class="compose-save" type="button"
          :title="t('toolbar.tempSaveTitle')" @click="applyToolPanel(false)">
          <img src="/_34.png" width="32" height="32" alt="" />
          {{ t('toolbar.tempSave') }}
        </button>
        <span class="tool-editor-back-btn" :title="toolPanel === 'autocompose' && autoComposePanelState?.tab ? t('tool.composeBack') : t('tool.backTitle')" @click="closeToolPanel">
          <img src="/_735.png" width="32" height="32" alt="" /><br />
          <span>{{ t('fileInfo.back') }}</span>
        </span>
      </div>
      <div
        class="tool-editor-title"
        :class="{ 'dictionary-title': toolPanel === 'dictionary' }"
      >
        <img v-if="composeSubpage" :src="'/_311/_' + composeMenu.find(item => item[0] === composeSubpage)?.[1] + '.png'" width="48" height="48" alt="" />
        {{ toolPanelTitle }}
      </div>

      <div v-if="toolPanel === 'arrange'" class="tool-editor-content">
        <div class="panel-toolbar">
          <button type="button" @click="arrangeAddTrack">{{ t('tool.arrangeNew') }}</button>
          <button type="button" @click="arrangeCopyTrack">{{ t('tool.copy') }}</button>
          <button type="button" @click="arrangePasteTrack">{{ t('tool.paste') }}</button>
          <button type="button" :disabled="!arrangeSelectedTrack" @click="arrangeDeleteTrack">
            {{ t('tool.delete') }}
          </button>
          <button type="button" @click="arrangeInsertTrack">{{ t('tool.insert') }}</button>
        </div>
        <div class="arrange-layout">
          <div class="arrange-list">
            <div
              v-for="(track, trackIndex) in arrangePanel.tracks"
              :key="trackIndex"
              class="arrange-list-item"
              :class="{ selected: trackIndex === arrangePanel.selected }"
              @click="arrangePanel.selected = trackIndex"
            >
              <span :style="{ color: track.color }">●</span> {{ track.name }}
            </div>
          </div>
          <div v-if="arrangeSelectedTrack" class="arrange-detail">
            <div class="form-row">
              <span class="form-label">{{ t('tool.name') }}</span>
              <input
                type="text"
                :value="arrangeSelectedTrack.name"
                @input="setField(arrangeSelectedTrack, 'name', readFieldInput($event, 'text'))"
              />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.comment') }}</span>
              <input
                type="text"
                class="wide-input"
                :value="arrangeSelectedTrack.note"
                @input="setField(arrangeSelectedTrack, 'note', readFieldInput($event, 'text'))"
              />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.color') }}</span>
              <input
                type="text"
                :value="arrangeSelectedTrack.color"
                @input="setField(arrangeSelectedTrack, 'color', readFieldInput($event, 'text'))"
              />
              <span class="form-label">{{ t('tool.type') }}</span>
              <select
                :value="arrangeSelectedTrack.typeName"
                @change="setField(arrangeSelectedTrack, 'typeName', readFieldInput($event, 'text'))"
              >
                <option value="">{{ t('tool.arrangeTypeLong') }}</option>
                <option value="echo">{{ t('tool.arrangeTypeEcho') }}</option>
                <option value="start_sing">{{ t('tool.arrangeTypeStart') }}</option>
                <option value="climax">{{ t('tool.arrangeTypeClimax') }}</option>
                <option value="beat">{{ t('tool.arrangeTypeBeat') }}</option>
                <option value="user_defined">{{ t('tool.arrangeTypeCustom') }}</option>
              </select>
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.align') }}</span>
              <label>
                <input
                  type="radio"
                  :checked="arrangeSelectedTrack.align === 'left'"
                  @change="setField(arrangeSelectedTrack, 'align', 'left')"
                />
                {{ t('tool.arrangeAlignLeft') }}
              </label>
              <label>
                <input
                  type="radio"
                  :checked="arrangeSelectedTrack.align === 'right'"
                  @change="setField(arrangeSelectedTrack, 'align', 'right')"
                />
                {{ t('tool.arrangeAlignRight') }}
              </label>
              <span class="form-label">{{ t('tool.volume') }}</span>
              <input
                type="range"
                min="0"
                max="2"
                step="0.01"
                :value="arrangeSelectedTrack.userDefine.volume"
                @input="
                  setField(
                    arrangeSelectedTrack.userDefine,
                    'volume',
                    readFieldInput($event, 'number'),
                  )
                "
              />
              <span>{{ arrangeSelectedTrack.userDefine.volume.toFixed(2) }}</span>
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.auto') }}</span>
              <select
                :value="arrangeSelectedTrack.musicSheetType"
                @change="setField(arrangeSelectedTrack, 'musicSheetType', readFieldInput($event, 'text'))"
              >
                <option value="user_edit">{{ t('tool.autoCustom') }}</option>
                <option value="DBugEchoLastBeat">{{ t('tool.autoLastBeat') }}</option>
                <option value="echo_count_half_quarter">{{ t('tool.autoEchoHalf') }}</option>
                <option value="echo_count_2">{{ t('tool.autoEcho2') }}</option>
                <option value="echo_count_3">{{ t('tool.autoEcho3') }}</option>
                <option value="echo_count_4">{{ t('tool.autoEcho4') }}</option>
                <option value="dRepeatLastBeat">{{ t('tool.autoLongLast') }}</option>
                <option value="long_duration_count_half_quarter">{{ t('tool.autoLongHalf') }}</option>
                <option value="long_duration_count_2">{{ t('tool.autoLong2') }}</option>
                <option value="long_duration_count_3">{{ t('tool.autoLong3') }}</option>
                <option value="long_duration_count_4">{{ t('tool.autoLong4') }}</option>
                <option value="musica_before_climax_auto_generate">{{ t('tool.autoClimax') }}</option>
              </select>
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.slots') }}</span>
              <button type="button" @click="arrangeAddSlot">{{ t('tool.add') }}</button>
              <button type="button" @click="arrangeRemoveSlot">{{ t('tool.remove') }}</button>
              <span
                v-for="(slot, slotIndex) in arrangeSelectedTrack.userDefine.slots"
                :key="slotIndex"
                class="slot-item"
              >
                <input
                  type="text"
                  class="tiny-input"
                  :value="slot.instrumentId"
                  @input="setField(slot, 'instrumentId', readFieldInput($event, 'text'))"
                />
                <input
                  type="color"
                  :value="`rgb(${slot.red},${slot.green},${slot.blue})`"
                  @input="setSlotColor(slot, $event)"
                />
              </span>
            </div>
            <div class="form-row notes-header">
              <span class="form-label">{{ t('tool.notes') }}</span>
              <button type="button" @click="arrangeAddNote">{{ t('tool.add') }}</button>
            </div>
            <table class="legacy-table">
              <thead>
                <tr>
                  <th>{{ t('tool.instrument') }}</th>
                  <th>{{ t('tool.pitch') }}</th>
                  <th>{{ t('tool.start') }}</th>
                  <th>{{ t('tool.duration') }}</th>
                  <th>{{ t('tool.strength') }}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(note, noteIndex) in arrangeSelectedTrack.userDefine.notes" :key="noteIndex">
                  <td>
                    <input
                      type="number"
                      :value="note.instrumentIndex"
                      @input="setField(note, 'instrumentIndex', readFieldInput($event, 'number'))"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      :value="note.pitch"
                      @input="setField(note, 'pitch', readFieldInput($event, 'number'))"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="0.125"
                      :value="note.startTimeKey"
                      @input="setField(note, 'startTimeKey', readFieldInput($event, 'number'))"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="0.125"
                      :value="note.duration"
                      @input="setField(note, 'duration', readFieldInput($event, 'number'))"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="0.1"
                      :value="note.strength"
                      @input="setField(note, 'strength', readFieldInput($event, 'number'))"
                    />
                  </td>
                  <td><button type="button" @click="arrangeRemoveNote(noteIndex)">×</button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div v-else-if="toolPanel === 'timbre'" class="tool-editor-content">
        <TimbreGrab v-if="grabIndex !== null" ref="grabEditor"
          :source="grabIndex < 0 ? grabDraft : asDict(timbreSelected?.音色)" @save="saveGrab" @download="downloadGrabDraft" @cancel="finishGrab" />
        <div class="tone-tools">
          <label><input v-model="showAvatar" type="checkbox" />{{ t('tool.showAvatar') }}</label>
          <div>
            <label>{{ t('tool.timbreOpacity') }}<input v-model.number="timbrePanel.opacity" :disabled="!showAvatar" type="range" min=".2" max="1" step=".01" /></label><br />
            <label>{{ t('tool.timbreWhitening') }}<input v-model.number="timbrePanel.whitening" :disabled="!showAvatar" type="range" min="0" max=".8" step=".01" /></label>
          </div>
          <button type="button" :title="t('toolbar.tempSaveTitle')" @click="applyToolPanel(false)">
            <img src="/_34.png" width="32" height="32" alt="" /><br />{{ t('toolbar.tempSave') }}
          </button>
        </div>
        <div v-if="previewError" role="alert" class="tone-error">{{ previewError }}</div>
        <div class="timbre-layout">
          <div class="arrange-list timbre-list">
            <div
              v-for="(entry, entryIndex) in timbrePanel.list"
              :key="entryIndex"
              class="arrange-list-item"
              :class="{ selected: entryIndex === timbrePanel.selected }"
              @click="timbrePanel.selected = entryIndex"
            >
              {{ entry['名称'] }}
            </div>
            <div class="panel-toolbar">
              <button type="button" @click="copyTimbre">{{ t('tool.timbreCopy') }}</button>
              <button type="button" @click="deleteTimbre">{{ t('tool.timbreDelete') }}</button>
            </div>
          </div>
          <div v-if="timbreSelected" class="arrange-detail">
            <div class="form-row">
              <label>{{ t('tool.avatar') }}<input type="file" accept="image/*" @change="choosePortrait" /></label>
              <label>{{ t('tool.color') }}<input v-model="timbreSelected.颜色" size="10" /></label>
              <button v-if="timbreSelected.类型 === '攫取'" type="button" @click="startGrab(timbrePanel.selected)">{{ t('tool.extract') }}</button>
              <button type="button" @click="previewBusy ? stopPreview() : auditionTone()">{{ t(previewBusy ? 'toolbar.stop' : 'editor.audition') }}</button>
              <button type="button" @click="exportTone()">{{ t('toolbar.download') }} .dsc.timbre</button>
              <button v-if="timbreSelected.类型 === '攫取'" type="button" @click="exportTone(true)">{{ t('tool.grab') }} .dsc_timbre_grab</button>
            </div>
            <div class="form-row">
              <label>
                <input
                  type="checkbox"
                  :checked="Boolean(timbreSelected['身高自动'])"
                  @change="updateTimbreField('身高自动', $event)"
                />
                {{ t('tool.timbreHeightAuto') }}
              </label>
              <span class="form-label">{{ t('tool.name') }}</span>
              <input
                type="text"
                :value="timbreSelected['名称']"
                @input="updateTimbreField('名称', $event)"
              />
              <span class="form-label">{{ t('tool.comment') }}</span>
              <input
                type="text"
                class="wide-input"
                :value="timbreSelected['注释']"
                @input="updateTimbreField('注释', $event)"
              />
            </div>
            <div class="form-row">
              <label>
                <input
                  type="checkbox"
                  :checked="Boolean(timbreSelected['保留低倍频'])"
                  @change="updateTimbreField('保留低倍频', $event)"
                />
                {{ t('tool.timbrePreserveLow') }}
              </label>
              <label>
                <input
                  type="checkbox"
                  :checked="Boolean(timbreSelected['滤波跟随频率'])"
                  @change="updateTimbreField('滤波跟随频率', $event)"
                />
                {{ t('tool.timbreFilterFollows') }}
              </label>
              <span class="form-label">{{ t('tool.color') }}</span>
              <input
                type="text"
                class="tiny-input"
                :value="timbreSelected['颜色']"
                @input="updateTimbreField('颜色', $event)"
              />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.timbreHeight') }}</span>
              <input
                type="number"
                step="1"
                :value="timbreSelected['身高']"
                @input="updateTimbreField('身高', $event)"
              />
              <span class="form-label">{{ t('tool.timbreFormantWidth') }}</span>
              <input
                type="number"
                step="0.1"
                :value="timbreSelected['共振峰宽度']"
                @input="updateTimbreField('共振峰宽度', $event)"
              />
              <span class="form-label">{{ t('tool.timbreHighOrder') }}</span>
              <input
                type="number"
                step="0.05"
                :value="timbreSelected['高阶共振峰频谱位置']"
                @input="updateTimbreField('高阶共振峰频谱位置', $event)"
              />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.timbreFirstHarmonic') }}</span>
              <input
                type="number"
                step="0.05"
                :value="timbreSelected['第一倍频振幅']"
                @input="updateTimbreField('第一倍频振幅', $event)"
              />
              <span class="form-label">{{ t('tool.timbreSecondHarmonic') }}</span>
              <input
                type="number"
                step="0.05"
                :value="timbreSelected['第二倍频振幅']"
                @input="updateTimbreField('第二倍频振幅', $event)"
              />
            </div>
            <HarmonicEditor v-if="['厚度','攫取'].includes(String(timbreSelected.类型))"
              :key="timbrePanel.selected" :source="asDict(timbreSelected.音色)" :binary="timbreSelected.类型 === '厚度'" />
            <ToneCurves :tone="timbreSelected" />
          </div>
        </div>
        <div class="panel-toolbar">
          <button type="button" @click="addTimbre">{{ t('tool.newComputed') }}</button>
          <button type="button" @click="startGrab(-1)">{{ t('tool.newGrab') }}</button>
          <button type="button" :disabled="addingZhao || hasThicknessVoice"
            :title="hasThicknessVoice ? t('tool.oneThickness') : ''" @click="addZhaoVoice">
            {{ t('tool.newZhao') }}
          </button>
          <button type="button" :disabled="!toneClipboard" @click="pasteTone">{{ t('tool.pasteTone') }}</button>
          <input ref="toneUpload" type="file" multiple hidden accept=".timbre,.dsc_timbre_grab" @change="importTones" />
          <button type="button" @click="toneUpload?.click()">{{ t('tool.uploadTone') }}</button>
        </div>
      </div>

      <div v-else-if="toolPanel === 'beat'" class="tool-editor-content">
        <div class="panel-toolbar">
          <button type="button" @click="beatAddPattern">{{ t('tool.add') }}</button>
          <button type="button" :disabled="beatPatternList.length <= 1" @click="beatDeletePattern">
            {{ t('tool.delete') }}
          </button>
          <select
            :value="beatPanel.selectedPattern"
            @change="beatPanel.selectedPattern = Number(readFieldInput($event, 'number'))"
          >
            <option v-for="(pattern, patternIndex) in beatPatternList" :key="patternIndex" :value="patternIndex">
              {{ pattern['名称'] }}
            </option>
          </select>
          <button type="button" @click="previewBusy ? stopPreview() : previewBeat()">
            {{ t(previewBusy ? 'toolbar.stop' : 'editor.audition') }}
          </button>
          <span v-if="previewError" role="alert" class="tone-error">{{ previewError }}</span>
          <button type="button" @click="beatExportConfig">{{ t('tool.beatExport') }}</button>
          <label class="file-label">
            {{ t('tool.beatImport') }}
            <input type="file" accept=".json" hidden @change="beatImportConfig" />
          </label>
        </div>
        <div v-if="beatCurrentPattern" class="arrange-detail">
          <div class="form-row">
            <span class="form-label">{{ t('tool.name') }}</span>
            <input
              type="text"
              :value="beatCurrentPattern['名称']"
              @input="setField(beatCurrentPattern, '名称', readFieldInput($event, 'text'))"
            />
            <span class="form-label">{{ t('tool.comment') }}</span>
            <input
              type="text"
              class="wide-input"
              :value="beatCurrentPattern['注释']"
              @input="setField(beatCurrentPattern, '注释', readFieldInput($event, 'text'))"
            />
            <span class="form-label">{{ t('tool.color') }}</span>
            <input
              type="text"
              class="tiny-input"
              :value="beatCurrentPattern['颜色']"
              @input="setField(beatCurrentPattern, '颜色', readFieldInput($event, 'text'))"
            />
          </div>
          <div class="form-row">
            <span class="form-label">{{ t('tool.beatIntroLength') }}</span>
            <input
              type="number"
              step="0.25"
              :value="beatCurrentPattern['开始长度']"
              @input="setField(beatCurrentPattern, '开始长度', readFieldInput($event, 'number'))"
            />
            <span class="form-label">{{ t('tool.beatCycleLength') }}</span>
            <input
              type="number"
              step="0.25"
              :value="beatCurrentPattern['周期长度']"
              @input="setField(beatCurrentPattern, '周期长度', readFieldInput($event, 'number'))"
            />
            <span class="form-label">{{ t('tool.beatCycleMode') }}</span>
            <select
              :value="beatCurrentPattern['周期音高循环方式']"
              @change="setField(beatCurrentPattern, '周期音高循环方式', readFieldInput($event, 'text'))"
            >
              <option value="自然段">{{ t('tool.beatParagraph') }}</option>
              <option value="句子">{{ t('tool.beatSentence') }}</option>
              <option value="n个周期">{{ t('tool.beatCycles') }}</option>
            </select>
            <template v-if="beatCurrentPattern['周期音高循环方式'] === 'n个周期'">
              <span class="form-label">{{ t('tool.beatCycleCount') }}</span>
              <select
                :value="beatCurrentPattern['周期音高循环周期数']"
                @change="setField(beatCurrentPattern, '周期音高循环周期数', readFieldInput($event, 'number'))"
              >
                <option v-for="count in 60" :key="count" :value="count">{{ count }}</option>
              </select>
            </template>
          </div>
          <div class="form-row">
            <label>
              <input
                type="radio"
                :checked="beatPanel.selectedSection === 'intro'"
                @change="beatPanel.selectedSection = 'intro'"
              />
              {{ t('tool.beatIntro') }}
            </label>
            <label>
              <input
                type="radio"
                :checked="beatPanel.selectedSection === 'loop'"
                @change="beatPanel.selectedSection = 'loop'"
              />
              {{ t('tool.beatLoop') }}
            </label>
            <button type="button" @click="beatAddNote">{{ t('tool.add') }}</button>
          </div>
          <table class="legacy-table">
            <thead>
              <tr>
                <th>{{ t('tool.instrument') }}</th>
                <th>{{ t('tool.start') }}</th>
                <th>{{ t('tool.duration') }}</th>
                <th>{{ t('tool.pitch') }}</th>
                <th>{{ t('tool.strength') }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(note, noteIndex) in beatCurrentNotes" :key="noteIndex">
                <td>
                  <select
                    :value="note['乐器名称']"
                    @change="setField(note, '乐器名称', readFieldInput($event, 'text'))"
                  >
                    <option v-for="name in beatInstrumentNames" :key="name" :value="name">{{ name }}</option>
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    step="0.125"
                    :value="note['开始时间']"
                    @input="setField(note, '开始时间', readFieldInput($event, 'number'))"
                  />
                </td>
                <td>
                  <input
                    type="number"
                    step="0.125"
                    :value="note['持续时间']"
                    @input="setField(note, '持续时间', readFieldInput($event, 'number'))"
                  />
                </td>
                <td>
                  <input
                    type="number"
                    :value="note['音高']"
                    @input="setField(note, '音高', readFieldInput($event, 'number'))"
                  />
                </td>
                <td>
                  <input
                    type="number"
                    step="0.1"
                    :value="note['力度']"
                    @input="setField(note, '力度', readFieldInput($event, 'number'))"
                  />
                </td>
                <td><button type="button" @click="beatRemoveNote(noteIndex)">×</button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-else-if="toolPanel === 'importAudio'" class="tool-editor-content" @pointerup="onSliderTap" @dblclick="enlargeSlider">
        <div class="form-row">
          <label class="file-label">
            {{ t('tool.importAudio') }}
            <input type="file" accept="audio/*" hidden @change="onImportAudioFile" />
          </label>
          <span>{{ audioPanel['文件名'] || '' }}</span>
          <button type="button" @click="exportGlobalAudio">{{ t('tool.export') }}</button>
          <button type="button" @click="clearGlobalAudio">{{ t('tool.clearAudio') }}</button>
        </div>
        <div class="form-row">
          <span class="form-label">{{ t('tool.dryWet') }}</span>
          <input
            class="retro-range" type="range"
            min="0"
            max="1"
            step="0.01"
            :value="audioPanel['被人声滤波干湿比']"
            @input="setField(audioPanel, '被人声滤波干湿比', readFieldInput($event, 'number'))"
          />
          <span>{{ Number(audioPanel['被人声滤波干湿比'] ?? 0).toFixed(2) }}</span>
          <span class="form-label">{{ t('tool.volume') }}</span>
          <input
            class="retro-range" type="range"
            min="0"
            max="1"
            step="0.01"
            :value="audioPanel['音量']"
            @input="setField(audioPanel, '音量', readFieldInput($event, 'number'))"
          />
          <span>{{ Number(audioPanel['音量'] ?? 0).toFixed(2) }}</span>
        </div>
        <div class="form-row">
          <span class="form-label">{{ t('tool.shift') }}</span>
          <input
            class="retro-range" type="range"
            min="-80000"
            max="80000"
            step="1"
            :value="audioPanel['平移']"
            @input="setField(audioPanel, '平移', readFieldInput($event, 'number'))"
          />
          <button type="button" @click="setField(audioPanel, '平移', -16000)">{{ t('tool.shiftMinus') }}</button>
          <button type="button" @click="setField(audioPanel, '平移', 0)">{{ t('tool.shiftNone') }}</button>
          <button type="button" @click="setField(audioPanel, '平移', 16000)">{{ t('tool.shiftPlus') }}</button>
          <span>{{ (Number(audioPanel['平移'] ?? 0)/16000).toFixed(4) + ' s' }}</span>
        </div>
        <div class="form-row audio-preview">
          <audio v-if="globalPreview" :src="globalPreview" :volume="Math.min(1, Number(audioPanel.音量))" controls></audio>
        </div>
      </div>

      <div v-else-if="toolPanel === 'dictionary'" class="tool-editor-content dictionary-panel">
        <div class="dictionary-languages">
          <span>{{ t('tool.language') }}</span>
          <label><input v-model="dictionaryLanguage" type="radio" value="chinese" />{{ t('tool.dictChinese') }}</label>
          <label><input v-model="dictionaryLanguage" type="radio" value="english" />{{ t('tool.dictEnglish') }}</label>
          <label><input v-model="dictionaryLanguage" type="radio" value="japanese" />{{ t('tool.dictJapanese') }}</label>
          <label><input v-model="dictionaryLanguage" type="radio" value="cantonese" />{{ t('tool.dictCantonese') }}</label>
        </div>
        <label class="dictionary-query">
          {{ t('tool.pronunciationPreview') }}
          <input v-model="dictionaryText" :placeholder="t('editor.lyricPlaceholder')" />
        </label>
        <div class="dictionary-result" aria-live="polite">
          <span v-for="(part, index) in dictionaryPreview" :key="index" :title="part.origin">
            <b>{{ part.display }}</b>
            <small>{{ part.rest ? '—' : part.native }}</small>
          </span>
          <span v-if="dictionaryText.trim() && !dictionaryPreview.length">{{ t('tool.noPronunciation') }}</span>
        </div>
        <div v-if="dictionaryLanguage === 'chinese'" class="dictionary-help">
          <p>{{ t('tool.dictChineseHelp1') }}</p>
          <p>{{ t('tool.dictChineseHelp2') }}</p>
          <p>{{ t('tool.dictChineseHelp3') }}</p>
          <p>{{ t('tool.dictChineseHelp4') }}</p>
          <p>{{ t('tool.dictChineseHelp5') }}</p>
        </div>
        <div v-else-if="dictionaryLanguage === 'english'" class="dictionary-help">
          <p>{{ t('tool.dictEnglishHelp1') }}</p>
          <p>{{ t('tool.dictEnglishHelp2') }}</p>
          <p>{{ t('tool.dictEnglishHelp3') }}</p>
        </div>
        <div v-else-if="dictionaryLanguage === 'japanese'" class="dictionary-help">
          <p>{{ t('tool.dictJapaneseHelp1') }}</p>
          <p>{{ t('tool.dictJapaneseHelp2') }}</p>
          <p>{{ t('tool.dictJapaneseHelp3') }}</p>
          <p>{{ t('tool.dictJapaneseHelp4') }}</p>
        </div>
        <div v-else class="dictionary-help">
          <p>{{ t('tool.dictCantoneseHelp1') }}</p>
          <p>{{ t('tool.dictCantoneseHelp2') }}</p>
          <p>{{ t('tool.dictCantoneseHelp3') }}</p>
        </div>
      </div>

      <div v-else-if="toolPanel === 'autocompose'" class="tool-editor-content auto-compose-panel">
        <div v-if="!autoComposePanelState?.tab" class="compose-home">
          <div>{{ t('tool.autoComposeHint') }}</div>
          <div class="compose-menu">
            <button v-for="[step, icon, label] in composeMenu" :key="step" type="button"
              :disabled="step === 'compose' && (busy || converting || !autoComposePanelState?.lines.length)"
              :title="t(label)" @click="selectComposeStep(step)">
              <img :src="'/_311/_' + icon + '.png'" width="64" height="64" alt="" />
              {{ t(label) }}
            </button>
          </div>
          <p>{{ t('tool.composeAdvice') }}<br />{{ t('tool.composeEditor') }}</p>
        </div>
        <ComposeSteps v-else-if="autoComposePanelState.tab !== 'eyes' && autoComposePanelState.tab !== 'potentials'"
          :step="autoComposePanelState.tab" :lines="autoComposePanelState.lines"
          :eyes="autoComposePanelState.eyes" :potentials="autoComposePanelState.potentials" />
        <div v-else-if="autoComposePanelState.tab === 'eyes'" class="eye-page">
          <div>{{ t('tool.eyeIntro') }}</div>
          <section v-for="(eye, i) in autoComposeEyes" :key="i">
            <div class="eye-info">
              <label>{{ t('tool.name') }}<input :disabled="defaultEyeNames.includes(eye.名称)" :value="eye.名称" @change="renameEye(eye,$event)" /></label>
              <label>{{ t('tool.comment') }}<input v-model="eye.注释" :disabled="defaultEyeNames.includes(eye.名称)" /></label>
              <template v-if="i !== autoComposePanelState.selectedEye">
                <svg viewBox="0 0 150 50" width="120" height="40" @click="autoComposePanelState.selectedEye = i">
                  <polyline :points="autoComposeEyeThumbs[i].points" fill="none" stroke="darkgreen" />
                </svg>
                <button type="button" :title="t('tool.autoComposeEditEyes')" @click="autoComposePanelState.selectedEye = i"><img src="/_31.png" alt="" /></button>
                <button type="button" :disabled="defaultEyeNames.includes(eye.名称) || autoComposeEyes.length < 2" :title="t('tool.delete')" @click="autoComposeEyeDelete(i)"><img src="/_21.png" alt="" /></button>
              </template>
            </div>
            <template v-if="i === autoComposePanelState.selectedEye">
              <div v-if="defaultEyeNames.includes(eye.名称)" class="eye-warning">
                <img src="/_602.png" width="32" height="32" alt="" />{{ t('tool.eyeLocked') }}
              </div>
              <CurvePlot :eye="eye" :locked="defaultEyeNames.includes(eye.名称)" />
              <button type="button" @click="duplicateEye(i)">{{ t('tool.copy') }}</button>
              <button type="button" :disabled="defaultEyeNames.includes(eye.名称) || autoComposeEyes.length < 2" @click="autoComposeEyeDelete(i)">{{ t('tool.eyePresetDelete') }}</button>
              <details v-if="!defaultEyeNames.includes(eye.名称)">
                <summary>{{ t('editor.eyeCurveDetail') }}</summary>
            <div
              v-for="(segment, segmentIndex) in autoComposeSelectedSegments"
              :key="segmentIndex"
              class="eye-segment-card"
            >
              <div class="form-row">
                <b>#{{ segmentIndex + 1 }}</b>
                <button
                  type="button"
                  :disabled="autoComposeSelectedSegments.length <= 1"
                  @click="autoComposeSegmentDelete(segmentIndex)"
                >
                  {{ t('tool.delete') }}
                </button>
              </div>
              <div class="form-row">
                <span class="form-label">{{ t('tool.eyeStart') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['开始']"
                  @input="setField(segment, '开始', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyePeakAt') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['峰的时间']"
                  @input="setField(segment, '峰的时间', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyeEnd') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['结束']"
                  @input="setField(segment, '结束', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyePeak') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['峰值']"
                  @input="setField(segment, '峰值', readFieldInput($event, 'number'))"
                />
              </div>
              <div class="form-row">
                <span class="form-label">{{ t('tool.eyeLeftSharp') }}</span>
                <input
                  type="number"
                  step="0.05"
                  :value="segment['左尖锐']"
                  @input="setField(segment, '左尖锐', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyeRightSharp') }}</span>
                <input
                  type="number"
                  step="0.05"
                  :value="segment['右尖锐']"
                  @input="setField(segment, '右尖锐', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyeStartBase') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['开始基值']"
                  @input="setField(segment, '开始基值', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyeEndBase') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['结束基值']"
                  @input="setField(segment, '结束基值', readFieldInput($event, 'number'))"
                />
              </div>
            </div>
            <button type="button" @click="autoComposeSegmentAdd">{{ t('tool.eyeSegmentAdd') }}</button>
              </details>
            </template>
          </section>
          <button type="button" :title="t('tool.eyePresetAdd')" @click="autoComposeEyeAdd"><img src="/_0.png" width="25" height="25" alt="" />{{ t('tool.eyePresetAdd') }}</button>
        </div>
        <template v-else>
          <div>{{ t('tool.forceIntro') }}</div>
          <CurvePlot :potentials="autoComposePotentials" />
          <div class="timbre-layout">
          <div class="arrange-list eye-preset-list">
            <div
              v-for="(curve, curveIndex) in autoComposePotentials"
              :key="curveIndex"
              class="eye-preset-item"
              :class="{ selected: curveIndex === autoComposePanelState.selectedPotential }"
              @click="autoComposePanelState.selectedPotential = curveIndex"
            >
              #{{ curveIndex + 1 }}
            </div>
            <div class="panel-toolbar">
              <button type="button" @click="autoComposePotentialAdd">{{ t('tool.potentialAdd') }}</button>
              <button
                type="button"
                :disabled="autoComposePotentials.length <= 1"
                @click="autoComposePotentialDelete"
              >
                {{ t('tool.potentialDelete') }}
              </button>
            </div>
          </div>
          <div v-if="autoComposeSelectedPotential" class="arrange-detail">
            <div class="form-row">
              <span class="form-label">{{ t('tool.curveStartX') }}</span>
              <input
                type="number"
                step="0.01"
                :value="autoComposeSelectedPotential['m开始x']"
                @input="setField(autoComposeSelectedPotential, 'm开始x', readFieldInput($event, 'number'))"
              />
              <span class="form-label">{{ t('tool.curvePeakX') }}</span>
              <input
                type="number"
                step="0.01"
                :value="autoComposeSelectedPotential['m峰的x']"
                @input="setField(autoComposeSelectedPotential, 'm峰的x', readFieldInput($event, 'number'))"
              />
              <span class="form-label">{{ t('tool.curveEndX') }}</span>
              <input
                type="number"
                step="0.01"
                :value="autoComposeSelectedPotential['m结束x']"
                @input="setField(autoComposeSelectedPotential, 'm结束x', readFieldInput($event, 'number'))"
              />
              <span class="form-label">{{ t('tool.eyePeak') }}</span>
              <input
                type="number"
                step="0.01"
                :value="autoComposeSelectedPotential['m峰值']"
                @input="setField(autoComposeSelectedPotential, 'm峰值', readFieldInput($event, 'number'))"
              />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.eyeLeftSharp') }}</span>
              <input
                type="number"
                step="0.05"
                :value="autoComposeSelectedPotential['m左尖锐']"
                @input="setField(autoComposeSelectedPotential, 'm左尖锐', readFieldInput($event, 'number'))"
              />
              <span class="form-label">{{ t('tool.eyeRightSharp') }}</span>
              <input
                type="number"
                step="0.05"
                :value="autoComposeSelectedPotential['m右尖锐']"
                @input="setField(autoComposeSelectedPotential, 'm右尖锐', readFieldInput($event, 'number'))"
              />
              <label>
                <input
                  type="checkbox"
                  :checked="autoComposeSelectedPotential['m增加'] !== false"
                  @change="setField(autoComposeSelectedPotential, 'm增加', readFieldInput($event, 'bool'))"
                />
                {{ t('tool.eyeIncrease') }}
              </label>
            </div>
          </div>
        </div>
        </template>
      </div>
    </div>

    <div
      v-if="markerEditor"
      ref="markerEditorPanelRef"
      class="marker-editor"
      :style="markerEditorStyle"
    >
      <div class="marker-icon-picker">
        <img
          v-for="icon in MARKER_ICON_OPTIONS"
          :key="icon.name"
          :src="icon.src"
          :alt="icon.name"
          width="20"
          height="20"
          draggable="false"
          :class="{ selected: markerEditorMarker?.icon === icon.name }"
          :style="{ filter: `hue-rotate(${(markerEditorMarker?.hue ?? 0) * 180}deg)` }"
          @click="setMarkerIcon(icon.name)"
        />
      </div>
      <input
        v-model="markerEditorContent"
        class="marker-content-input"
        type="text"
        @focus="onMarkerContentFocus"
      />
      <br /><span class="marker-editor-gap"></span><br />
      <div class="marker-slider-row">
        <span class="marker-slider-label">{{ t('editor.markerOpacity') }}</span>
        <input
          type="range"
          min="0.25"
          max="1"
          step="0.01"
          :value="markerEditorMarker?.opacity ?? 1"
          @input="onMarkerOpacityInput"
        />
      </div>
      <br /><span class="marker-editor-gap"></span><br />
      <div class="marker-slider-row">
        <span class="marker-slider-label">{{ t('editor.markerHue') }}</span>
        <input
          type="range"
          min="-1"
          max="1"
          step="0.01"
          :value="markerEditorMarker?.hue ?? 0"
          @input="onMarkerHueInput"
        />
      </div>
    </div>

    <iframe
      v-if="iframePanel === 'help'"
      class="legacy-panel-iframe"
      src="/_506.htm"
      title="help"
    ></iframe>
    <iframe
      v-else-if="iframePanel === 'github'"
      class="legacy-panel-iframe"
      src="/github.htm"
      title="Github"
    ></iframe>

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

.tone-avatar { position: fixed; inset: 0; width: 100%; height: 100%; object-fit: contain; pointer-events: none; z-index: -1; }
.tone-tools { display: flex; align-items: center; gap: 18px; margin-bottom: 12px; }
.tone-tools button { border: 0; background: transparent; font: inherit; cursor: pointer; }
.tone-error { color: darkred; }
@media(min-width: 1380px) {
  .tone-tools { position: fixed; top: 0; right: 95px; }
  .tone-tools + .timbre-layout { margin-top: 40px; }
}
.tool-editor-overlay {
  position: fixed;
  inset: 0;
  z-index: 15000;
  overflow: auto;
  background: transparent;
}

.tool-editor-bg {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  object-fit: cover;
}

.tool-editor-back {
  text-align: right;
  width: 100%;
}

.tool-editor-back-btn {
  display: inline-block;
  position: fixed;
  right: 24px;
  top: 0;
  cursor: pointer;
  text-align: center;
  line-height: 1.2;
}

.tool-editor-back-btn img {
  display: block;
  width: 32px;
  height: 32px;
  margin: 0 auto;
}

.tool-editor-title {
  font-size: xx-large;
  text-align: center;
  margin-top: 4px;
  margin-bottom: 10px;
}

.tool-editor-title.dictionary-title {
  margin-top: 30px;
  margin-bottom: 0;
}

.tool-editor-content {
  padding: 0 24px 40px;
  box-sizing: border-box;
}

.panel-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}

.arrange-layout,
.timbre-layout {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.arrange-list {
  width: 210px;
  min-height: 240px;
  max-height: 70vh;
  overflow: auto;
  border: 1px solid rgb(0 0 0 / 0.25);
  background: rgb(255 255 255 / 0.35);
  flex-shrink: 0;
}

.arrange-list-item {
  padding: 4px 8px;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.arrange-list-item.selected {
  background: rgb(70 140 255 / 0.35);
  font-weight: bold;
}

.arrange-detail {
  flex: 1;
  min-width: 0;
  background: rgb(255 255 255 / 0.35);
  border: 1px solid rgb(0 0 0 / 0.2);
  padding: 12px;
  box-sizing: border-box;
}

.form-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.form-label {
  min-width: 70px;
  text-align: right;
  display: inline-block;
}

.wide-input {
  width: 420px;
  max-width: 100%;
}

.tiny-input {
  width: 70px;
}

.slot-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-right: 8px;
}

.legacy-table {
  border-collapse: collapse;
  width: 100%;
  background: rgb(255 255 255 / 0.3);
}

.legacy-table th,
.legacy-table td {
  border: 1px solid rgb(0 0 0 / 0.2);
  padding: 3px 6px;
  text-align: center;
}

.legacy-table input[type='number'],
.legacy-table input[type='text'] {
  width: 72px;
}

.file-label {
  display: inline-block;
  padding: 2px 10px;
  border: 1px solid rgb(0 0 0 / 0.35);
  border-radius: 3px;
  background: rgb(255 255 255 / 0.55);
  cursor: pointer;
}

.timbre-list {
  width: 260px;
}

.dictionary-languages {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  align-items: center;
  margin: 0 0 12px;
  padding-right: 20px;
}

.dictionary-query {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dictionary-query input {
  flex: 1;
  min-width: 0;
  font: inherit;
}

.dictionary-result {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 10px 0;
  max-height: 150px;
  overflow: auto;
}

.dictionary-result span {
  display: grid;
  text-align: center;
  padding: 4px 8px;
  background: #fff;
  color: #24364a;
  border: 1px solid #a3b4bf;
}

.dictionary-help p {
  text-indent: 2em;
  margin: 6px 0;
}

.audio-preview audio {
  width: 100%;
  max-width: 640px;
}

.auto-compose-row {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  padding: 5px 0;
  min-height: 80px;
  box-sizing: border-box;
}

.auto-compose-row-btn {
  display: inline-block;
  width: 70px;
  text-align: center;
  cursor: pointer;
  flex-shrink: 0;
}

.auto-compose-row-btn img {
  width: 32px;
  height: 32px;
}

.beat-config-span {
  display: inline-block;
  background-color: rgb(255 150 150 / 0.1);
  vertical-align: top;
}

.beat-tokens-line {
  line-height: 1.5;
}

.beat-syllable,
.beat-separator {
  white-space: pre;
}

.beat-caption {
  display: inline-block;
  text-align: center;
  width: 100%;
}

.eye-curve-col {
  display: inline-flex;
  align-items: flex-start;
  gap: 4px;
  vertical-align: top;
}

.eye-curve-label-block {
  display: inline-block;
  text-align: center;
  vertical-align: top;
}

.eye-icon {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.eye-dropdown {
  display: inline-block;
  position: relative;
  vertical-align: top;
}

.eye-dropdown-trigger {
  display: inline-block;
  cursor: pointer;
  text-align: center;
}

.eye-thumb-wrap {
  display: inline-flex;
  align-items: flex-start;
}

.eye-thumbnail {
  display: block;
  width: 150px;
  height: 50px;
  background-color: rgb(0 0 255 / 0.03);
}

.eye-dropdown-arrow {
  width: 15px;
  height: 18px;
  margin-top: 16px;
}

.eye-dropdown-name {
  display: block;
  text-align: center;
  white-space: nowrap;
}

.eye-dropdown-list {
  position: absolute;
  z-index: 200;
  left: 15px;
  top: 0;
  background: rgb(230 230 230 / 0.95);
  border: 1px solid gray;
  max-height: 420px;
  overflow: auto;
  white-space: nowrap;
}

.eye-dropdown-item {
  padding: 4px 8px;
  cursor: pointer;
  border: 1px outset;
  text-align: center;
}

.eye-dropdown-item:hover {
  background: rgb(200 250 200);
}

.eye-dropdown-item.selected {
  background: rgb(200 200 255);
}

.auto-compose-detail-link {
  cursor: pointer;
}

.tech-timbre-select {
  max-width: 88px;
  font-size: 12px;
}

.compose-overlay .tool-editor-bg { object-fit: fill; }
.compose-overlay .tool-editor-title {
  font-size: 2em;
  font-weight: bold;
  margin: 12px 150px 46px;
}
.compose-overlay .tool-editor-back {
  position: sticky;
  top: 0;
  height: 0;
  z-index: 2;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-right: 24px;
  box-sizing: border-box;
}
.compose-overlay .tool-editor-back-btn { position: static; }
.compose-overlay .tool-editor-back-btn img { display: block; }
.compose-overlay .tool-editor-back-btn br { display: none; }
.compose-save, .compose-menu button {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  padding: 0;
  cursor: pointer;
  line-height: 1.4;
}
.compose-save { height: fit-content; }
.compose-menu button:disabled { opacity: .55; cursor: default; }
.compose-menu button:hover:not(:disabled), .compose-save:hover { background: #ffffff80; }
.compose-save img, .compose-menu img { display: block; margin: auto; }
.compose-home { margin: 0 -16px; }
.compose-menu { display: flex; flex-wrap: wrap; gap: 18px; margin: 22px 0 48px; }
.compose-home p { text-align: right; font-size: small; line-height: 1.5; color: #0008; }
@media (max-width: 640px) {
  .compose-overlay .tool-editor-title { margin: 0 0 20px; padding-top: 60px; }
}

.compose-sub .tool-editor-bg { opacity: .9; }
.compose-sub .tool-editor-title {
  display: flex; justify-content: center; align-items: center; gap: 18px;
  height: 60px; position: sticky; top: 0; margin: 0 0 20px;
  border: 2px outset; border-radius: 10px; font-weight: normal;
  backdrop-filter: blur(10px); z-index: 2;
}
.compose-sub .tool-editor-back { z-index: 5; }
.compose-sub .tool-editor-content { padding-inline: 0; }
.eye-info { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin: 24px 0; }
.eye-info input { width: 120px; box-sizing: border-box; }
.eye-info label + label input { width: 300px; }
.eye-info button, .eye-page > button { border: 0; background: none; padding: 0; cursor: pointer; }
.eye-info button img { width: 16px; height: 16px; }
.eye-info button:disabled { cursor: not-allowed; filter: grayscale(1); }
.eye-warning { display: inline-block; position: sticky; top: 64px; padding: 10px; background: #c8ff004d; border-bottom: 1px solid #ccc; font-size: larger; z-index: 1; }
.eye-preset-list {
  width: 190px;
}

.eye-preset-item {
  padding: 6px;
  cursor: pointer;
  text-align: center;
  border-bottom: 1px solid rgb(0 0 0 / 0.1);
}

.eye-preset-item.selected {
  background: rgb(70 140 255 / 0.35);
}

.eye-segment-card {
  border: 1px solid rgb(0 0 0 / 0.2);
  padding: 8px;
  margin-bottom: 8px;
  background: rgb(255 255 255 / 0.25);
}

.marker-editor {
  position: absolute;
  z-index: 30000;
  border-style: outset;
  border-width: 2px;
  padding: 17px;
  background-color: rgba(235, 235, 235, 0.83);
  white-space: nowrap;
}

.marker-icon-picker {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: 50px;
  height: 20px;
  margin-bottom: 5px;
}

.marker-icon-picker img {
  width: 20px;
  height: 20px;
  cursor: pointer;
  box-sizing: border-box;
}

.marker-icon-picker img.selected {
  outline: 2px solid rgb(30, 100, 220);
  outline-offset: 1px;
}

.marker-content-input {
  width: 100%;
  box-sizing: border-box;
}

.marker-editor-gap {
  display: inline-block;
  height: 8px;
}

.marker-slider-row {
  display: flex;
  align-items: center;
  gap: 4px;
}

.marker-slider-label {
  display: inline-block;
  width: 80px;
  text-align: right;
}

.marker-slider-row input[type='range'] {
  width: 200px;
}

.marker-toolbar-spacer {
  display: inline-block;
  width: 80px;
  height: 5px;
}

.score-head.marker-delete-hover {
  background-color: rgb(255 100 100 / 0.2);
}

.legacy-panel-iframe {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  border: 0;
  z-index: 15000;
  background: transparent;
}

.tool-item.disabled {
  opacity: 0.3;
  pointer-events: none;
}

.local-background {
  position: fixed;
  inset: 0;
  z-index: -3;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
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

.singer-select { width: 122px; }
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

.roll-tools, .pitch-hit { display: none; }
.score-strip {
  touch-action: pan-x pan-y;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
}

.staff-note, .staff-note *, .duration-hit, .score-svg circle, .staff-marker,
.technique-svg circle, .technique-svg rect[style] {
  touch-action: none;
  user-select: none;
}
.duration-hit { stroke: transparent; stroke-width: 6px; }
.score-strip.pan-only svg { pointer-events: none; }
@media (max-width: 760px), (any-pointer: coarse) {
  .pitch-hit { display: block; }
  .technique-svg circle { r: 5px; }
  .technique-drag { min-width: 44px; -webkit-touch-callout: none; }
  .duration-hit { stroke-width: 26px; }
  .roll-tools {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
    margin: 6px 0;
    font-size: 14px;
  }
  .roll-tools button {
    font: inherit;
    min-width: 36px;
    min-height: 40px;
    padding: 0 7px;
    background: rgb(255 255 255 / 58%);
    border: 1px solid #80858b;
    border-radius: 5px;
    touch-action: manipulation;
  }
  .roll-tools button[aria-pressed="true"] {
    background: #22674c;
    border-color: #164f38;
    color: white;
  }
  .roll-tools small { flex-basis: 100%; font-size: 13px; }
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
  overflow: hidden;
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
  font-size: 13.3333px;
  margin-right: 2px;
}

.technique-drag {
  display: inline-block;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.technique-toolbar.pan-only .technique-drag {
  opacity: .45;
  touch-action: auto;
  cursor: default;
}
.technique-drag > * { pointer-events: none; }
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
  width: 140px;
  text-align: center;
  padding-top: 8px;
  white-space: nowrap;
}

.sub-instrument-title {
  display: block;
  font-size: 13px;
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
  width: 100px;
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

.welcome-progress-track {
  position: absolute;
  inset: 3px;
}

.welcome-progress-fill {
  display: flex;
  height: 100%;
  overflow: hidden;
}

.welcome-progress-fill img {
  width: 10px;
  min-width: 0;
  height: 100%;
}

.welcome-progress-fill img:nth-child(2) {
  flex: 1 1 0;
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

.mobile-tools { display: none; }
.add-sentence {
  float: right;
  cursor: pointer;
  font: inherit;
  min-height: 32px;
  margin-bottom: 4px;
}

.lyric-input, .rows-after { clear: both; display: block; }
.retro-range { touch-action: manipulation; }
.row-params-col { max-width: 100%; }
.volume-line, .param-line { max-width: 100%; flex-wrap: wrap; }
.volume-line { justify-content: center; }
.welcome-center { max-width: calc(100vw - 16px); }
.welcome-card {
  max-width: 100%;
  box-sizing: border-box;
  max-height: 90dvh;
  overflow: auto;
  overflow-wrap: anywhere;
}

@media (max-width: 760px) {
  .mobile-tools {
    display: block;
    order: 1;
    margin-left: auto;
    background: transparent;
    font: inherit;
    cursor: pointer;
    border: 0;
    min-height: 44px;
  }
  .convert-group { display: inline-flex; align-items: center; width: auto; gap: 3px; }
  .auto-convert { position: static; }
  .toolbar.compact .play-item ~ .tool-item { display: none; }
  .toolbar-wrap { position: relative; text-align: left; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 6px 0; max-width: 100%; }
  .toolbar > .tool-item { min-width: 40px; }
  .top-spacer, .top-spacer + br { display: none; }
  .song-title-wrap { margin-top: 12px; }
  .add-sentence { min-height: 44px; padding: 0 12px; }
  .lyric-label { line-height: 44px; }
  .lyric-input { min-height: 40px; background: rgb(255 255 255 / 40%); }
  .row-line { line-height: 2; overflow-wrap: anywhere; }
  .score-head { overflow-x: auto; }
  .technique-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 8px 5px;
    overflow: visible;
    white-space: normal;
  }
  .tech-mode-group { display: flex; flex-wrap: wrap; flex-basis: 100%; gap: 8px; }
  .technique-item { max-width: 94px; overflow-wrap: anywhere; }
  .technique-item .tech-timbre-select { display: block; margin: 0 auto; }
  .tech-timbre-select + br { display: none; }
  .row-actions { flex-wrap: wrap; justify-content: center; }
  .row-params { justify-content: center; }
  .row-params-col { flex-wrap: wrap; }
  .volume-line { display: grid; grid-template-columns: auto minmax(0, 1fr); white-space: normal; }
  .retro-range { max-width: 100%; height: 32px; }
  .volumes-col { align-items: stretch; }
  .welcome-center { width: calc(100vw - 16px); }
  .welcome-card { padding: 16px; }
  .welcome-title { font-size: 22px; }
  .welcome-message { font-size: 18px; }
  .welcome-progress, .welcome-progress-bg { width: 100%; }
  .welcome-center .welcome-card { width: 100%; }
}
</style>
