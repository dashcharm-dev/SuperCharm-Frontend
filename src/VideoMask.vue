<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { maskSize, videoPosition, videoSync } from './core/videoMask';

const props = defineProps<{ playing: boolean; time: number }>();
const emit = defineEmits<{ project: [file: File] }>();
const video = ref<HTMLVideoElement>();
const frame = ref<SVGImageElement>();
const opened = ref(false);
const name = ref('');
const error = ref('');
const selectionError = ref('');
const offset = ref(80);
const fit = ref('meet');
const duration = ref(0);
const preview = ref(false);
const previewTime = ref(0);
const visible = ref(false);
const width = ref(1);
const height = ref(1);
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { alpha: false });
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
  duration.value = previewTime.value = 0;
  name.value = error.value = '';
  visible.value = preview.value = false;
  frame.value?.removeAttribute('href');
  window.clearTimeout(stall);
}
onBeforeUnmount(() => {
  window.removeEventListener('resize', resize);
  clear();
});

function choose(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  selectionError.value = '';
  const videos = files.filter(f => /\.(mp4|webm)$/i.test(f.name));
  const projects = files.filter(f => /\.dsc$/i.test(f.name));
  if (videos.length > 1 || projects.length > 1 || files.length !== videos.length + projects.length) {
    selectionError.value = '请选择一个视频和一份合并后的 DSC，或单独选择其中一个。';
    return;
  }
  if (projects.length) emit('project', projects[0]);
  const file = videos[0];
  if (!file || !video.value) return;
  clear();
  name.value = file.name;
  url = URL.createObjectURL(file);
  video.value.src = url;
}

function fail() {
  if (!url) return;
  error.value = '视频无法解码或播放，请重新选择本地 MP4 或 WebM。';
  visible.value = false;
  video.value?.pause();
}

function draw() {
  const v = video.value;
  if (!ctx || !v || !frame.value || v.readyState < 2 || v.seeking || !url || error.value) return;
  if (!preview.value && (!props.playing || videoPosition(props.time, Number(offset.value), duration.value) === null)) return;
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
  ctx.filter = 'invert(1)';
  if (!callback) nextFrame();
  sync();
}

function sync() {
  const v = video.value;
  if (!v || !duration.value || error.value) return;
  const target = props.playing ? videoPosition(props.time, Number(offset.value), duration.value) : null;
  if (target === null) {
    v.pause();
    if (preview.value) {
      v.currentTime = previewTime.value;
    } else {
      visible.value = false;
      if (v.currentTime !== 0 && (!props.playing || props.time < Number(offset.value) / 1000)) v.currentTime = 0;
    }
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

watch(() => props.playing, playing => {
  preview.value = false;
  opened.value = !playing && !!error.value;
  lastTime = -1;
  window.clearTimeout(stall);
  sync();
});
watch([() => props.time, offset, preview, previewTime], sync);
</script>

<template>
  <video ref="video" class="mv-source" muted playsinline preload="auto" aria-hidden="true"
    @loadedmetadata="ready" @loadeddata="draw" @seeked="draw" @error="fail" />
  <svg width="0" height="0" class="theme-filters" aria-hidden="true">
    <defs>
      <mask id="mv-luma" maskUnits="userSpaceOnUse" x="0" y="0" :width="width" :height="height">
        <image ref="frame" :width="width" :height="height" :preserveAspectRatio="'xMidYMid ' + fit" />
      </mask>
    </defs>
  </svg>
  <div v-show="visible" aria-hidden="true" class="mv-mask"></div>
  <aside v-if="!playing" class="mv-controls">
    <button type="button" :aria-expanded="opened" @click="opened = !opened; preview = false">
      {{ duration ? '◐ MV 已就绪' : '◐ 载入 MV' }}
    </button>
    <div v-if="opened" class="mv-panel">
      <strong>Bad Apple!! · 日夜影绘</strong>
      <label class="mv-file">
        {{ name || '选择视频和 DSC 工程' }}
        <input type="file" multiple accept=".mp4,.webm,.dsc" @change="choose" />
      </label>
      <span v-if="selectionError || error" role="alert">{{ selectionError || error }}</span>
      <template v-if="duration && !error">
        <label>画面延后（毫秒）<input v-model.number="offset" type="number" step="10" /></label>
        <label>画面适配
          <select v-model="fit">
            <option value="meet">完整显示</option>
            <option value="slice">裁切铺满</option>
          </select>
        </label>
        <label><span>预览 {{ previewTime.toFixed(2) }} 秒</span><input v-model="preview" type="checkbox" /></label>
        <input v-model.number="previewTime" type="range" min="0" :max="duration - 0.01" step="0.01"
          aria-label="预览视频帧" @input="preview = true" />
        <button type="button" @click="clear">移除视频</button>
      </template>
      <small>可同时选择视频和合并后的 DSC。整曲播放时自动同步，视频静音，仅在本机读取。</small>
    </div>
  </aside>
</template>

<style scoped>
.mv-source { position: fixed; top: 0; left: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.mv-mask {
  position: fixed; inset: 0; z-index: 20000002; pointer-events: none;
  backdrop-filter: url(#editor-night);
  mask: url(#mv-luma);
}
.mv-controls {
  position: fixed; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); left: 60px;
  z-index: 20000003; font: 14px/1.5 system-ui, sans-serif; color: #203553;
}
.mv-controls button, .mv-file {
  border: 1px solid #a9bed4; background: #f6faff; border-radius: 16px; color: inherit;
  padding: 5px 12px; cursor: pointer; font: inherit;
}
.mv-panel {
  display: grid; gap: 10px; position: absolute; bottom: 42px; left: -48px;
  width: min(290px, calc(100vw - 60px)); padding: 16px; background: white;
  border: 1px solid #a9bed4; border-radius: 14px; box-shadow: 0 5px 20px #12294226;
}
.mv-panel label { display: flex; align-items: center; justify-content: space-between; }
.mv-panel input[type=number] { width: 86px; }
.mv-file { position: relative; overflow-wrap: anywhere; }
.mv-file input { position: absolute; inset: 0; opacity: 0; width: 100%; cursor: pointer; }
.mv-panel [role=alert] { color: darkred; }
</style>
