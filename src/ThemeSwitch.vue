<script setup lang="ts">
import VideoMask from './VideoMask.vue';

defineProps<{ playing: boolean; time: number }>();
defineEmits<{ project: [file: File] }>();
</script>

<template>
  <!-- Keep the original editor night matrix as a viewport backdrop filter. -->
  <svg class="theme-filters" width="0" height="0" aria-hidden="true">
    <defs>
      <filter id="editor-night" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feColorMatrix values="
          .28333 -.56667 -.56667 0 .925
          -.56667 .28333 -.56667 0 .925
          -.56667 -.56667 .28333 0 .925
          0 0 0 1 0" />
      </filter>
    </defs>
  </svg>
  <VideoMask :playing="playing" :time="time" @project="$emit('project', $event)" />
  <button type="button" class="theme-switch" disabled title="日夜模式由视频控制" aria-label="日夜模式由视频控制">
    <svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.8"
      stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
      <path d="M20.8 14.1A9 9 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9Z" />
    </svg>
  </button>
</template>

<style>
.theme-filters { position: fixed; pointer-events: none; }
.theme-switch {
  position: fixed;
  z-index: 20000001;
  bottom: calc(10px + env(safe-area-inset-bottom, 0px));
  left: calc(10px + env(safe-area-inset-left, 0px));
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid #6b819b70;
  border-radius: 50%;
  color: #253e60;
  background: #f6faffed;
  box-shadow: 0 2px 8px #10254026;
  cursor: default;
  touch-action: manipulation;
}
.theme-switch:focus-visible { outline: 3px solid #287bb4; outline-offset: 2px; }
@media (pointer: coarse) {
  .theme-switch { width: 44px; height: 44px; }
}
</style>
