<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { locale, localeOptions, setLocale, t } from './i18n';
import type { Locale, MessageKey } from './i18n';
import { requestHealth, requestSynthesis } from './bridge/api';
import { loadPhonemizerData } from './core/assets';
import { interpretProject, parseDscText } from './core/dsc';
import { decodeWavPcm16, encodeWavPcm16, mixPcm16 } from './core/wav';
import type { SynthesisPlan } from './core/types';

interface PanelState {
  title: string;
  body: string;
}

interface NoteRect {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  lyric: string;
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

const panel = ref<PanelState | null>(null);
const welcomeDismissed = ref(false);
const welcomeError = ref(false);
const welcomeProgress = ref(0);
const welcomeErrorMessage = ref('');
const background = ref<string>(BACKGROUND_OPTIONS[0].value);
const songTitle = ref('');
const lyric = ref('');
const language = ref('chinese');
const editingLyric = ref(false);
const showDownloadMenu = ref(false);
const mode = ref('vocal');
const backendStatus = ref<'checking' | 'online' | 'offline'>('checking');
const backendDetail = ref('');
const openFileName = ref('');
const lyricInput = ref<HTMLInputElement | null>(null);
const audioPlayer = ref<HTMLAudioElement | null>(null);

const plan = ref<SynthesisPlan | null>(null);
const busy = ref(false);
const statusText = ref('');
const exportUrl = ref<string | null>(null);
const exportBlob = ref<Blob | null>(null);
const exportName = ref('supercharm.wav');
const synthInfo = ref('');

const overlayColor = computed(() =>
  background.value.startsWith('stretch@') ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.8)',
);

const showScore = computed(() => lyric.value.trim().length > 0 || plan.value !== null);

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

const noteRects = computed<NoteRect[]>(() => {
  if (!plan.value) return [];
  const total = Math.max(0.001, plan.value.totalSeconds);
  const colors = ['#d23b3b', '#2f6fdb', '#2c8c4a', '#a35cc4', '#c47c1a'];
  const rects: NoteRect[] = [];
  plan.value.requests.forEach((request, laneIndex) => {
    const fill = colors[laneIndex % colors.length];
    for (const note of request.notes) {
      const x = (note.start_seconds / total) * 1000;
      const width = Math.max(2, ((note.end_seconds - note.start_seconds) / total) * 1000);
      const midi = Math.max(24, Math.min(96, note.midi));
      const y = 14 + ((96 - midi) / 72) * 360;
      rects.push({
        key: `${laneIndex}-${note.id}`,
        x,
        y,
        width,
        height: 10,
        fill,
        lyric: width > 18 ? note.lyric : '',
      });
    }
  });
  return rects;
});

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

function focusLyric() {
  lyricInput.value?.focus();
}

function insertLyric(text: string) {
  lyric.value += text;
  focusLyric();
}

function onLocaleChange(event: Event) {
  setLocale((event.target as HTMLSelectElement).value as Locale);
}

async function onPickFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    statusText.value = `${t('status.parsing')} ${file.name} ...`;
    const project = parseDscText(await file.text());
    const title = project['歌曲名称'];
    if (typeof title === 'string' && title.trim()) songTitle.value = title;
    const data = await loadPhonemizerData();
    const result = interpretProject(project, data);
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

