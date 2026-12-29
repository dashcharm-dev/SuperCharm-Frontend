<script setup lang="ts">
import { t } from '../../i18n';

defineProps<{
  ready: boolean;
  busy: boolean;
  converting: boolean;
  converted: boolean;
  isPlaying: boolean;
  playAll: () => void;
  stopPlayback: () => void;
  convertAll: () => void;
  cancelSynthesis: () => void;
}>();
const expand = defineModel<boolean>('expand', { required: true });
const follow = defineModel<boolean>('follow', { required: true });
</script>

<template>
  <div class="toolbar-wrap">
    <div id="_52" class="toolbar show-toolbar">
      <span class="show-title">
        <strong>Bad Apple!!</strong>
        <small>SuperCharm · 女生1</small>
      </span>
      <button type="button" class="tool-item play-button" :disabled="!ready || busy || converting"
        @click="isPlaying ? stopPlayback() : playAll()">
        <img :src="isPlaying ? '/_298.png' : '/_480.png'" alt="" /><br />
        {{ t(isPlaying ? 'toolbar.stop' : 'toolbar.play') }}
      </button>
      <span class="expand-box">
        <label>{{ t('toolbar.expand') }}<input v-model="expand" type="checkbox" /></label>
        <label>{{ t('toolbar.follow') }}<input v-model="follow" type="checkbox" /></label>
      </span>
      <button type="button" class="tool-item convert-button" :disabled="!ready || isPlaying || converted"
        @click="busy || converting ? cancelSynthesis() : convertAll()">
        <img :src="busy || converting ? '/_309.png' : '/_310.png'" alt="" /><br />
        {{ converted ? '已合成' : t(busy || converting ? 'toolbar.cancelConvert' : 'toolbar.convertAll') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.show-toolbar { display: inline-flex; align-items: center; gap: 12px; padding: 5px 14px; }
.show-title { display: grid; text-align: left; gap: 3px; padding-right: 10px; border-right: 1px solid #28456344; }
.show-title strong { font: italic bold 20px Georgia, serif; }
.show-title small { color: #25415c; }
.show-toolbar button { border: 0; background: none; padding: 0; font: inherit; line-height: 1.2; margin: 0; }
.show-toolbar button:disabled { opacity: 0.62; cursor: default; }
@media (max-width: 410px) { .show-title { display: none; } }
</style>
