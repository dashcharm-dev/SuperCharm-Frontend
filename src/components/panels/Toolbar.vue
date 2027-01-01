<script setup lang="ts">
/* eslint-disable vue/prop-name-casing */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { computed } from 'vue';

interface Props {
  BACKGROUND_OPTIONS: any;
  MODE_OPTIONS: any;
  autoExpand: any;
  backendDetail: any;
  backendStatus: any;
  background: any;
  bindBackgroundInputRef: any;
  canRedo: any;
  canUndo: any;
  cancelConvert: any;
  cancelSynthesis: any;
  checkBackend: any;
  clearExport: any;
  convertAll: any;
  converting: any;
  downloadAutoInstrument: any;
  downloadMidi: any;
  downloadProject: any;
  downloadSimplifiedProject: any;
  downloadSongFilterImage: any;
  downloadUfdata: any;
  exportWav: any;
  isPlaying: any;
  loadLocalBackground: any;
  localBackground: any;
  locale: any;
  localeOptions: any;
  mobileToolsOpen: any;
  mode: any;
  newProject: any;
  onLocaleChange: any;
  onPickFile: any;
  openFileInfo: any;
  openGithubPanel: any;
  openHelpPanel: any;
  openToolPanel: any;
  playAll: any;
  redoProject: any;
  runAutoCompose: any;
  selectBackground: any;
  setAutoExpand: any;
  setMode: any;
  showDownloadMenu: any;
  stopPlayback: any;
  t: any;
  tempSaveProject: any;
  undoProject: any;
}
const props = defineProps<Props>();
const follow = defineModel<boolean>('follow', { required: true });

const autoExpandModel = computed({
  get: () => props.autoExpand,
  set: value => props.setAutoExpand(value),
});
const modeModel = computed({
  get: () => props.mode,
  set: value => props.setMode(value),
});
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
<!-- eslint-disable vue/prop-name-casing -->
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
          <span class="expand-box" @click.stop>
            <label :title="t('toolbar.expandTitle')">
              {{ t('toolbar.expand') }}
              <input v-model="autoExpandModel" type="checkbox" />
            </label>
            <label :title="t('toolbar.followTitle')">
              {{ t('toolbar.follow') }}
              <input v-model="follow" type="checkbox" />
            </label>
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
          <select v-model="modeModel" class="retro-select mode-select" @change="cancelSynthesis(); clearExport()">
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


        <span class="tool-item background-select">
          <span>{{ t('toolbar.background') }}</span><br />
          <input :ref="bindBackgroundInputRef" class="hidden-file" type="file" accept="image/*"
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
</template>