async function playAll() {
  if (!plan.value) {
    openPanel(t('panel.play'), t('panel.playHint'));
    return;
  }
  if (busy.value) return;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  try {
    const decoded = await Promise.all(
      plan.value.requests.map(async (request) => {
        const blob = await requestSynthesis(request);
        return decodeWavPcm16(await blob.arrayBuffer());
      }),
    );
    if (decoded.length === 0) throw new Error(t('panel.emptyLanes'));
    const mixed = mixPcm16(decoded.map((lane) => lane.samples));
    const wav = encodeWavPcm16(mixed, decoded[0].sampleRate);
    const blob = new Blob([wav.buffer as ArrayBuffer], { type: 'audio/wav' });
    if (exportUrl.value) URL.revokeObjectURL(exportUrl.value);
    exportUrl.value = URL.createObjectURL(blob);
    exportBlob.value = blob;
    synthInfo.value = `${t('status.synthesized')} ${decoded.length} ${t('status.lane')} / ${mixed.length} ${t('status.sample')} / ${(mixed.length / decoded[0].sampleRate).toFixed(2)} ${t('status.second')}`;
    statusText.value = synthInfo.value;
    await nextTick();
    try {
      await audioPlayer.value?.play();
    } catch {
      // autoplay may be blocked; the audio control stays available for a manual click
    }
  } catch (error) {
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    busy.value = false;
  }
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

function exportWav() {
  if (exportBlob.value) {
    downloadWav();
    return;
  }
  openPanel(t('panel.export'), t('panel.exportHint'));
}

async function checkBackend() {
  backendStatus.value = 'checking';
  const result = await requestHealth();
  backendStatus.value = result.ok ? 'online' : 'offline';
  backendDetail.value = result.detail;
}

onMounted(() => {
  void runStartup();
});
</script>

<template>
  <div class="legacy-shell">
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
            <span class="download-row" @click="placeholderAction('toolbar.downloadProject')">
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

        <span class="tool-item play-item" :title="t('toolbar.playTitle')" @click="playAll">
          <img src="/_480.png" alt="" /><br />
          <span>{{ t('toolbar.play') }}</span>
          <span class="expand-box" :title="t('toolbar.expandTitle')" @click.stop>
            <span class="expand-label">{{ t('toolbar.expand') }}</span><br />
            <input type="checkbox" />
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

        <span class="tool-item" :title="t('toolbar.uploadTitle')" @click="placeholderAction('toolbar.new')">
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
          @click="placeholderAction('toolbar.autoCompose')"
        >
          <img src="/_335.png" alt="" /><br />
          <span>{{ t('toolbar.autoCompose') }}</span>
        </span>

        <span
          class="tool-item"
          :title="t('toolbar.convertAllTitle')"
          @click="placeholderAction('toolbar.convertAll')"
        >
          <img src="/_310.png" alt="" /><br />
          <span>{{ t('toolbar.convertAll') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('toolbar.cancelConvertTitle')"
          @click="placeholderAction('toolbar.cancelConvert')"
        >
          <img src="/_309.png" alt="" /><br />
          <span>{{ t('toolbar.cancelConvert') }}</span>
        </span>
        <span class="tool-item auto-convert" :title="t('toolbar.autoConvertTitle')">
          <span class="small-note">{{ t('toolbar.autoConvert') }}</span><br />
          <input type="checkbox" checked />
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
          @click="placeholderAction('toolbar.fileInfo')"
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

    <div class="section-spacer"></div>
    <br />

    <div class="lyrics-block">
      <div class="section-label lyric-label" @click="focusLyric">{{ t('editor.lyricLabel') }}</div>
      <input
        ref="lyricInput"
        v-model="lyric"
        class="lyric-input"
        :placeholder="t('editor.lyricPlaceholder')"
        @focus="editingLyric = true"
        @keydown.enter="editingLyric = false"
        @keydown.esc="editingLyric = false"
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
      <div v-if="statusText" class="status-line">{{ statusText }}</div>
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

        <svg class="ruler-svg" viewBox="0 0 1000 40" xmlns="http://www.w3.org/2000/svg"></svg>
        <span class="legend">
          <span>&nbsp;&nbsp;&nbsp;{{ t('editor.rulerWhole') }}&nbsp;</span><br />
          <span>&nbsp;&nbsp;&nbsp;{{ t('editor.rulerQuarter') }}&nbsp;</span>
        </span>

        <div class="score-area">
          <svg class="score-svg" viewBox="0 0 1000 393" xmlns="http://www.w3.org/2000/svg">
            <g v-for="rect in noteRects" :key="rect.key">
              <rect
                :x="rect.x"
                :y="rect.y"
                :width="rect.width"
                :height="rect.height"
                :fill="rect.fill"
                fill-opacity="0.7"
                stroke="#00000055"
              />
              <text v-if="rect.lyric" :x="rect.x + 2" :y="rect.y - 2" font-size="10" fill="#000">
                {{ rect.lyric }}
              </text>
            </g>
          </svg>
        </div>

        <div class="technique-row">
          <svg class="technique-svg" viewBox="0 0 1000 100" xmlns="http://www.w3.org/2000/svg"></svg>
          <span class="tech-height-label">{{ t('editor.techniqueHeight') }}</span>
        </div>

        <div class="technique-toolbar">
          <span class="tech-radio">
            <img src="/_592.png" alt="" />
            <input type="radio" name="technique_view" checked />
            <span>{{ t('editor.showTechniques') }}</span>
          </span>
          <span class="tech-radio">
            <img src="/_593.png" alt="" />
            <input type="radio" name="technique_view" />
            <span>{{ t('editor.showWaveform') }}</span>
          </span>
          <span v-for="tech in TECHNIQUE_ITEMS" :key="tech.key" class="technique-item">
            <img :src="tech.icon" alt="" /><br />
            <span>{{ t(tech.labelKey) }}</span>
          </span>
        </div>
      </template>
    </div>

    <div v-if="exportUrl" class="audio-bar">
      <audio ref="audioPlayer" :src="exportUrl" controls></audio>
      <button class="retro-button" @click="downloadWav">{{ t('action.downloadWav') }}</button>
      <span class="audio-info">{{ synthInfo }}</span>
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

.section-spacer {
  height: 0;
}

.section-label {
  font-weight: bold;
  font-size: large;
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

.status-line {
  font-size: 13px;
  color: #2b4a7a;
  min-height: 19px;
  padding-top: 4px;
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

.ruler-svg {
  width: min(1000px, 100%);
  height: 40px;
  background-color: rgb(0 0 0 / 0.1);
  vertical-align: bottom;
  display: block;
}

.legend {
  background-color: rgb(0 0 0 / 0.1);
  display: inline-block;
  position: relative;
  left: -5px;
  margin-top: -4px;
}

.score-area {
  position: relative;
  width: min(1000px, 100%);
}

.score-svg {
  width: 100%;
  height: 393px;
  background-color: rgb(0 0 255 / 0.03);
  vertical-align: top;
  display: block;
}

.technique-row {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 4px;
  background-color: rgb(100 0 100 / 0.05);
  width: min(1000px, 100%);
}

.technique-svg {
  width: 100%;
  flex: 1;
  height: 100px;
  background-color: rgb(100 0 100 / 0.05);
  display: block;
}

.tech-height-label {
  writing-mode: vertical-rl;
  font-size: small;
  padding: 4px 2px;
  white-space: nowrap;
}

.technique-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  background-color: rgb(100 0 100 / 0.07);
  padding: 6px 8px;
  width: min(1000px, 100%);
  box-sizing: border-box;
}

.tech-radio,
.technique-item {
  display: inline-block;
  text-align: center;
  font-size: 13px;
}

.tech-radio img,
.technique-item img {
  width: 27px;
  height: 27px;
  vertical-align: middle;
}

.technique-item img {
  width: 32px;
  height: 32px;
}

.audio-bar {
  position: fixed;
  left: 50%;
  bottom: 10px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  background-color: rgb(236 233 216 / 0.95);
  border: 2px outset #d8d8d8;
  padding: 6px 10px;
  z-index: 10001;
  max-width: calc(100vw - 24px);
  box-sizing: border-box;
}

.audio-bar audio {
  height: 32px;
}

.audio-info {
  font-size: 12px;
  white-space: nowrap;
}

.retro-button {
  font-size: 14px;
  padding: 2px 12px;
  border: 2px outset #d8d8d8;
  background: #d4d0c8;
  cursor: pointer;
}

.retro-button:active {
  border-style: inset;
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

@media (max-width: 1200px) {
  .toolbar {
    white-space: normal;
    max-width: calc(100vw - 8px);
  }
}
</style>
