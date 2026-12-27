<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  audioPanel: any;
  clearGlobalAudio: any;
  enlargeSlider: any;
  exportGlobalAudio: any;
  globalPreview: any;
  onImportAudioFile: any;
  onSliderTap: any;
  readFieldInput: any;
  setField: any;
  t: any;
}
defineProps<Props>();
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
      <div class="tool-editor-content" @pointerup="onSliderTap" @dblclick="enlargeSlider">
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
            data-default="0"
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
            data-default="0"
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
            data-default="0"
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
</template>
