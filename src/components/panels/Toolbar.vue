<script setup lang="ts">
import { locale, localeOptions, setLocale, t, type Locale, type MessageKey } from '../../i18n';

defineProps<{
  background: string;
  backgrounds: { value: string; labelKey: MessageKey }[];
  selectBackground: (event: Event) => void;
  ready: boolean;
  stopping: boolean;
  expand: boolean;
  follow: boolean;
  playAll: () => void;
  stop: () => void;
}>();
</script>

<template>
  <div class="toolbar-wrap">
    <div id="_52" class="toolbar compact">
      <span class="tool-item" inert>
        <img src="/_291.png" alt="" /><br />
        <span>{{ t('toolbar.upload') }}</span>
      </span>
      <span class="tool-item download-wrap" inert>
        <img src="/_292.png" alt="" /><br />
        <span>{{ t('toolbar.download') }}</span>
      </span>
      <span class="tool-item play-item">
        <button class="play-button" type="button" :disabled="!ready"
          :title="t(stopping ? 'toolbar.stopTitle' : 'toolbar.playTitle')"
          @click="stopping ? stop() : playAll()">
          <img :src="stopping ? '/_298.png' : '/_480.png'" alt="" /><br />
          <span>{{ t(stopping ? 'toolbar.stop' : 'toolbar.play') }}</span>
        </button>
        <span class="expand-box" inert>
          <label>{{ t('toolbar.expand') }}<input type="checkbox" :checked="expand" /></label>
          <label>{{ t('toolbar.follow') }}<input type="checkbox" :checked="follow" /></label>
        </span>
      </span>

      <span class="tool-item" inert :title="t('toolbar.exportTitle')">
        <img src="/_501.png" alt="" /><br />
        <span>{{ t('toolbar.export') }}</span>
      </span>

      <span class="tool-item" inert>
        <img src="/_479.gif" alt="" /><br />
        <span>{{ t('toolbar.online') }}</span>
      </span>
      <span class="tool-item" inert :title="t('toolbar.new')">
        <img src="/_33.png" alt="" /><br />
        <span>{{ t('toolbar.new') }}</span>
      </span>
      <span
        class="tool-item" inert
        :title="t('toolbar.tempSaveTitle')"
      >
        <img src="/_34.png" alt="" /><br />
        <span>{{ t('toolbar.tempSave') }}</span>
      </span>
      <span
        class="tool-item disabled" inert
        :title="t('toolbar.undoTitle')"
      >
        <img src="/_577.png" alt="" /><br />
        <span>{{ t('toolbar.undo') }}</span>
      </span>
      <span
        class="tool-item disabled" inert
        :title="t('toolbar.redoTitle')"
      >
        <img src="/_737.png" alt="" /><br />
        <span>{{ t('toolbar.redo') }}</span>
      </span>

      <span class="tool-item mode-item" inert>
        <span>{{ t('toolbar.mode') }}</span><br />
        <select class="retro-select mode-select"><option>{{ t('mode.vocal') }}</option></select>
      </span>

      <span
        class="tool-item" inert
        :title="t('toolbar.autoComposeTitle')"
      >
        <img src="/_335.png" alt="" /><br />
        <span>{{ t('toolbar.autoCompose') }}</span>
      </span>

      <span class="convert-group" inert>
        <span
          class="convert-button"
          :title="t('toolbar.convertAllTitle')"
        >
          <img src="/_310.png" alt="" /><br />
          <span>{{ t('toolbar.convertAll') }}</span>
        </span>
        <span class="auto-convert" :title="t('toolbar.autoConvertTitle')">
          <span class="small-note">{{ t('toolbar.autoConvert') }}</span><br />
          <input type="checkbox" checked />
        </span>
      </span>

      <span
        class="tool-item" inert
        :title="t('toolbar.arrangeTitle')"
      >
        <img src="/_332.png" alt="" /><br />
        <span>{{ t('toolbar.arrange') }}</span>
      </span>
      <span
        class="tool-item" inert
        :title="t('toolbar.timbreTitle')"
      >
        <img src="/_781.png" alt="" /><br />
        <span>{{ t('toolbar.timbre') }}</span>
      </span>
      <span
        class="tool-item" inert
        :title="t('toolbar.beatTitle')"
      >
        <img src="/_525.png" alt="" /><br />
        <span>{{ t('toolbar.beat') }}</span>
      </span>
      <span
        class="tool-item" inert
        :title="t('toolbar.importAudioTitle')"
      >
        <img src="/_490.png" alt="" /><br />
        <span>{{ t('toolbar.importAudio') }}</span>
      </span>
      <span
        class="tool-item" inert
        :title="t('toolbar.dictionaryTitle')"
      >
        <img src="/_370.png" alt="" /><br />
        <span>{{ t('toolbar.dictionary') }}</span>
      </span>
      <span
        class="tool-item" inert
        :title="t('toolbar.fileInfoTitle')"
      >
        <img src="/_585.png" alt="" /><br />
        <span>{{ t('toolbar.fileInfo') }}</span>
      </span>


      <span class="tool-item background-select">
        <span>{{ t('toolbar.background') }}</span><br />
        <select :value="background" class="retro-select bg-select"
          :aria-label="t('toolbar.background')" @change="selectBackground">
          <option v-if="background === 'local'" value="local">{{ t('background.local') }}</option>
          <option value="choose">{{ t('background.choose') }}</option>
          <option v-for="opt in backgrounds" :key="opt.value" :value="opt.value">
            {{ t(opt.labelKey) }}
          </option>
        </select>
      </span>

      <span class="tool-item language-select">
        <span>{{ t('toolbar.language') }}</span><br />
        <select :value="locale" class="retro-select lang-select" :aria-label="t('toolbar.language')"
          @change="setLocale(($event.target as HTMLSelectElement).value as Locale)">
          <option v-for="opt in localeOptions" :key="opt.code" :value="opt.code">
            {{ opt.label }}
          </option>
        </select>
      </span>

      <span class="tool-item" inert :title="t('toolbar.helpTitle')">
        <img src="/_506.png" alt="" /><br />
        <span>{{ t('toolbar.help') }}</span>
      </span>
      <span class="tool-item" inert :title="t('toolbar.github')">
        <img src="/github.svg" alt="" /><br />
        <span>{{ t('toolbar.github') }}</span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.play-button {
  border: 0;
  padding: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.play-button:disabled { opacity: .55; cursor: wait; }
.toolbar { cursor: default; }
</style>
