<script setup lang="ts">
/* eslint-disable vue/prop-name-casing */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { computed } from 'vue';

interface Props {
  MARKER_ICON_OPTIONS: any;
  bindMarkerEditorPanelRefRef: any;
  markerEditor: any;
  markerEditorContent: any;
  markerEditorMarker: any;
  markerEditorStyle: any;
  onMarkerContentFocus: any;
  onMarkerHueInput: any;
  onMarkerOpacityInput: any;
  setMarkerEditorContent: any;
  setMarkerIcon: any;
  t: any;
}
const props = defineProps<Props>();

const markerEditorContentModel = computed({
  get: () => props.markerEditorContent,
  set: value => props.setMarkerEditorContent(value),
});
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
<!-- eslint-disable vue/prop-name-casing -->
    <div
      v-if="markerEditor"
      :ref="bindMarkerEditorPanelRefRef"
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
        v-model="markerEditorContentModel"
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
          data-default="1"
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
          data-default="0"
          :value="markerEditorMarker?.hue ?? 0"
          @input="onMarkerHueInput"
        />
      </div>
    </div>
</template>
