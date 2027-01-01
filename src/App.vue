<script setup lang="ts">
import { computed, unref, defineAsyncComponent, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { locale, localeOptions, setLocale, t } from './i18n';
import type { Locale, MessageKey } from './i18n';
import './core/plugins';
import { playbackScrollDelta, slidePlayback } from './core/playbackScroll';
import { audioUrl, normalizeAudio } from './core/globalAudio';
import { requestHealth, requestMidiSynthesis } from './bridge/api';
import { editableStages } from './core/dsc';
import { addDefaultTone } from './core/importTips';
import { PITCH_GRID, pitchFunction, trillPhase } from './core/pitchCurve';
import ThemeSwitch from './ThemeSwitch.vue';
import TimbreGrab from './TimbreGrab.vue';
import { clearTemporary, readTemporary, saveTemporary } from './core/tempProject';
import { getEyePresets } from './core/autocompose';
import type { EyeConfig } from './core/autocompose';
import { DEFAULT_BEAT_CONFIG } from './core/defaultBeatConfig';
import { createBlankProject, createBlankRow } from './core/lyrics';
import { getActiveG2PEngine } from './core/g2p/registry';
import { getActiveSynthesisBackend } from './core/backends/registry';
import type { BackendPlan } from './core/backends/types';
import {
  STAFF_HEIGHT,
  STAFF_MAX_PITCH,
  STAFF_MIN_PITCH,
  STAFF_ROW_HEIGHT,
  STAFF_SCROLL_ROW_DEFAULT,
  buildRowViews,
  karaokeProgress,
  pitchRowIndex,
  pitchToViewY,
} from './core/rows';
import type { RowMarkerView, RowView } from './core/rows';
import type { RulerTick, StaffLine, TechniqueCurve, TechniqueHandle, TechniqueControl, StaffNote, StaffMarker, TransitionHandleView, MarkerEditorState, PianoKey } from './core/scoreTypes';
import { instruments } from './core/instruments';
import { parseInstrumentSlots } from './core/midi';
import { encodeWavPcm16 } from './core/wav';
import { ProjectHistory } from './core/projectHistory';
import { readScoreNotesClipboard, writeScoreNotesClipboard } from './core/noteClipboard';
import type { PhonemizerData } from './core/types';
import { asDict, cloneValue, readFieldInput, setField } from './core/values';
import { parseArrangement, serializeArrangement } from './core/arrangement';
import type { ArrangePanelState } from './core/arrangement';
import { normalizeBeatData } from './core/beatData';
import type { BeatPatternModel, BeatPanelState } from './core/beatData';
import { displayTextWidth, polylinePath, rgbAlpha, techniqueColor, techniqueDome, techniqueY } from './core/scoreGeometry';
import { buildEyeThumbnail } from './core/eyeThumbnail';
import type { EyeThumbnail } from './core/eyeThumbnail';
import { useLocalSingers } from './composables/useLocalSingers';
import { requestBackendSynthesis } from './bridge/api';
import { decodeWavPcm16 } from './core/wav';
import { bankKey, clearTimings, storeTimings, timingPayload, validTiming, type PhoneTiming } from './core/diffTiming';
import { usePreviewPlayer } from './composables/usePreviewPlayer';
import { useArrangePanel } from './composables/useArrangePanel';
import { useBeatPanel } from './composables/useBeatPanel';
import { composeMenu, useAutoComposePanel } from './composables/useAutoComposePanel';
import { useTimbrePanel } from './composables/useTimbrePanel';
import type { TimbrePanelState } from './composables/useTimbrePanel';
import { useScoreEditing } from './composables/useScoreEditing';
import { usePlayback } from './composables/usePlayback';
import { useRangeWheel } from './composables/useRangeWheel';
import ArrangePanel from './components/panels/ArrangePanel.vue';
import TimbrePanel from './components/panels/TimbrePanel.vue';
import BeatPanel from './components/panels/BeatPanel.vue';
import ImportAudioPanel from './components/panels/ImportAudioPanel.vue';
import DictionaryPanel from './components/panels/DictionaryPanel.vue';
import AutoComposePanel from './components/panels/AutoComposePanel.vue';
import Toolbar from './components/panels/Toolbar.vue';
import ScoreSheet from './components/panels/ScoreSheet.vue';
import RowParamsPanel from './components/panels/RowParamsPanel.vue';
import AutoComposeRow from './components/panels/AutoComposeRow.vue';
import FileInfoOverlay from './components/panels/FileInfoOverlay.vue';
import WelcomeOverlay from './components/panels/WelcomeOverlay.vue';
import MarkerEditor from './components/panels/MarkerEditor.vue';

interface PanelState {
  title: string;
  body: string;
  missingToneRows?: ReadonlySet<number>;
}

type ToolPanelKind = 'arrange' | 'timbre' | 'beat' | 'importAudio' | 'dictionary' | 'autocompose';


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

const baseBeatWidth = PITCH_GRID;
const scoreStrip = ref<HTMLElement | null>(null);
const rollZoom = ref(100);
const beatWidth = computed(() => baseBeatWidth * rollZoom.value / 100);
const fineBeat = ref(false);
const lockEffects = ref(false);
const panOnly = ref(false);
const cancelNoteDrag = ref<(() => void) | undefined>(undefined);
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
  cancelNoteDrag.value?.();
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
const projectDocument = ref<Record<string, unknown> | null>(null);
const mixedSamplesCache = ref<{ samples: Int16Array; sampleRate: number } | null>(null);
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
const DiffDictionEditor = defineAsyncComponent(() => import('./DiffDictionEditor.vue'));
const diffDiction = ref<{ singer: string; lyric: string; timing?: PhoneTiming; save?: (frames: number[]) => void } | null>(null);
async function openDiffDiction(row: RowView, index: number, lyric: string) {
  const raw = currentRawRow();
  const singer = localSingers.value.find(s => s.id === effectiveRowSingerId(raw));
  if (!raw || !singer) return;
  if (singer.kind !== 'diffsinger') {
    openPanel('UTAU', t('diction.sample'));
    return;
  }
  const current = plan.value;
  const lane = current?.rowLanes.find(l => l.row_index === row.index);
  const request = asDict(current && lane ? current.requests[lane.request_index] : null);
  const id = 'n' + index;
  const notes = request.notes;
  const note = Array.isArray(notes) && notes.find(n => n.id === id);
  if (!note) { openPanel('DiffSinger', t('diction.unavailable')); return; }
  diffDiction.value = { singer: singer.name, lyric };
  const dialog = diffDiction.value;
  const valid = () => plan.value === current && raw === currentRawRow() && effectiveRowSingerId(raw) === singer.id;
  try {
    const blob = await requestBackendSynthesis('singer-' + singer.id, {
      ...timingPayload(raw, notes, singer, true), total_seconds: request.total_seconds, diff_settings: diffSettings.value,
    });
    const timing = decodeWavPcm16(await blob.arrayBuffer()).timings?.[id];
    if (dialog !== diffDiction.value) return;
    if (!valid()) { diffDiction.value = null; return; }
    if (!validTiming(timing)) throw new Error(t('diction.unavailable'));
    dialog.timing = timing;
    const store = (frames: number[]) => storeTimings(raw, [note], singer,
      { [id]: { ...timing, frames } }, rowSingers.value.has(raw));
    if (store(timing.frames)) saveTempProject();
    dialog.save = frames => {
      if (!valid() || !store(frames)) return;
      clearExport();
      pushProjectHistory();
      saveTempProject();
    };
  } catch (error) {
    if (dialog !== diffDiction.value) return;
    diffDiction.value = null;
    openPanel('DiffSinger', error instanceof Error ? error.message : String(error));
  }
}
function closeDiffDiction(frames?: number[]) {
  if (frames) diffDiction.value?.save?.(frames);
  diffDiction.value = null;
}
const diction = ref<{ title: string; stages: Record<string, unknown>[]; index: number } | null>(null);
function openDiction(note: StaffNote) {
  const row = activeRow.value;
  const item = row?.notes.find(n => n.id === note.key);
  const data = getActiveG2PEngine().getRuntimeData?.<PhonemizerData>();
  if (!row || !item || panOnly.value || diction.value || diffDiction.value) return;
  const raw = rawNoteAt(row, item.index);
  const syllable = asDict(raw?.音节发音);
  if (!raw || raw.连音 || raw.休止符 || syllable.休止符) return;
  if (rowUsesLocalSinger(currentRawRow())) {
    void openDiffDiction(row, item.index, note.display);
    return;
  }
  if (!data) return;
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
const timbrePanel = ref<TimbrePanelState>({ list: [], selected: 0, opacity: 1, whitening: 0, avatarZoom: 1, avatarOffsetX: 0, avatarOffsetY: 0 });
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
const lyric = ref('');
const language = ref('chinese');
const editingLyric = ref(false);
const showDownloadMenu = ref(false);
const mode = ref('vocal');
const beatMode = computed(() => mode.value.includes('beat') || mode.value.includes('instrument'));
const originalBeatNames = new WeakMap<BeatPatternModel, string>();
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

function refreshProjectPlan(project: Record<string, unknown> | null = projectDocument.value): void {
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
const followPlayback = ref(false);
const techniqueHeight = ref(100);
const techniqueView = ref('techniques');
const rawDataVersion = ref(0);
const eyePresetVersion = ref(0);
const eyeDropdownRef = ref<HTMLElement | null>(null);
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
  return getEyePresets(projectDocument.value ?? {});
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
  const raw = projectDocument.value?.['音色'];
  if (Array.isArray(raw)) {
    const names = raw
      .map((item) => asDict(item)['名称'])
      .filter((name): name is string => typeof name === 'string' && name.length > 0);
    if (names.length > 0) return names;
  }
  return ['女生1'];
});

type PlaybackControls = { clearExport: () => void; runAutoCompose: () => void };
let playbackApi: PlaybackControls | null = null;
function clearExport() { playbackApi?.clearExport(); }
function runAutoCompose() { playbackApi?.runAutoCompose(); }

const {
  localSingers,
  singerId,
  diffSettings,
  localSlots,
  rowSingers,
  selectedSinger,
  effectiveRowSingerId,
  rowUsesLocalSinger,
  copyRowSinger,
  slotValue,
  activeRowUsesLocalSinger,
  roleSelectValue,
  selectSuperCharmTimbre: chooseOriginal,
  selectLocalSinger: chooseLocal,
  discoverSingers,
  discoverDiffSettings,
  onDiffSettingChange,
} = useLocalSingers({
  activeRow,
  currentRawRow,
  timbreNameOptions,
  rawDataVersion,
  timbrePanel,
  clearExport,
});

function clearChangedBanks() {
  const rawRows = projectDocument.value?.声乐曲;
  if (!Array.isArray(rawRows)) return;
  let changed = false;
  for (const raw of rawRows) {
    if (!raw || rowSingers.value.has(raw)) continue;
    if (clearTimings(raw, selectedSinger.value)) changed = true;
  }
  if (changed) { pushProjectHistory(); saveTempProject(); }
}
function selectLocalSinger(id: number) {
  chooseLocal(id);
  clearChangedBanks();
}
function selectSuperCharmTimbre(index: number) {
  chooseOriginal(index);
  clearChangedBanks();
}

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

const {
  eyeDropdownOpen,
  autoComposePanelState,
  composeSubpage,
  defaultEyeNames,
  autoComposeEyes,
  autoComposeEyeThumbs,
  autoComposeSelectedSegments,
  autoComposePotentials,
  autoComposeSelectedPotential,
  toggleNoteBeatEnd,
  selectEyeCurve,
  applyEyeCurveToAllRows,
  openAutoComposePanel,
  selectComposeStep,
  duplicateEye,
  renameEye,
  autoComposeEyeAdd,
  autoComposeEyeDelete,
  autoComposeSegmentAdd,
  autoComposeSegmentDelete,
  autoComposePotentialAdd,
  autoComposePotentialDelete,
  initAutoComposePanel,
  commitAutoComposePanel,
  runAutoComposeRow,
} = useAutoComposePanel({
  toolPanel,
  activeRow,
  currentRawRow,
  activeRowAutoSettings,
  activeEyePreset,
  rawDataVersion,
  eyePresetVersion,
  rows,
  activeRowIndex,
  getProject: () => projectDocument.value,
  ensureProjectDocument,
  bumpRawData,
  refreshProjectPlan,
  clearExport,
  pushProjectHistory,
  saveTempProject,
  openPanel,
  openToolPanel,
  applyToolPanel,
  runAutoCompose,
});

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
  const midiAt = pitchFunction(row);
  const parts: string[] = [];
  const width = staffWidth.value;
  const scrollRow = pitchScrollRow.value;
  for (let x = 0; x <= width; x += 1) {
    const y = pitchToViewY(midiAt(x / beatWidth.value), scrollRow);
    parts.push(`${x === 0 ? 'M' : 'L'}${x},${y.toFixed(2)}`);
  }
  return parts.join(' ');
});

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
        const phase = trillPhase(event, beat, localSeconds);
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

