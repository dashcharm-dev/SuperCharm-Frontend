<script setup lang="ts">
import { computed, ref } from 'vue';
import { t } from './i18n';
import { composePotential, getEyePresets, getPotentialPresets, valueEye } from './core/autocompose';

type Fields = Record<string, unknown>;
const props = defineProps<{
  eye?: { 眼睛数组: Fields[]; 辅助数组: Fields[] };
  potentials?: Fields[];
  locked?: boolean;
}>();
const graph = ref<SVGSVGElement>();
const trash = ref<HTMLElement>();
const segments = computed(() => props.eye?.眼睛数组 ?? []);
const extras = computed(() => props.eye?.辅助数组 ?? props.potentials ?? []);
const config = computed(() => getEyePresets({ 谱曲: { 眼睛: [props.eye] } })[0]);
const curves = computed(() => getPotentialPresets({ 谱曲: { 整体势: extras.value } }));
const height = computed(() => props.eye ? 555 : 455);
const min = computed(() => props.eye ? -0.5 : -1);
const levels = computed(() => props.eye ? [1, .5, 0, -.5] : [1, 0, -1]);
const py = (value: number) => 22 + (1 - value) / (1 - min.value) * (height.value - 45);
const x = (v: number) => (100 * v) + '%';
const clip = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const samples = computed(() => Array.from({ length: 1201 }, (_, i) => {
  const v = props.eye ? valueEye(config.value, i / 1200) : composePotential(curves.value, i / 1200);
  return i + ',' + py(v);
}).join(' '));

function makeExtra(at: number) {
  if (props.locked) return;
  const p = clip(at, .01, .99);
  extras.value.push(props.eye
    ? { 开始: p - .05, 峰的: p, 结束: p + .05, 峰值: .3, 左尖锐: 1, 右尖锐: 1, 增加: true }
    : { m开始x: p - .1, m峰的x: p, m结束x: p + .1, m峰值: .3, m左尖锐: 1, m右尖锐: 1, m增加: true });
}

function setCount(count: number) {
  if (props.locked) return;
  const old = segments.value;
  const next = Array.from({ length: count }, (_, i) => {
    const s = old[i];
    const ratio = s ? (Number(s.峰的时间) - Number(s.开始)) / (Number(s.结束) - Number(s.开始)) : .5;
    return { 左尖锐: 1, 右尖锐: 1, 峰值: .5, ...s, 开始: i / count, 结束: (i + 1) / count,
      峰的时间: (i + (ratio || .5)) / count, 开始基值: old[i - 1]?.结束基值 ?? s?.开始基值 ?? 0,
      结束基值: s?.结束基值 ?? 0 };
  });
  old.splice(0, old.length, ...next);
}

