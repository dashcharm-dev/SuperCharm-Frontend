<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { t } from './i18n';

const key = 'supercharm.theme';
const dark = ref(false);
try {
  dark.value = localStorage.getItem(key) === 'dark';
} catch { /* Private browsing can disable storage. */ }
const label = computed(() => t(dark.value ? 'theme.light' : 'theme.dark'));
const root = document.documentElement;
root.classList.toggle('night-view', dark.value);
onBeforeUnmount(() => root.classList.remove('night-view'));

function toggle(event: MouseEvent) {
  if (!document.startViewTransition || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    applyTheme();
    return;
  }
  const button = (event.currentTarget as HTMLElement).getBoundingClientRect();
  root.style.setProperty('--theme-x', (button.left + button.width / 2) + 'px');
  root.style.setProperty('--theme-y', (button.top + button.height / 2) + 'px');
  root.classList.add('theme-changing');
  const transition = document.startViewTransition(applyTheme);
  void transition.finished.finally(() => root.classList.remove('theme-changing'));
}

function applyTheme() {
  dark.value = !dark.value;
  root.classList.toggle('night-view', dark.value);
  try {
    localStorage.setItem(key, dark.value ? 'dark' : 'light');
  } catch { /* Switching still works for this page. */ }
}
</script>

<template>
  <!-- Reflect luminance about middle gray, retaining hue. Compress the
       range to avoid pure black and white. Undo the reflection for media. -->
  <svg class="theme-filters" width="0" height="0" aria-hidden="true">
    <defs>
      <filter id="editor-night" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feColorMatrix values="
          .28333 -.56667 -.56667 0 .925
          -.56667 .28333 -.56667 0 .925
          -.56667 -.56667 .28333 0 .925
          0 0 0 1 0" />
      </filter>
      <filter id="editor-media" color-interpolation-filters="sRGB">
        <feColorMatrix values="
          .33333 -.66667 -.66667 0 1
          -.66667 .33333 -.66667 0 1
          -.66667 -.66667 .33333 0 1
          0 0 0 1 0" />
      </filter>
    </defs>
  </svg>
  <button type="button" class="theme-switch" :aria-label="label" :title="label" @click="toggle">
    <svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.8"
      stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
      <g v-if="dark">
        <circle cx="12" cy="12" r="4.3" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </g>
      <path v-else d="M20.8 14.1A9 9 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9Z" />
    </svg>
  </button>
</template>

<style>
.theme-filters { position: fixed; pointer-events: none; }
html.night-view { filter: url(#editor-night); }
/* Background panels must darken with their text. Keep media and the piano
   keyboard in their original color order. */
html.night-view img:not(.tool-editor-bg, .file-info-bg, .welcome-bg, .tone-avatar),
html.night-view .keyboard {
  filter: url(#editor-media);
}
html.night-view { --avatar-tone: url(#editor-media); }
html.night-view .keyboard .piano-key {
  background-color: #a9b7c8;
  border-color: #b7c5d6;
}
html.night-view .keyboard .black-key { background-color: #101825; border-color: #455365; }

/* Colors below are inputs to the page matrix. Use an opaque amber note
   with dark lettering so grid lines and custom photos cannot show through. */
html.night-view .staff-note rect:not(.pitch-hit) { fill: #a66509; stroke: #783800; }
html.night-view .staff-note text { fill: #fff; font-weight: 600; }
html.night-view .staff-note:active rect:not(.pitch-hit) { fill-opacity: .95; }
html.night-view .score-svg > .duration-line { stroke: #219658; }
html.night-view .score-svg > .playhead { stroke: #ce2441; }
html.night-view .score-svg > .pitch-curve { stroke: #003280; }
html.night-view .ruler-svg text { fill: #132a4d; }
html.night-view .song-title-input::placeholder { color: #414957; opacity: 1; }
html.night-view .diction .handle { fill: #393566; stroke: #211359; }
html.night-view .diction .handle:hover { fill: #087b93; }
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
  cursor: pointer;
  touch-action: manipulation;
}
.theme-switch:focus-visible { outline: 3px solid #287bb4; outline-offset: 2px; }
@media (pointer: coarse) {
  .theme-switch { width: 44px; height: 44px; }
}
@media (prefers-reduced-motion: no-preference) {
  html.theme-changing::view-transition-old(root),
  html.theme-changing::view-transition-new(root) {
    animation: none;
    mix-blend-mode: normal;
  }
  html.theme-changing::view-transition-new(root) {
    animation: theme-reveal 330ms cubic-bezier(.3,.65,.3,1) both;
  }
  @keyframes theme-reveal {
    from { clip-path: circle(0 at var(--theme-x) var(--theme-y)); }
    to { clip-path: circle(142vmax at var(--theme-x) var(--theme-y)); }
  }
  .theme-switch svg { transition: rotate 240ms ease-out; }
  .night-view .theme-switch svg { rotate: 45deg; }
}
@media (forced-colors: active) {
  html.night-view, html.night-view img { filter: none !important; }
}
</style>
