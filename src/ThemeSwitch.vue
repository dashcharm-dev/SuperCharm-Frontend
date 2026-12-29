<script setup lang="ts">
import VideoMask from './VideoMask.vue';

defineProps<{ playing: boolean; time: number }>();
defineEmits<{ ready: [] }>();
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
  <VideoMask :playing="playing" :time="time" @ready="$emit('ready')" />
  <button type="button" class="theme-switch" disabled title="日夜模式由视频控制" aria-label="日夜模式由视频控制">
    <svg viewBox="0 0 32 32" width="27" height="27" fill="currentColor" aria-hidden="true">
      <path d="M16 10C7 5 2 12 5 21c2 6 5 10 9 8q2-1 4 0c4 2 7-2 9-8 3-9-2-16-11-11Z" />
      <path d="M16 11Q16 6 12 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      <path d="M17 8Q17 2 25 2Q24 8 17 8Z" />
      <path d="M9 17q0-3 3-4" fill="none" stroke="white" stroke-width="1.7" stroke-linecap="round" />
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