const {
  SCROLL_THUMB_HEIGHT,
  TECH_THUMB_HEIGHT,
  cancelTechniqueDrag,
  closeMarkerEditor,
  commitNoteEdit,
  markerToolButtonStyle,
  markerToolButtonTitle,
  onMarkerContentFocus,
  onMarkerHover,
  onMarkerHueInput,
  onMarkerOpacityInput,
  onPitchWheel,
  openMarkerEditor,
  pickTechniquePoint,
  rawNoteAt,
  setMarkerIcon,
  staffScrollThumbTop,
  startMarkerCreateDrag,
  startMarkerDrag,
  startNoteDrag,
  startStaffScrollDrag,
  startTechResize,
  startTechniqueControlDrag,
  startTechniqueCreateDrag,
  startTechniqueHandleDrag,
  startTransitionDrag,
  techMiniTrackHeight,
  techThumbTop,
  techniqueDropX,
  techniqueWaveformPath,
} = useScoreEditing({
  activeRow,
  activeRowIndex,
  beatWidth,
  cancelNoteDrag,
  clearExport,
  fineBeat,
  finishPendingLyrics,
  instrumentSoloSamples,
  lockEffects,
  markerDeleteHover,
  markerDragActive,
  markerDragOffset,
  markerDragPreviewVisible,
  markerDraggingOverStaff,
  markerEditor,
  markerEditorMarker,
  markerEditorPanelRef,
  markerHoverKey,
  mixedSamplesCache,
  openDiction,
  panOnly,
  pitchScrollRow,
  projectDocument,
  pushProjectHistory,
  refreshProjectPlan,
  rows,
  saveTempProject,
  scoreHeadRef,
  staffSvgRef,
  staffWidth,
  t,
  techniqueControls,
  techniqueHandles,
  techniqueHeight,
  techniqueView,
  waveformVersion,
});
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

