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
let welcomeTimer: number | undefined;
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

const backgroundStyle = computed(() => {
  const [modeName, file] = background.value.split('@');
  if (modeName === 'stretch') {
    return {
      backgroundImage: `url(/_12/${file})`,
      backgroundSize: '100% 100%',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed',
    };
  }
  return {
    backgroundImage: `url(/_12/${file})`,
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed',
  };
});

const overlayColor = computed(() =>
  background.value.startsWith('stretch@') ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.8)',
);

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

watch(backendStatus, (status) => {
  if (status === 'online' && !welcomeDismissed.value) {
    window.clearTimeout(welcomeTimer);
    welcomeTimer = window.setTimeout(() => {
      if (backendStatus.value === 'online') welcomeDismissed.value = true;
    }, 350);
  }
});

onMounted(() => {
  void checkBackend();
});
</script>

<template>
  <div class="legacy-shell" :style="backgroundStyle">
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

        <span class="tool-item" :title="t('toolbar.playTitle')" @click="playAll">
          <img src="/_480.png" alt="" /><br />
          <span>{{ t('toolbar.play') }}</span>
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

    <div class="top-spacer"></div>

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
      <div class="section-label" @click="focusLyric">{{ t('editor.lyricLabel') }}</div>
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
      <br v-else /><br />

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
        <div v-if="!plan" class="score-hint">
          <div>{{ t('editor.brand') }} · {{ t('editor.editor') }}</div>
          <div class="hint-small">{{ t('editor.importHint') }}</div>
        </div>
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
    </div>

    <div v-if="exportUrl" class="audio-bar">
      <audio ref="audioPlayer" :src="exportUrl" controls></audio>
      <button class="retro-button" @click="downloadWav">{{ t('action.downloadWav') }}</button>
      <span class="audio-info">{{ synthInfo }}</span>
    </div>

    <div v-if="!welcomeDismissed" class="welcome-backdrop">
      <div class="welcome-card">
        <div class="welcome-title">{{ t('welcome.title') }}</div>
        <div v-if="backendStatus === 'offline'" class="welcome-offline">
          {{ t('welcome.offline') }}
        </div>
        <div v-else class="welcome-loading">{{ t('welcome.loading') }}</div>
        <button
          v-if="backendStatus === 'offline'"
          class="retro-button welcome-button"
          @click="welcomeDismissed = true"
        >
          {{ t('welcome.confirm') }}
        </button>
      </div>
      <div class="welcome-footer">{{ t('welcome.footer') }}</div>
    </div>

    <div v-if="panel" class="modal-mask" @click.self="closePanel">
      <div class="modal-window">
        <div class="modal-title">
          <span>{{ panel.title }}</span>
          <button class="modal-close" @click="closePanel">×</button>
        </div>
        <div class="modal-body">{{ panel.body }}</div>
      </div>
    </div>

    <div class="status-corner">
      SuperCharm-Frontend · {{ t('footer.tag') }}
      <template v-if="openFileName"> · {{ openFileName }}</template>
    </div>
  </div>
</template>

<style scoped>
.legacy-shell {
  position: relative;
  min-height: 100vh;
  width: 100%;
  box-sizing: border-box;
  padding: 0 8px 170px;
  background-color: #fff;
}

.background-dim {
  position: fixed;
  inset: 0;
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
  box-sizing: border-box;
  padding: 2px 4px 0 4px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: flex-start;
  gap: 4px 9px;
  max-width: calc(100vw - 10px);
  box-sizing: border-box;
  border-width: 2px;
  border-style: outset;
  border-radius: 10px;
  backdrop-filter: blur(10px);
  padding: 4px 8px;
  pointer-events: auto;
  background-color: rgba(255, 255, 255, 0.3);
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
  white-space: nowrap;
}

.tool-item img {
  width: 32px;
  height: 32px;
  vertical-align: middle;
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

.mode-item {
  vertical-align: top;
}

.mode-select {
  width: 122px;
  margin-top: 2px;
}

.retro-select {
  font-size: 12px;
  font-family: inherit;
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
  height: 66px;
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
  font-family: inherit;
}

.section-spacer {
  height: 1px;
}

.lyrics-block {
  padding: 0;
}

.section-label {
  font-weight: bold;
  font-size: large;
  cursor: pointer;
  display: inline-block;
}

.lyric-input {
  width: 100%;
  height: 23px;
  font-size: large;
  border: 0;
  background-color: rgb(0 0 0 / 0);
  font-family: inherit;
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

.score-hint {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: rgb(0 0 0 / 0.35);
  font-size: 22px;
  pointer-events: none;
  gap: 6px;
}

.hint-small {
  font-size: 14px;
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
  font-family: inherit;
  font-size: 14px;
  padding: 2px 12px;
  border: 2px outset #d8d8d8;
  background: #d4d0c8;
  cursor: pointer;
}

.retro-button:active {
  border-style: inset;
}

.welcome-backdrop {
  position: fixed;
  inset: 0;
  z-index: 15000000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: url('/_12/_13_3.jpg') center / 100% 100% no-repeat;
  opacity: 1;
}

.welcome-backdrop::before {
  content: '';
  position: absolute;
  inset: 0;
  background-color: rgba(255, 255, 255, 0.5);
}

.welcome-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  border-style: outset;
  border-width: 2px;
  border-color: #d8d8d8;
  background-color: rgb(200 200 200 / 0.35);
  padding: 40px;
  min-width: 360px;
  box-sizing: border-box;
}

.welcome-title {
  font-size: xx-large;
}

.welcome-loading {
  font-size: xx-large;
}

.welcome-offline {
  font-size: large;
}

.welcome-button {
  font-size: 16px;
  padding: 3px 18px;
}

.welcome-footer {
  position: absolute;
  right: 20px;
  bottom: 10px;
  font-size: 14px;
}

.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 20000000;
  background-color: rgb(0 0 0 / 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-window {
  min-width: 360px;
  max-width: 80vw;
  background-color: rgb(230 230 230 / 0.96);
  border: 2px outset #d8d8d8;
  box-shadow: 2px 2px 8px rgb(0 0 0 / 0.35);
}

.modal-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  background: linear-gradient(90deg, #0a246a, #a6caf0);
  color: #fff;
  font-weight: bold;
  font-size: 14px;
}

.modal-close {
  cursor: pointer;
  border: 1px outset #d8d8d8;
  background: #d4d0c8;
  color: #000;
  width: 22px;
  height: 20px;
  line-height: 16px;
  padding: 0;
}

.modal-body {
  padding: 16px;
  white-space: pre-wrap;
  font-size: 14px;
}

.status-corner {
  position: fixed;
  left: 6px;
  bottom: 4px;
  font-size: 12px;
  color: rgb(0 0 0 / 0.55);
  z-index: 10000;
  pointer-events: none;
}

@media (max-width: 900px) {
  .toolbar {
    max-width: calc(100vw - 10px);
  }

  .top-spacer {
    height: 130px;
  }
}
</style>