const handles = computed(() => {
  const base = props.eye ? config.value.segments.map((s, i) => ({
    ...s, i, extra: false, y: s.peak + s.startBase + (s.endBase - s.startBase) *
      (s.peakAt - s.start) / (s.end - s.start || 1),
  })) : [];
  const aux = (props.eye ? config.value.aux : curves.value).map((s, i) => ({
    ...s, startBase: 0, endBase: 0, i, extra: true, y: (s.increase ? 1 : -1) * s.peak * (props.eye ? .5 : 1),
  }));
  return [...base, ...aux];
});
type Handle = (typeof handles.value)[number];
type Action = 'peak' | 'start' | 'end' | 'move' | 'left' | 'both' | 'right';
let drag: { h: Handle; action: Action; x: number; y: number } | null = null;
function begin(e: PointerEvent, h: Handle, action: Action) {
  if (props.locked || e.button !== 0) return;
  graph.value?.setPointerCapture(e.pointerId);
  drag = { h, action, x: e.clientX, y: e.clientY };
}
function move(e: PointerEvent) {
  if (!drag || !graph.value) return;
  const { h, action } = drag;
  const dx = (e.clientX - drag.x) / graph.value.clientWidth;
  const dy = (drag.y - e.clientY) / (height.value - 45) * (1 - min.value);
  const item = (h.extra ? extras : segments).value[h.i];
  const prefix = props.eye ? '' : 'm';
  const start = props.eye ? '开始' : 'm开始x';
  const end = props.eye ? '结束' : 'm结束x';
  const peak = props.eye ? (h.extra ? '峰的' : '峰的时间') : 'm峰的x';
  if (action === 'peak') {
    const at = clip(h.peakAt + (e.altKey ? 0 : dx), h.start + .001, h.end - .001);
    item[peak] = at;
    if (e.shiftKey) return;
    if (h.extra) {
      item[prefix + '增加'] = h.y + dy >= 0;
      item[prefix + '峰值'] = Math.min(1, Math.abs(h.y + dy) * (props.eye ? 2 : 1));
    } else {
      const base = h.startBase + (h.endBase - h.startBase) * (at - h.start) / (h.end - h.start || 1);
      item.峰值 = clip(h.y + dy - base, 0, 1);
    }
  } else if (action === 'start' || action === 'end') {
    const left = action === 'start';
    const neighbor = segments.value[h.i + (left ? -1 : 1)];
    const at = left ? clip(h.start + dx, Number(neighbor?.峰的时间 ?? 0) + .001, h.peakAt - .001)
      : clip(h.end + dx, h.peakAt + .001, Number(neighbor?.峰的时间 ?? 1) - .001);
    if (h.extra) {
      item[left ? start : end] = left ? Math.min(h.peakAt - .001, h.start + dx) : Math.max(h.peakAt + .001, h.end + dx);
      return;
    }
    const level = clip((left ? h.startBase : h.endBase) + dy, 0, 1);
    item[left ? '开始基值' : '结束基值'] = level;
    if (neighbor) {
      item[left ? start : end] = neighbor[left ? end : start] = at;
      neighbor[left ? '结束基值' : '开始基值'] = level;
    }
  } else if (action === 'move') {
    if (h.extra) {
      const shift = clip(dx, -h.peakAt, 1 - h.peakAt);
      item[start] = h.start + shift;
      item[peak] = h.peakAt + shift;
      item[end] = h.end + shift;
    } else {
      item[peak] = clip(h.peakAt + dx, h.start + .001, h.end - .001);
    }
  } else {
    const factor = Math.exp(dy * 5);
    if (action !== 'right') item[prefix + '左尖锐'] = clip(h.leftSharp * factor, .01, 100);
    if (action !== 'left') item[prefix + '右尖锐'] = clip(h.rightSharp * factor, .01, 100);
  }
}
function endDrag(e: PointerEvent) {
  if (drag?.h.extra && trash.value?.contains(document.elementFromPoint(e.clientX, e.clientY)) &&
      (props.eye || extras.value.length > 1)) extras.value.splice(drag.h.i, 1);
  drag = null;
}
function drop(e: DragEvent) {
  if (e.dataTransfer?.getData('text/plain') !== 'add-curve' || !graph.value) return;
  makeExtra((e.clientX - graph.value.getBoundingClientRect().left) / graph.value.clientWidth);
}
</script>