// Keep simultaneous lyrics together above the editor instead of splitting
// them across the piano roll. Both lists retain the original row order.
const chorusEnd = computed(() => {
  const selected = activeRowIndex.value;
  if (!followPlayback.value || selected < 0 || playingRowIndices.value.size < 2) return -1;
  const first = rows.value.findIndex(row => playingRowIndices.value.has(row.index));
  if (first < 0 || first > selected) return -1;
  for (let i = rows.value.length - 1; i >= selected; i--) {
    if (playingRowIndices.value.has(rows.value[i].index)) return i;
  }
  return -1;
});
const rowsBefore = computed(() => {
  if (activeRowIndex.value === -1) return rows.value;
  return rows.value.slice(0, chorusEnd.value >= 0 ? chorusEnd.value + 1 : activeRowIndex.value);
});
const afterStart = computed(() => Math.max(chorusEnd.value, activeRowIndex.value) + 1);
const rowsAfter = computed(() => activeRowIndex.value === -1 ? [] : rows.value.slice(afterStart.value));

// Watch changes in any voice without restarting the slide on every audio frame.
const followedRows = computed(() => followPlayback.value ? [...playingRowIndices.value].join(',') : '');
const playbackBar = ref<HTMLElement | null>(null);
watch([followedRows, activeRowIndex], async ([indices], _, cleanup) => {
  if (!indices) return;
  let cancelled = false;
  let stop: (() => void) | undefined;
  function align() {
    stop?.();
    const toolbar = document.querySelector('.toolbar-wrap')?.getBoundingClientRect();
    const top = Math.max(0, toolbar?.bottom ?? 0) + 36;
    const bottom = (playbackBar.value?.getBoundingClientRect().top ?? window.innerHeight) - 16;
    const group = Array.from(document.querySelectorAll<HTMLElement>('[data-playback-row] .row-playing'));
    const expanded = activeRow.value?.index;
    if (expanded !== undefined && playingRowIndices.value.has(expanded) && chorusEnd.value < 0 && lyricsBlockRef.value) {
      group.push(lyricsBlockRef.value);
    }
    const lead = group.findIndex(el => el.parentElement?.dataset.playbackRow === String(expanded));
    const bounds = group.map(el => el.getBoundingClientRect());
    stop = slidePlayback(playbackScrollDelta(bounds, Math.max(0, lead), { top, bottom }));
  }
  cleanup(() => {
    cancelled = true;
    stop?.();
    window.removeEventListener('resize', align);
  });
  await nextTick();
  if (cancelled) return;
  align();
  window.addEventListener('resize', align);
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
  return !convertedRows.value[row.index] && (busy.value || converting.value);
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
  const list = asDict(projectDocument.value?.打节拍).打节拍;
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
      copyRowSinger(current, row);
      if (current.本行声库) row.本行声库 = current.本行声库;
      else delete row.本行声库;
      clearTimings(row, localSingers.value.find(s => s.id === effectiveRowSingerId(row)));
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
  if (!projectDocument.value || !activeRow.value) return;
  const rawRows = rawRowsArray();
  const rawRow = rawRows[activeRow.value.index];
  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) return;
  copiedRow.value = JSON.parse(JSON.stringify(rawRow)) as Record<string, unknown>;
}

