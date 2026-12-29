<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { maskSize, SHOW_OFFSET_MS as offset, videoPosition, videoSync } from './core/videoMask';

const props = defineProps<{ playing: boolean; time: number }>();
const emit = defineEmits<{ ready: [] }>();
const video = ref<HTMLVideoElement>();
const frame = ref<SVGImageElement>();
const error = ref('');
const duration = ref(0);
const visible = ref(false);
const width = ref(1);
const height = ref(1);
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
const controller = new AbortController();
let url = '';
let callback = 0;
let lastTime = -1;
let stall: number | undefined;

function resize() {
  width.value = document.documentElement.clientWidth;
  height.value = window.innerHeight;
}
onMounted(() => {
  resize();
  window.addEventListener('resize', resize);
  void fetch('/show/mask.mp4', { signal: controller.signal })
    .then(async response => {
      if (!response.ok) throw new Error('missing video');
      const blob = await response.blob();
      if (!video.value || controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      video.value.src = url;
    })
    .catch(() => { if (!controller.signal.aborted) error.value = '影绘视频加载失败，请检查节目文件后刷新。'; });
});

function clear() {
  const v = video.value;
  if (v) {
    v.pause();
    if (callback) v.cancelVideoFrameCallback(callback);
    v.removeAttribute('src');
    v.load();
  }
  if (url) URL.revokeObjectURL(url);
  url = '';
  callback = 0;
  window.clearTimeout(stall);
}
onBeforeUnmount(() => {
  window.removeEventListener('resize', resize);
  controller.abort();
  clear();
});

function fail() {
  if (!url) return;
  error.value = '影绘视频无法解码，请检查视频后刷新。';
  visible.value = false;
  video.value?.pause();
}

function draw() {
  const v = video.value;
  if (!ctx || !v || !frame.value || v.readyState < 2 || v.seeking || !url || error.value) return;
  if (!props.playing || videoPosition(props.time, offset, duration.value) === null) return;
  ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
  // A luminance mask reveals the night filter where the original video is black.
  frame.value.setAttribute('href', canvas.toDataURL('image/jpeg', 0.94));
  visible.value = true;
}

function nextFrame() {
  const v = video.value;
  if (!v || !url || !v.requestVideoFrameCallback) return;
  callback = v.requestVideoFrameCallback(() => {
    draw();
    nextFrame();
  });
}

function ready() {
  const v = video.value;
  if (!v || !ctx || !Number.isFinite(v.duration) || !v.videoWidth) return fail();
  duration.value = v.duration;
  [canvas.width, canvas.height] = maskSize(v.videoWidth, v.videoHeight);
  if (!callback) nextFrame();
  sync();
}

function sync() {
  const v = video.value;
  if (!v || !duration.value || error.value) return;
  const target = props.playing ? videoPosition(props.time, offset, duration.value) : null;
  if (target === null) {
    v.pause();
    visible.value = false;
    if (v.currentTime !== 0 && (!props.playing || props.time < offset / 1000)) v.currentTime = 0;
    return;
  }
  if (v.seeking) return;
  const { seek, rate } = videoSync(target, v.currentTime);
  if (seek !== null) v.currentTime = seek;
  if (Math.abs(v.playbackRate - rate) > 0.01) v.playbackRate = rate;
  if (v.paused && !v.ended) {
    const source = url;
    void v.play().catch(e => {
      if (source === url && e.name !== 'AbortError') fail();
    });
  }
  if (!visible.value || !v.requestVideoFrameCallback) draw();
  // A streaming singer can exhaust its buffered audio while the UI stays in play mode.
  if (lastTime !== props.time) {
    lastTime = props.time;
    window.clearTimeout(stall);
    stall = window.setTimeout(() => v.pause(), 180);
  }
}

watch(() => props.playing, () => {
  lastTime = -1;
  window.clearTimeout(stall);
  sync();
});
watch(() => props.time, sync);
</script>

<template>
  <video ref="video" class="mv-source" muted playsinline preload="auto" aria-hidden="true"
    @loadedmetadata="ready" @loadeddata="emit('ready'); draw()" @seeked="draw" @error="fail" />
  <svg width="0" height="0" class="theme-filters" aria-hidden="true">
    <defs>
      <mask id="mv-luma" maskUnits="userSpaceOnUse" x="0" y="0" :width="width" :height="height">
        <image ref="frame" :width="width" :height="height" preserveAspectRatio="xMidYMid meet"
          style="filter: invert(1)" />
      </mask>
    </defs>
  </svg>
  <div v-show="visible" aria-hidden="true" class="mv-mask"></div>
  <div v-if="error" role="alert" class="mv-error">{{ error }}</div>
</template>

<style scoped>
.mv-source { position: fixed; top: 0; left: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.mv-mask {
  position: fixed; inset: 0; z-index: 20000002; pointer-events: none;
  backdrop-filter: url(#editor-night);
  mask: url(#mv-luma);
}
.mv-error {
  position: fixed; bottom: 12px; left: 64px; z-index: 20000003;
  background: white; color: darkred; padding: 8px;
}
</style>