<template>
  <div class="curve-tools" :class="{ locked }">
    <div v-if="eye" class="counts">
      <label v-for="(key, i) in (['eyeOne','eyeTwo','eyeThree','eyeFour'] as const)" :key="key">
        <input type="radio" :disabled="locked" :checked="segments.length === i+1" @change="setCount(i+1)" />
        {{ t(key === 'eyeOne' ? 'tool.eyeOne' : key === 'eyeTwo' ? 'tool.eyeTwo' : key === 'eyeThree' ? 'tool.eyeThree' : 'tool.eyeFour') }}
      </label>
    </div>
    <button type="button" :disabled="locked" :draggable="!locked" @click="makeExtra(.5)"
      @dragstart="$event.dataTransfer?.setData('text/plain', 'add-curve')">
      <img src="/_806.png" draggable="false" alt="" />{{ t(eye ? 'tool.addAux' : 'tool.potentialAdd') }}
    </button>
    <span ref="trash" class="trash"><img src="/_477.png" alt="" />{{ t('tool.trashAux') }}</span>
  </div>
  <div class="curve-plot" :class="{ locked }" :style="{ height: height + 'px' }">
    <div v-for="level in levels" :key="level" class="axis" :style="{ top: py(level) + 'px' }">
      <span>{{ t('tool.force') }}={{ level }} -</span><span>- {{ t('tool.force') }}={{ level }}</span>
    </div>
    <svg ref="graph" width="100%" height="100%" @pointermove="move" @pointerup="endDrag"
      @lostpointercapture="drag = null" @dragover.prevent @drop.prevent="drop">
      <line v-for="n in 5" :key="n" :x1="x(n/6)" :x2="x(n/6)" y1="0" y2="100%" stroke="#0002" />
      <line v-for="v in levels" :key="'y'+v" x1="0" x2="100%" :y1="py(v)" :y2="py(v)" stroke="#0005" />
      <svg :viewBox="'0 0 1200 ' + height" preserveAspectRatio="none" width="100%" height="100%">
        <polyline :points="samples" fill="none" stroke="black" stroke-width="2" vector-effect="non-scaling-stroke" />
      </svg>
      <g v-for="(h, i) in handles" :key="i">
        <line :x1="x(h.start)" :x2="x(h.end)" :y1="py(h.startBase)" :y2="py(h.endBase)" stroke="#16561588" />
        <circle :cx="x(h.start)" :cy="py(h.startBase)" r="3" stroke="#af3824" @pointerdown="begin($event,h,'start')" />
        <circle :cx="x(h.end)" :cy="py(h.endBase)" r="3" stroke="#af3824" @pointerdown="begin($event,h,'end')" />
        <circle :cx="x(h.peakAt)" :cy="py(h.y)" r="3" stroke="#409331" @pointerdown="begin($event,h,'peak')"><title>{{ t('tool.dragPeak') }}</title></circle>
        <rect v-for="(action,j) in (['move','left','both','right'] as const)" :key="action" width="8" height="8"
          :x="x((h.start+h.end)/2)" :y="py((h.startBase+h.endBase)/2)"
          :transform="'translate(' + (j ? (j-2)*18-4 : -4) + ',' + (j ? -22 : -4) + ')'"
          :stroke="['green','blue','orange','magenta'][j]" @pointerdown="begin($event,h,action)" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.curve-tools { position: fixed; right: 140px; top: 0; height: 60px; display: flex; align-items: center; gap: 5px; z-index: 4; }
.counts { display: grid; grid-template-columns: auto auto; }
.curve-tools button, .trash { border: none; background: none; font: inherit; text-align: center; padding: 0; }
.curve-tools img { display: block; width: 32px; height: 32px; margin: auto; }
.curve-tools button { cursor: grab; }
.locked img { filter: grayscale(1); opacity: .55; }
.locked .trash { color: gray; }
.curve-plot { margin: 10px 70px 35px; position: relative; background: #8888ee12; }
.curve-plot svg { touch-action: none; overflow: visible; }
circle, rect { fill: #8899aa26; cursor: move; }
circle:hover, rect:hover { stroke-width: 3; }
.locked circle, .locked rect, button:disabled { cursor: not-allowed; opacity: .6; }
.axis { position: absolute; width: 100%; pointer-events: none; }
.axis span { position: absolute; transform: translateY(-50%); white-space: nowrap; }
.axis span:first-child { right: 100%; }
.axis span:last-child { left: 100%; }
@media(max-width: 1320px) {
  .curve-tools { position: static; flex-wrap: wrap; height: auto; justify-content: center; }
}
</style>