function pasteRow() {
  finishPendingLyrics();
  if (!projectDocument.value || !activeRow.value || !copiedRow.value) return;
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
  if (!projectDocument.value || !activeRow.value) return;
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
  if (!projectDocument.value || !activeRow.value) return;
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
  if (!projectDocument.value) return '';
  const rawRows = Array.isArray(projectDocument.value['声乐曲'])
    ? (projectDocument.value['声乐曲'] as unknown[])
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
  if (!projectDocument.value) return;
  const rawRows = Array.isArray(projectDocument.value['声乐曲'])
    ? (projectDocument.value['声乐曲'] as unknown[])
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
    discoverDiffSettings(),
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

const timbreSelected = computed(() => timbrePanel.value.list[timbrePanel.value.selected] ?? null);

function openToolPanel(kind: ToolPanelKind) {
  finishPendingLyrics();
  closeMarkerEditor();
  stopPlayback();
  const project = ensureProjectDocument();
  if (kind === 'arrange') {
    arrangePanel.value = { tracks: parseArrangement(project['编曲']), selected: 0 };
  } else if (kind === 'timbre') {
    openTimbrePanel(project);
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
    initAutoComposePanel(project);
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
    saveTimbreSettings();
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
    commitAutoComposePanel(project);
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
  const run = beginPreview();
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
    if (!isPreviewCurrent(run)) return;
    const bytes = encodeWavPcm16(pcm, 16000);
    await playPreviewBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' }), run);
  } catch (error) {
    if (!isPreviewCurrent(run)) return;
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
  if (!projectDocument.value) return;
  const select = event.target as HTMLSelectElement | null;
  const raw = currentRawRow();
  if (!select || !raw) return;
  if (slot === 0 && select.value.startsWith('local:')) {
    const id = Number(select.value.slice(6));
    const singer = localSingers.value.find(s => s.id === id);
    if (!singer) return;
    rowSingers.value.set(raw, id);
    raw.本行声库 = { kind: singer.kind, folder: singer.folder };
    clearTimings(raw, singer);
    pushProjectHistory();
    saveTempProject();
    rawDataVersion.value += 1;
    clearExport();
    return;
  }
  if (slot > 0 && rowUsesLocalSinger(raw)) {
    localSlots.value.set(raw, { ...localSlots.value.get(raw), [slot]: select.value });
    rawDataVersion.value += 1;
    clearExport();
    return;
  }
  if (slot === 0) {
    rowSingers.value.set(raw, 'supercharm');
    raw.本行声库 = { kind: 'supercharm' };
    clearTimings(raw);
  }
  const rawIndex = activeRow.value?.index ?? 0;
  let roles = Array.isArray(raw['角色']) ? [...(raw['角色'] as unknown[])] : [];
  while (roles.length < 5) roles.push('');
  roles[slot] = select.value;
  raw['角色'] = roles;
  const rowDoc = buildRowViews(projectDocument.value);
  rows.value = rowDoc.rows;
  const nextIndex = rowDoc.rows.findIndex((item) => item.index === rawIndex);
  if (nextIndex >= 0) activeRowIndex.value = nextIndex;
  refreshProjectPlan();
  rawDataVersion.value += 1;
  clearExport();
  pushProjectHistory();
  saveTempProject();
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
const previewPlayer = usePreviewPlayer();
const { previewBusy, previewError, stopPreview, beginPreview, isPreviewCurrent, playPreviewBlob } = previewPlayer;
const {
  grabIndex,
  grabDraft,
  startGrab,
  finishGrab,
  downloadGrabDraft,
  toneUpload,
  toneClipboard,
  showAvatar,
  restoreAvatarSettings,
  saveTimbreSettings,
  openTimbrePanel,
  auditionTone,
  addingZhao,
  hasThicknessVoice,
  addZhaoVoice,
  saveGrab,
  importTones,
  exportTone,
  choosePortrait,
  pasteTone,
  commitTones,
  addTimbre,
  copyTimbre,
  deleteTimbre,
  updateTimbreField,
} = useTimbrePanel({
  timbrePanel,
  timbreSelected,
  toolPanel,
  rawDataVersion,
  activeRow,
  refreshProjectViews,
  rawRowsArray,
  applyLyricWithG2P,
  createPlanForProject,
  preview: previewPlayer,
});

const {
  arrangeSelectedTrack,
  arrangeAddTrack,
  arrangeDeleteTrack,
  arrangeCopyTrack,
  arrangePasteTrack,
  arrangeInsertTrack,
  arrangeAddSlot,
  arrangeRemoveSlot,
  arrangeAddNote,
  setSlotColor,
  arrangeRemoveNote,
} = useArrangePanel(arrangePanel);
const {
  beatPatternList,
  beatCurrentPattern,
  beatCurrentNotes,
  beatInstrumentNames,
  renderBeats,
  previewBeat,
  beatAddPattern,
  beatDeletePattern,
  beatAddNote,
  beatRemoveNote,
  beatExportConfig,
  beatImportConfig,
} = useBeatPanel({
  beatPanel,
  preview: previewPlayer,
  openPanel,
});

const avatar = computed(() => {
  void rawDataVersion.value;
  if (!showAvatar.value) return '';
  if (toolPanel.value === 'timbre') {
    const singer = selectedSinger.value;
    if (singerId.value !== -1) {
      return singer?.portrait ? `/api/singers/${singer.id}/portrait` : '';
    }
  } else {
    const localId = effectiveRowSingerId(currentRawRow());
    if (localId !== null) {
      const bank = localSingers.value.find(s => s.id === localId);
      return bank?.portrait ? `/api/singers/${bank.id}/portrait` : '';
    }
  }
  const tones = projectDocument.value?.['音色'];
  const selected = toolPanel.value === 'timbre' ? timbreSelected.value :
    Array.isArray(tones) ? tones.find(tone => tone.名称 === activeRow.value?.role) ?? tones[0] : null;
  return selected?.头像 ? 'data:image/png;base64,' + selected.头像 : (selected ? '/_742/_751.png' : '');
});
const avatarStyle = computed(() => ({
  opacity: timbrePanel.value.opacity,
  filter: 'brightness(' + (1 + timbrePanel.value.whitening) + ') var(--avatar-tone, )',
  width: (30 * Number(timbrePanel.value.avatarZoom ?? 1)) + 'vw',
  right: (-Number(timbrePanel.value.avatarOffsetX ?? 0)) + 'vw',
  top: (10 + Number(timbrePanel.value.avatarOffsetY ?? 0)) + 'vw',
}));
function openPanel(title: string, body = '', missingToneRows?: ReadonlySet<number>) {
  if (/SUPERCHARM_(TIMIDITY|SF2)/.test(body)) body = t('tool.midiUnavailable');
  panel.value = { title, body, missingToneRows };
}

function fillImportedTone() {
  const project = projectDocument.value;
  const indices = panel.value?.missingToneRows;
  if (project && indices && addDefaultTone(project, indices)) {
    rows.value = buildRowViews(project).rows;
    rawDataVersion.value++;
    refreshProjectPlan(project);
    clearExport();
    pushProjectHistory();
    saveTempProject();
  }
  closePanel();
}

function updateHistoryButtons() {
  canUndo.value = projectHistory.canUndo;
  canRedo.value = projectHistory.canRedo;
}

function pushProjectHistory() {
  if (!projectDocument.value) return;
  projectHistory.push(projectDocument.value);
  updateHistoryButtons();
}

function resetProjectHistory() {
  if (projectDocument.value) projectHistory.reset(projectDocument.value);
  updateHistoryButtons();
}

function ensureProjectDocument(): Record<string, unknown> {
  if (!projectDocument.value) {
    projectDocument.value = createBlankProject({
      language: language.value || 'chinese',
      title: songTitle.value.trim() ? songTitle.value : '',
      now: Date.now(),
    });
  }
  return projectDocument.value;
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
  projectDocument.value = project;
  if (Array.isArray(project.声乐曲)) {
    for (const row of project.声乐曲) {
      if (!Array.isArray(row?.音符)) continue;
      const choice = asDict(row.本行声库);
      if (choice.kind === 'supercharm') {
        rowSingers.value.set(row, 'supercharm');
        continue;
      }
      const selected = localSingers.value.find(s => s.folder === choice.folder && s.kind === choice.kind);
      if (selected) {
        rowSingers.value.set(row, selected.id);
        continue;
      }
      const saved = row.音符.find((note: Record<string, unknown>) => note?.DiffSinger)?.DiffSinger;
      if (!saved) continue;
      const match = localSingers.value.find(s => s.kind === 'diffsinger' && bankKey(s) === saved.bank);
      if (!match) continue;
      if (saved.override) rowSingers.value.set(row, match.id);
      else singerId.value = match.id;
    }
  }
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

let saveRevision = 0;
function finishEdits() {
  commitTitle();
  finishPendingLyrics();
}

function saveHiddenTitle() {
  if (document.hidden) commitTitle();
}

onBeforeUnmount(() => {
  window.removeEventListener('pagehide', finishEdits);
  document.removeEventListener('visibilitychange', saveHiddenTitle);
});

function commitTitle() {
  if (!projectDocument.value || (projectDocument.value['歌曲名称'] ?? '') === songTitle.value) return;
  projectDocument.value['歌曲名称'] = songTitle.value;
  pushProjectHistory();
  saveTempProject();
}

function saveTempProject(): void {
  if (!projectDocument.value) return;
  const revision = ++saveRevision;
  projectDocument.value['歌曲名称'] = songTitle.value;
  try {
    void saveTemporary(JSON.stringify(projectDocument.value)).then(
      () => { if (revision === saveRevision) tempFailed.value = false; },
      () => { if (revision === saveRevision) tempFailed.value = true; },
    );
  } catch {
    tempFailed.value = true;
  }
}

function clearTempProject(): void {
  saveRevision++;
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
  if (projectDocument.value) {
    projectDocument.value['作者'] = fileAuthor.value;
    projectDocument.value['组织'] = fileOrganization.value;
    projectDocument.value['说明'] = fileDescription.value;
  }
}

function focusLyric() {
  lyricInput.value?.focus();
}

let lyricEditOrigin: { text: string; language: string; rowIndex: number } | null = null;

function currentRawRow(): Record<string, unknown> | null {
  if (!projectDocument.value) return null;
  const rawRows = projectDocument.value['声乐曲'];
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
  if (!projectDocument.value) {
    projectDocument.value = createBlankProject({ language: lang, title: songTitle.value, now: Date.now() });
  }
  if (!Array.isArray(projectDocument.value['声乐曲'])) projectDocument.value['声乐曲'] = [];
  const rawRows = projectDocument.value['声乐曲'] as unknown[];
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
  projectDocument.value['正在编辑的行的索引'] = rawIndex;
  const rowDoc = buildRowViews(projectDocument.value);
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

const playback = usePlayback({
  localSingers, rowSingers, saveTempProject,
  activeRow,
  activeRowIndex,
  activeRowPlaying,
  applyProjectDocument,
  autoExpand,
  backendDetail,
  backendStatus,
  beatMode,
  busy,
  convertedRows,
  converting,
  currentTime,
  diffSettings,
  effectiveRowSingerId,
  ensureProjectDocument,
  exportBlob,
  exportName,
  exportUrl,
  fileNameForProject,
  instrumentSoloSamples,
  isPlaying,
  localSlots,
  mode,
  openPanel,
  plan,
  pushProjectHistory,
  refreshProjectPlan,
  renderBeats,
  rowConverting,
  rowUsesLocalSinger,
  rows,
  showDownloadMenu,
  soloRowIndex,
  songTitle,
  statusText,
  stopPreview,
  synthInfo,
  t,
  techniqueView,
  waveformVersion,
  projectDocument,
  mixedSamplesCache,
});
playbackApi = playback;

const {
  cancelConvert,
  cancelSynthesis,
  checkBackend,
  convertAll,
  convertRow,
  downloadAutoInstrument,
  downloadMidi,
  downloadProject,
  downloadSimplifiedProject,
  downloadSongFilterImage,
  downloadUfdata,
  enlargeSlider,
  exportWav,
  isEnlargedSlider,
  onPickFile,
  onSliderTap,
  playAll,
  playRow,
  resetSlider,
  stopPlayback,
  toggleActiveRowPlay,
} = playback;

useRangeWheel();

onMounted(() => {
  document.addEventListener('click', event => {
    // Commit before toolbar handlers can rebuild the view from stale project data.
    if (event.target instanceof Node && !lyricsBlockRef.value?.contains(event.target)) {
      finishPendingLyrics();
    }
    if (!isEnlargedSlider(event.target)) resetSlider();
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
    if (diction.value || diffDiction.value) return;
    if (toolPanel.value) closeToolPanel();
    else if (markerEditor.value) closeMarkerEditor();
    else if (fileInfoOpen.value) closeFileInfo();
    else if (eyeDropdownOpen.value) eyeDropdownOpen.value = false;
    else if (activeRow.value) collapseRow();
  });
  window.addEventListener('pagehide', finishEdits);
  document.addEventListener('visibilitychange', saveHiddenTitle);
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

const arrangePanelBindings = computed(() => ({
  arrangeAddNote: unref(arrangeAddNote),
  arrangeAddSlot: unref(arrangeAddSlot),
  arrangeAddTrack: unref(arrangeAddTrack),
  arrangeCopyTrack: unref(arrangeCopyTrack),
  arrangeDeleteTrack: unref(arrangeDeleteTrack),
  arrangeInsertTrack: unref(arrangeInsertTrack),
  arrangePanel: unref(arrangePanel),
  arrangePasteTrack: unref(arrangePasteTrack),
  arrangeRemoveNote: unref(arrangeRemoveNote),
  arrangeRemoveSlot: unref(arrangeRemoveSlot),
  arrangeSelectedTrack: unref(arrangeSelectedTrack),
  readFieldInput: unref(readFieldInput),
  setField: unref(setField),
  setSlotColor: unref(setSlotColor),
  t: unref(t),
}));
const avatarControlsBindings = computed(() => ({
  showAvatar: unref(showAvatar),
  setShowAvatar: (value: unknown) => { showAvatar.value = value as typeof showAvatar.value; },
  timbrePanel: unref(timbrePanel),
  t: (key: string) => t(key as Parameters<typeof t>[0]),
  saveTimbreSettings: unref(saveTimbreSettings),
}));
const timbrePanelBindings = computed(() => ({
  addTimbre: unref(addTimbre),
  addZhaoVoice: unref(addZhaoVoice),
  addingZhao: unref(addingZhao),
  applyToolPanel: unref(applyToolPanel),
  asDict: unref(asDict),
  auditionTone: unref(auditionTone),
  avatarControls: unref(avatarControlsBindings),
  bindGrabEditorRef: (el: unknown) => { grabEditor.value = el as typeof grabEditor.value; },
  bindToneUploadRef: (el: unknown) => { toneUpload.value = el as typeof toneUpload.value; },
  choosePortrait: unref(choosePortrait),
  copyTimbre: unref(copyTimbre),
  deleteTimbre: unref(deleteTimbre),
  diffSettings: unref(diffSettings),
  downloadGrabDraft: unref(downloadGrabDraft),
  exportTone: unref(exportTone),
  finishGrab: unref(finishGrab),
  grabDraft: unref(grabDraft),
  grabIndex: unref(grabIndex),
  hasThicknessVoice: unref(hasThicknessVoice),
  importTones: unref(importTones),
  localSingers: unref(localSingers),
  onDiffSettingChange: unref(onDiffSettingChange),
  pasteTone: unref(pasteTone),
  previewBusy: unref(previewBusy),
  previewError: unref(previewError),
  saveGrab: unref(saveGrab),
  selectLocalSinger: unref(selectLocalSinger),
  selectSuperCharmTimbre: unref(selectSuperCharmTimbre),
  selectedSinger: unref(selectedSinger),
  singerId: unref(singerId),
  startGrab: unref(startGrab),
  stopPreview: unref(stopPreview),
  t: unref(t),
  timbrePanel: unref(timbrePanel),
  timbreSelected: unref(timbreSelected),
  toneClipboard: unref(toneClipboard),
  toneUpload: unref(toneUpload),
  updateTimbreField: unref(updateTimbreField),
}));
const beatPanelBindings = computed(() => ({
  beatAddNote: unref(beatAddNote),
  beatAddPattern: unref(beatAddPattern),
  beatCurrentNotes: unref(beatCurrentNotes),
  beatCurrentPattern: unref(beatCurrentPattern),
  beatDeletePattern: unref(beatDeletePattern),
  beatExportConfig: unref(beatExportConfig),
  beatImportConfig: unref(beatImportConfig),
  beatInstrumentNames: unref(beatInstrumentNames),
  beatPanel: unref(beatPanel),
  beatPatternList: unref(beatPatternList),
  beatRemoveNote: unref(beatRemoveNote),
  previewBeat: unref(previewBeat),
  previewBusy: unref(previewBusy),
  previewError: unref(previewError),
  readFieldInput: unref(readFieldInput),
  setField: unref(setField),
  stopPreview: unref(stopPreview),
  t: unref(t),
}));
const importAudioPanelBindings = computed(() => ({
  audioPanel: unref(audioPanel),
  clearGlobalAudio: unref(clearGlobalAudio),
  enlargeSlider: unref(enlargeSlider),
  exportGlobalAudio: unref(exportGlobalAudio),
  globalPreview: unref(globalPreview),
  onImportAudioFile: unref(onImportAudioFile),
  onSliderTap: unref(onSliderTap),
  readFieldInput: unref(readFieldInput),
  setField: unref(setField),
  t: unref(t),
}));
const dictionaryPanelBindings = computed(() => ({
  dictionaryLanguage: unref(dictionaryLanguage),
  dictionaryPreview: unref(dictionaryPreview),
  dictionaryText: unref(dictionaryText),
  setDictionaryLanguage: (value: unknown) => { dictionaryLanguage.value = value as typeof dictionaryLanguage.value; },
  setDictionaryText: (value: unknown) => { dictionaryText.value = value as typeof dictionaryText.value; },
  t: unref(t),
}));
const autoComposePanelBindings = computed(() => ({
  autoComposeEyeAdd: unref(autoComposeEyeAdd),
  autoComposeEyeDelete: unref(autoComposeEyeDelete),
  autoComposeEyeThumbs: unref(autoComposeEyeThumbs),
  autoComposeEyes: unref(autoComposeEyes),
  autoComposePanelState: unref(autoComposePanelState),
  autoComposePotentialAdd: unref(autoComposePotentialAdd),
  autoComposePotentialDelete: unref(autoComposePotentialDelete),
  autoComposePotentials: unref(autoComposePotentials),
  autoComposeSegmentAdd: unref(autoComposeSegmentAdd),
  autoComposeSegmentDelete: unref(autoComposeSegmentDelete),
  autoComposeSelectedPotential: unref(autoComposeSelectedPotential),
  autoComposeSelectedSegments: unref(autoComposeSelectedSegments),
  busy: unref(busy),
  composeMenu: unref(composeMenu),
  converting: unref(converting),
  defaultEyeNames: unref(defaultEyeNames),
  duplicateEye: unref(duplicateEye),
  readFieldInput: unref(readFieldInput),
  renameEye: unref(renameEye),
  selectComposeStep: unref(selectComposeStep),
  setField: unref(setField),
  t: unref(t),
}));

const toolbarBindings = computed(() => ({
  BACKGROUND_OPTIONS: unref(BACKGROUND_OPTIONS),
  MODE_OPTIONS: unref(MODE_OPTIONS),
  autoExpand: unref(autoExpand),
  backendDetail: unref(backendDetail),
  backendStatus: unref(backendStatus),
  background: unref(background),
  bindBackgroundInputRef: (el: unknown) => { backgroundInput.value = el as typeof backgroundInput.value; },
  canRedo: unref(canRedo),
  canUndo: unref(canUndo),
  cancelConvert: unref(cancelConvert),
  cancelSynthesis: unref(cancelSynthesis),
  checkBackend: unref(checkBackend),
  clearExport: unref(clearExport),
  convertAll: unref(convertAll),
  converting: unref(converting),
  downloadAutoInstrument: unref(downloadAutoInstrument),
  downloadMidi: unref(downloadMidi),
  downloadProject: unref(downloadProject),
  downloadSimplifiedProject: unref(downloadSimplifiedProject),
  downloadSongFilterImage: unref(downloadSongFilterImage),
  downloadUfdata: unref(downloadUfdata),
  exportWav: unref(exportWav),
  isPlaying: unref(isPlaying),
  loadLocalBackground: unref(loadLocalBackground),
  localBackground: unref(localBackground),
  locale: unref(locale),
  localeOptions: unref(localeOptions),
  mobileToolsOpen: unref(mobileToolsOpen),
  mode: unref(mode),
  newProject: unref(newProject),
  onLocaleChange: unref(onLocaleChange),
  onPickFile: unref(onPickFile),
  openFileInfo: unref(openFileInfo),
  openGithubPanel: unref(openGithubPanel),
  openHelpPanel: unref(openHelpPanel),
  openToolPanel: unref(openToolPanel),
  playAll: unref(playAll),
  redoProject: unref(redoProject),
  runAutoCompose: unref(runAutoCompose),
  selectBackground: unref(selectBackground),
  setAutoExpand: (value: unknown) => { autoExpand.value = value as typeof autoExpand.value; },
  setMode: (value: unknown) => { mode.value = value as typeof mode.value; },
  showDownloadMenu: unref(showDownloadMenu),
  stopPlayback: unref(stopPlayback),
  t: unref(t),
  tempSaveProject: unref(tempSaveProject),
  undoProject: unref(undoProject),
}));
const scoreSheetBindings = computed(() => ({
  PIANO_KEYS: unref(PIANO_KEYS),
  SCROLL_THUMB_HEIGHT: unref(SCROLL_THUMB_HEIGHT),
  STAFF_HEIGHT: unref(STAFF_HEIGHT),
  STAFF_ROW_HEIGHT: unref(STAFF_ROW_HEIGHT),
  TECH_THUMB_HEIGHT: unref(TECH_THUMB_HEIGHT),
  annotateResizeCursor: unref(annotateResizeCursor),
  bindScoreStripRef: (el: unknown) => { scoreStrip.value = el as typeof scoreStrip.value; },
  bindStaffSvgRefRef: (el: unknown) => { staffSvgRef.value = el as typeof staffSvgRef.value; },
  onMarkerHover: unref(onMarkerHover),
  onPitchWheel: unref(onPitchWheel),
  onRollTouch: unref(onRollTouch),
  openDiction: unref(openDiction),
  openMarkerEditor: unref(openMarkerEditor),
  panOnly: unref(panOnly),
  pickTechniquePoint: unref(pickTechniquePoint),
  pinch: unref(pinch),
  pitchPath: unref(pitchPath),
  pitchScrollRow: unref(pitchScrollRow),
  playheadX: unref(playheadX),
  rgbAlpha: unref(rgbAlpha),
  rulerTicks: unref(rulerTicks),
  staffLines: unref(staffLines),
  staffMarkers: unref(staffMarkers),
  staffNotes: unref(staffNotes),
  staffScrollThumbTop: unref(staffScrollThumbTop),
  staffWidth: unref(staffWidth),
  startMarkerDrag: unref(startMarkerDrag),
  startNoteDrag: unref(startNoteDrag),
  startStaffScrollDrag: unref(startStaffScrollDrag),
  startTechResize: unref(startTechResize),
  startTechniqueControlDrag: unref(startTechniqueControlDrag),
  startTechniqueHandleDrag: unref(startTechniqueHandleDrag),
  startTransitionDrag: unref(startTransitionDrag),
  t: unref(t),
  techMiniTrackHeight: unref(techMiniTrackHeight),
  techThumbTop: unref(techThumbTop),
  techniqueControls: unref(techniqueControls),
  techniqueDropX: unref(techniqueDropX),
  techniqueEventPaths: unref(techniqueEventPaths),
  techniqueGuidePaths: unref(techniqueGuidePaths),
  techniqueHandles: unref(techniqueHandles),
  techniqueHeight: unref(techniqueHeight),
  techniqueView: unref(techniqueView),
  techniqueWaveformPath: unref(techniqueWaveformPath),
  transitionHandles: unref(transitionHandles),
}));
const rowParamsBindings = computed(() => ({
  activeRow: unref(activeRow),
  activeRowConverted: unref(activeRowConverted),
  activeRowPlaying: unref(activeRowPlaying),
  activeRowWaiting: unref(activeRowWaiting),
  auditionInstrument: unref(auditionInstrument),
  beatMode: unref(beatMode),
  cancelSynthesis: unref(cancelSynthesis),
  changeInstrument: unref(changeInstrument),
  changeRowSetting: unref(changeRowSetting),
  convertRow: unref(convertRow),
  enlargeSlider: unref(enlargeSlider),
  instrumentOptions: unref(instrumentOptions),
  instrumentSlots: unref(instrumentSlots),
  localSingers: unref(localSingers),
  onSliderTap: unref(onSliderTap),
  onTimbreSlotChange: unref(onTimbreSlotChange),
  roleSelectValue: unref(roleSelectValue),
  rowBeatNames: unref(rowBeatNames),
  rowSettings: unref(rowSettings),
  t: unref(t),
  timbreNameOptions: unref(timbreNameOptions),
  toggleActiveRowPlay: unref(toggleActiveRowPlay),
}));
const autoComposeRowBindings = computed(() => ({
  activeEyePreset: unref(activeEyePreset),
  activeEyeThumbnail: unref(activeEyeThumbnail),
  activeRow: unref(activeRow),
  applyEyeCurveToAllRows: unref(applyEyeCurveToAllRows),
  bindEyeDropdownRefRef: (el: unknown) => { eyeDropdownRef.value = el as typeof eyeDropdownRef.value; },
  eyeDropdownOpen: unref(eyeDropdownOpen),
  eyePresets: unref(eyePresets),
  eyeThumbnails: unref(eyeThumbnails),
  openAutoComposePanel: unref(openAutoComposePanel),
  rowBeatTokens: unref(rowBeatTokens),
  runAutoComposeRow: unref(runAutoComposeRow),
  selectEyeCurve: unref(selectEyeCurve),
  t: unref(t),
  toggleNoteBeatEnd: unref(toggleNoteBeatEnd),
}));
const fileInfoBindings = computed(() => ({
  closeFileInfo: unref(closeFileInfo),
  fileAuthor: unref(fileAuthor),
  fileDescription: unref(fileDescription),
  fileInfoOpen: unref(fileInfoOpen),
  fileOrganization: unref(fileOrganization),
  setFileAuthor: (value: unknown) => { fileAuthor.value = value as typeof fileAuthor.value; },
  setFileDescription: (value: unknown) => { fileDescription.value = value as typeof fileDescription.value; },
  setFileOrganization: (value: unknown) => { fileOrganization.value = value as typeof fileOrganization.value; },
  t: unref(t),
}));
const welcomeBindings = computed(() => ({
  dismissWelcome: unref(dismissWelcome),
  t: unref(t),
  welcomeDismissed: unref(welcomeDismissed),
  welcomeError: unref(welcomeError),
  welcomeErrorMessage: unref(welcomeErrorMessage),
  welcomeProgress: unref(welcomeProgress),
}));
const markerEditorBindings = computed(() => ({
  MARKER_ICON_OPTIONS: unref(MARKER_ICON_OPTIONS),
  bindMarkerEditorPanelRefRef: (el: unknown) => { markerEditorPanelRef.value = el as typeof markerEditorPanelRef.value; },
  markerEditor: unref(markerEditor),
  markerEditorContent: unref(markerEditorContent),
  markerEditorMarker: unref(markerEditorMarker),
  markerEditorStyle: unref(markerEditorStyle),
  onMarkerContentFocus: unref(onMarkerContentFocus),
  onMarkerHueInput: unref(onMarkerHueInput),
  onMarkerOpacityInput: unref(onMarkerOpacityInput),
  setMarkerEditorContent: (value: unknown) => { markerEditorContent.value = value as typeof markerEditorContent.value; },
  setMarkerIcon: unref(setMarkerIcon),
  t: unref(t),
}));
</script>

<template>
  <ThemeSwitch />
  <div class="legacy-shell" :style="{ overflowAnchor: followPlayback && isPlaying ? 'none' : undefined }" :class="`locale-${locale}`">
    <img v-if="localBackground" :key="localBackground" :src="localBackground"
      class="local-background" alt="" draggable="false" />
    <div class="background-dim" :style="{ backgroundColor: overlayColor }"></div>

    <Toolbar v-model:follow="followPlayback" v-bind="toolbarBindings" />
    <div v-if="(busy || converting) && statusText.startsWith(t('status.synthesizing'))"
      class="synthesis-progress" aria-hidden="true">
{{ statusText }}
</div>

    <div class="top-spacer"></div><br />

    <div class="song-title-wrap">
      <input
        v-model="songTitle"
        @change="commitTitle"
        class="song-title-input"
        :placeholder="t('editor.songTitlePlaceholder')"
      />
    </div>
    <br />

    <div id="_111" class="rows-list" :class="{ centered: activeRowIndex === -1 }">
      <div
        v-for="(row, idx) in rowsBefore"
        :key="row.index"
        :data-playback-row="row.index"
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
      <div class="visually-hidden" aria-live="polite">{{ statusText }}</div>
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
        <ScoreSheet v-bind="scoreSheetBindings" />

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
              :value="slotValue(Number(tech.suffix))"
              @change="onTimbreSlotChange(Number(tech.suffix), $event)"
            >
              <option value="">{{ t('editor.notUse') }}</option>
              <template v-if="activeRowUsesLocalSinger">
                <option v-for="bank in localSingers" :key="bank.id" :value="String(bank.id)">{{ bank.name }}</option>
              </template>
              <template v-else>
                <option v-for="name in timbreNameOptions" :key="name" :value="name">{{ name }}</option>
              </template>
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

        <RowParamsPanel v-bind="rowParamsBindings" />

        <AutoComposeRow v-bind="autoComposeRowBindings" />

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
        :data-playback-row="row.index"
        class="row-line"
      >
        <span
          class="row-lyric"
          :class="{ 'row-playing': playingRowIndices.has(row.index) }"
          @click="selectRow(afterStart + idx)"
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

    <div v-if="isPlaying" ref="playbackBar" class="playback-bar">
      <div class="playback-lines" :style="{ '--voices': Math.max(1, karaokeRows.length) }">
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

    <FileInfoOverlay v-bind="fileInfoBindings" />

    <WelcomeOverlay v-bind="welcomeBindings" />

    <img v-if="avatar && toolPanel !== 'timbre'" class="tone-avatar" :src="avatar" alt="" :style="avatarStyle" />
    <DictionEditor v-if="diction" :title="diction.title" :stages="diction.stages" @close="closeDiction" />
    <DiffDictionEditor v-if="diffDiction" :singer="diffDiction.singer" :lyric="diffDiction.lyric"
      :timing="diffDiction.timing" @close="closeDiffDiction" />
    <div v-if="toolPanel" class="tool-editor-overlay" :class="{ 'compose-overlay': toolPanel === 'autocompose', 'compose-sub': composeSubpage }">
      <img class="tool-editor-bg" :src="toolPanelBg" alt="" />
      <img v-if="toolPanel === 'timbre' && avatar" class="tone-avatar" :src="avatar" alt="" :style="avatarStyle" />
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

      <ArrangePanel v-if="toolPanel === 'arrange'" v-bind="arrangePanelBindings" />

      <TimbrePanel v-if="toolPanel === 'timbre'" v-bind="timbrePanelBindings" />

      <BeatPanel v-if="toolPanel === 'beat'" v-bind="beatPanelBindings" />

      <ImportAudioPanel v-if="toolPanel === 'importAudio'" v-bind="importAudioPanelBindings" />

      <DictionaryPanel v-if="toolPanel === 'dictionary'" v-bind="dictionaryPanelBindings" />

      <AutoComposePanel v-if="toolPanel === 'autocompose'" v-bind="autoComposePanelBindings" />
    </div>

    <MarkerEditor v-bind="markerEditorBindings" />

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
          <div v-if="panel.missingToneRows" class="import-tone-actions">
            <input type="button" :value="t('panel.keepProject')" @click="closePanel" />
            <input type="button" :value="t('panel.addDefaultTone')" @click="fillImportedTone" />
          </div>
          <input v-else type="button" :value="t('welcome.confirm')" @click="closePanel" />
        </span>
      </div>
    </div>
  </div>
</template>

<style src="./styles/app-shell.css"></style>
<style src="./styles/toolbar.css"></style>
<style src="./styles/score.css"></style>
<style src="./styles/overlays.css"></style>
