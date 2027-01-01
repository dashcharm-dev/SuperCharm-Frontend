<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import { resizePair, type PhoneTiming } from './core/diffTiming';
import { t } from './i18n';

const props = defineProps<{ singer: string; lyric: string; timing?: PhoneTiming }>();
const emit = defineEmits<{ close: [frames?: number[]] }>();
const draft = ref<number[]>();
const frames = computed(() => draft.value ?? props.timing?.frames ?? []);
const total = computed(() => frames.value.reduce((a, b) => a + b, 0));
const ms = (n: number) => +(n * (props.timing?.frame_ms ?? 0)).toFixed(1);
const track = ref<HTMLElement>();
let drag: { start: number; index: number; before: number[]; scale: number } | null = null;
function begin(event: PointerEvent, index: number) {
  if (!track.value || event.button !== 0 || !event.isPrimary) return;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  drag = { start: event.clientX, before: frames.value, index, scale: total.value / track.value.clientWidth };
}
function move(event: PointerEvent) {
  if (!drag) return;
  const { before, start, index, scale } = drag;
  draft.value = resizePair(before, index, before[index] + (event.clientX - start) * scale);
}
function setTime(event: Event, index: number) {
  const input = event.target as HTMLInputElement;
  const value = Math.round(input.valueAsNumber / props.timing!.frame_ms);
  const i = index === frames.value.length - 1 ? index - 1 : index;
  if (Number.isFinite(value) && i >= 0) {
    draft.value = resizePair(frames.value, i, i === index ? value : frames.value[i] + frames.value[index] - value);
  }
  input.value = String(ms(frames.value[index]));
}
function escape(event: KeyboardEvent) {
  if (event.key === 'Escape') { event.preventDefault(); emit('close'); }
}
onMounted(() => window.addEventListener('keydown', escape, true));
onBeforeUnmount(() => window.removeEventListener('keydown', escape, true));
</script>
<template>
  <section class="ds-overlay" role="dialog" aria-modal="true" :aria-label="t('diction.duration')">
    <div class="ds-card">
      <header><span>DiffSinger · {{ singer }}</span><button @click="emit('close')">{{ t('editor.cancelRow') }}</button></header>
      <h2>{{ lyric }} <span>{{ timing?.phones.join('  ') }}</span></h2>
      <p v-if="!timing">{{ t('diction.loading') }}</p>
      <template v-else>
        <div class="summary"><b>{{ t('diction.duration') }}</b><span>{{ ms(total) }} ms</span></div>
        <div class="scroll">
          <div ref="track" class="track" :style="{ minWidth: timing.phones.length * 64 + 'px' }">
            <div v-for="(phone, i) in timing.phones" :key="i" class="segment" :style="{ flex: frames[i] }">
              <strong>{{ phone }}</strong>
              <button v-if="i < frames.length - 1" class="divider" role="slider"
                :aria-label="phone + ' / ' + timing.phones[i+1]" :aria-valuenow="frames[i]"
                :aria-valuemin="1" :aria-valuemax="frames[i] + frames[i+1] - 1"
                @keydown.left.prevent="draft = resizePair(frames, i, frames[i]-1)"
                @keydown.right.prevent="draft = resizePair(frames, i, frames[i]+1)"
                @pointerdown.prevent="begin($event,i)" @pointermove="move" @lostpointercapture="drag=null" />
            </div>
          </div>
        </div>
        <p>{{ t(frames.length > 1 ? 'diction.drag' : 'diction.single') }}</p>
        <div class="fields">
          <label v-for="(phone, i) in timing.phones" :key="i">{{ phone }}
            <input type="number" :aria-label="phone" :value="ms(frames[i])" min="0" step="any"
              :disabled="frames.length === 1" @change="setTime($event,i)" @keydown.enter.prevent="($event.target as HTMLInputElement).blur()" /> ms
          </label>
        </div>
        <footer>
          <button :disabled="frames.length === 1" @click="draft = timing.predicted.slice()">{{ t(timing.source === 'model' ? 'diction.predicted' : 'diction.default') }}</button>
          <button class="apply" @click="emit('close', frames)">{{ t('diction.apply') }}</button>
        </footer>
      </template>
    </div>
  </section>
</template>
<style scoped>
.ds-overlay{position:fixed;inset:0;z-index:15000;background:#0a101acc;display:grid;place-items:center;color:#f5f8ff}
.ds-card{width:min(850px,90vw);max-height:90vh;overflow:auto;background:#192333;border:1px solid #657084;border-radius:12px;padding:clamp(14px,3vw,32px);box-sizing:border-box;box-shadow:0 12px 60px #0006}
header,footer,.summary{display:flex;align-items:center;justify-content:space-between;gap:12px}
header,p,.summary{color:#c3cfe1;font-size:14px}
h2{display:flex;align-items:baseline;gap:24px;font-size:32px;margin:22px 0}
h2 span{font-size:22px;font-weight:400;color:#90dcff;white-space:pre-wrap;overflow-wrap:anywhere}
.scroll{overflow:auto;padding:12px 0}
.track{display:flex;height:108px}
.segment{position:relative;background:#225674;display:grid;place-items:center;min-width:0}
.segment:nth-child(even){background:#335b50}
strong{width:100%;overflow:hidden;text-align:center;font-size:24px}
button,input{background:#28374b;color:inherit;border:1px solid #607084;padding:8px 14px;border-radius:5px;font:inherit}
button{cursor:pointer}
button:disabled{opacity:.55;cursor:default}
.divider{position:absolute;right:-10px;z-index:1;width:20px;top:0;bottom:0;background:linear-gradient(90deg,transparent 44%,#ffe5a8 44% 56%,transparent 56%);border:0;padding:0;touch-action:none;cursor:ew-resize}
.divider::after{content:'↔';display:block;background:#ffe5a8;border-radius:4px;color:#273143;line-height:34px}
.fields{display:flex;flex-wrap:wrap;gap:16px;margin:20px 0 28px}
input{width:84px;padding:7px;margin-left:6px;font-variant-numeric:tabular-nums}
.apply{background:#a9e5d0;color:#123731;border-color:#a9e5d0;font-weight:600}
</style>
