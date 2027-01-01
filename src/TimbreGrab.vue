<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import { t } from './i18n';
import { isBand, isDraftBand, makeBand, spectrum, type Band } from './core/timbreGrab';

const props = defineProps<{ source: Record<string, unknown> }>();
const emit = defineEmits<{ save: [data: Record<string, unknown>]; cancel: []; download: [data: Record<string, unknown>] }>();
const fileInput = ref<HTMLInputElement>();
const canvas = ref<HTMLCanvasElement>();
const trash = ref<HTMLElement>();
const pcm = shallowRef(new Float32Array(0));
const bands = ref<Band[]>([]);
const active = ref(0);
const band = computed(() => bands.value[active.value]);
const wave = ref(.5), alpha = ref(.8), gain = ref(.6);
const rate = ref(16000), name = ref(''), url = ref(''), error = ref('');
const busy = ref(false);
const limit = computed(() => Math.min(rate.value / 2, 8000));
const wavePath = computed(() => {
  const samples = pcm.value;
  if (!samples.length) return '';
  return Array.from({length:1200}, (_, i) => {
    let lo = 0, hi = 0;
    for (let j = Math.floor(i*samples.length/1200); j < (i+1)*samples.length/1200; j++) {
      lo = Math.min(lo,samples[j]);
      hi = Math.max(hi,samples[j]);
    }
    return 'M'+i+' '+(250-lo*245)+'V'+(250-hi*245);
  }).join('');
});

function draw() {
  const ctx = canvas.value?.getContext('2d');
  if (!ctx || !pcm.value.length) return;
  const image = ctx.createImageData(800, 400);
  for (let x = 0; x < 800; x++) {
    const bins = spectrum(pcm.value, Math.floor(pcm.value.length*x/800));
    for (let y = 0; y < 400; y++) {
      const v = bins[Math.floor(y/400 * limit.value * 1024/rate.value)];
      const k = ((399-y)*800+x)*4;
      const power = Math.max(0, 1 + Math.log10(v+1e-6)/4);
      image.data.set([255*power, 100*power**2, 255*(1-power), 255*power], k);
    }
  }
  ctx.putImageData(image,0,0);
}

async function load(file: Blob, filename: string, restore = false) {
  busy.value = true;
  error.value = '';
  try {
    const sampleRate = restore ? Number(props.source.采样频率) || 16000 : 16000;
    const decoder = new OfflineAudioContext(1,1,sampleRate);
    const buffer = await decoder.decodeAudioData(await file.arrayBuffer());
    const samples = new Float32Array(buffer.getChannelData(0));
    const stored = props.source.N倍频数组;
    if (restore && (!Array.isArray(stored) || !stored.every(isDraftBand) ||
      stored.some(b => b.结束采样点索引 >= samples.length))) throw new Error(t('tool.noBands'));
    const encoded = await new Promise<string>((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    pcm.value = samples;
    rate.value = buffer.sampleRate;
    url.value = encoded;
    name.value = filename;
    bands.value = restore && Array.isArray(stored) ? JSON.parse(JSON.stringify(stored)) : [];
    active.value = 0;
    draw();
  } catch (e) { error.value = t('panel.openFailed') + ' ' + String(e); }
  finally { busy.value = false; }
}
onMounted(() => {
  if (typeof props.source.原始数据 !== 'string' || !props.source.原始数据) return;
  try {
    const bytes = Uint8Array.from(atob(props.source.原始数据), c => c.charCodeAt(0));
    void load(new Blob([bytes]), String(props.source.原始文件名 ?? ''), true);
  } catch { error.value = t('panel.openFailed'); }
});
function choose() {
  const file = fileInput.value?.files?.[0];
  if (!file || !fileInput.value) return;
  fileInput.value.value = '';
  void load(file,file.name);
}
function save() {
  if (busy.value) return;
  if (!pcm.value.length) { emit('cancel'); return; }
  if (!bands.value.length || !bands.value.every(isBand) || !Array.from({length:25},(_,i)=>bands.value.some(b=>b.倍频有效[i])).every(Boolean) ||
      bands.value.some(b => !b.开始频率 || !b.结束频率 || b.当前倍数 < 1 ||
        (b.结束采样点索引-b.开始采样点索引+1) / (b.当前倍数*rate.value*.5*(1/b.开始频率 + 1/b.结束频率)) < 19.5)) { error.value = t('tool.noBands'); return; }
  emit('save', snapshot());
}
function snapshot() {
  return {...props.source, 来源:props.source.来源 ?? name.value, 原始文件名:name.value,
    原始数据:url.value.split(',')[1], 采样频率:rate.value, N倍频数组:bands.value,
    厚度方式:props.source.厚度方式 ?? '全频段厚度同一', 全频段厚度:props.source.全频段厚度 ?? 0,
    不同频段厚度:props.source.不同频段厚度 ?? {最小值y:-1,最大值y:1,最小值x:0,最大值x:50,只能为正:false,控制点数组:[]},
    整形:props.source.整形 ?? {最小值y:0,最大值y:1,最小值x:0,最大值x:50,只能为正:true,控制点数组:[]} };
}
defineExpose({save});
function add(at = .5, hz = 220) {
  const size = pcm.value.length-1;
  if (size < 1) return;
  const center = Math.round(at * size);
  const half = Math.min(Math.round(rate.value*.5), Math.ceil(size/2));
  active.value = bands.value.push(makeBand(Math.max(0,center-half),Math.min(size,center+half),hz))-1;
}
function remove() {
  bands.value.splice(active.value,1);
  active.value = Math.max(0,active.value-1);
}
function coords(e: MouseEvent) {
  const rect = canvas.value!.getBoundingClientRect();
  return { x: (e.clientX-rect.left)/rect.width, hz: (1-(e.clientY-rect.top)/rect.height)*limit.value };
}
function drop(e: DragEvent) {
  if (e.dataTransfer?.getData('text/plain') !== 'new-band') return;
  const p = coords(e);
  const last = pcm.value.length - 1;
  if (last < 1 || !canvas.value) return;
  const half = 20 / canvas.value.getBoundingClientRect().width;
  const start = Math.min(last - 1, Math.max(0, Math.round((p.x - half) * last)));
  const end = Math.max(start + 1, Math.min(last, Math.round((p.x + half) * last)));
  const marker = makeBand(start, end, Math.max(1, Math.min(limit.value, p.hz)));
  marker.当前倍数 = -1;
  marker.倍频有效.fill(false);
  active.value = bands.value.push(marker) - 1;
}
let moving: { side: number; start: ReturnType<typeof coords>; original: Band } | null = null;
function begin(e: PointerEvent, i: number, side: number) {
  active.value = i;
  moving = { side, start:coords(e), original:{...bands.value[i]} };
  (e.currentTarget as SVGElement).setPointerCapture(e.pointerId);
}
function move(e: PointerEvent) {
  if (!moving || !band.value) return;
  const { side, start, original:o } = moving;
  const p = coords(e);
  const last = pcm.value.length - 1;
  const dx = Math.round((p.x-start.x)*last), dy = p.hz-start.hz;
  const b = band.value;
  if (side <= 0) {
    b.开始采样点索引 = Math.max(0, Math.min(o.开始采样点索引+dx,side ? o.结束采样点索引-1 : last-o.结束采样点索引+o.开始采样点索引));
    b.开始频率 = Math.max(1,Math.min(limit.value, o.开始频率+dy));
  }
  if (side >= 0) {
    b.结束采样点索引 = side ? Math.min(last,Math.max(o.开始采样点索引+1,o.结束采样点索引+dx)) : b.开始采样点索引 + o.结束采样点索引-o.开始采样点索引;
    b.结束频率 = Math.max(1,Math.min(limit.value, o.结束频率+dy));
  }
}
function finish(e: PointerEvent) {
  if (moving && trash.value?.contains(document.elementFromPoint(e.clientX,e.clientY))) remove();
  moving = null;
}
const px = (i:number) => 1200*i/(pcm.value.length-1);
const py = (hz:number) => 500*(1-hz/limit.value);
onUnmounted(() => { moving = null; });
</script>

<template>
  <div class="grab-panel">
    <header>
      <strong>{{ t('tool.extract') }}</strong>
      <small>{{ t('tool.grabHint') }}</small>
      <input ref="fileInput" type="file" accept="audio/*" hidden @change="choose" />
      <button type="button" :disabled="busy" @click="fileInput?.click()"><img src="/_742/_752.png" alt="" />{{ t('tool.importAudio') }}</button>
      <label><input v-model.number="wave" type="range" min="0" max="1" step=".01" data-default=".5" />{{ t('tool.waveAlpha') }}</label>
      <label><input v-model.number="alpha" type="range" min="0" max="1" step=".01" data-default=".8" />{{ t('tool.specAlpha') }}</label>
      <label><input v-model.number="gain" type="range" min="0" max="1" step=".01" data-default=".6" />{{ t('tool.specGain') }}</label>
      <button type="button" draggable="true" :disabled="!pcm.length" @dragstart="$event.dataTransfer?.setData('text/plain','new-band')" @click="add()">
        <img src="/_742/_753.png" draggable="false" alt="" />{{ t('tool.harmonic') }}
      </button>
      <button ref="trash" type="button" :disabled="!band" @click="remove"><img src="/_477.png" alt="" />{{ t('tool.recycle') }}</button>
      <button type="button" :disabled="busy || !pcm.length" @click="emit('download',snapshot())">
        <img src="/_34.png" alt="" />{{ t('toolbar.download') }}
      </button>
      <button type="button" @click="save"><img src="/_735.png" alt="" />{{ t('fileInfo.back') }}</button>
    </header>
    <div v-if="error" role="alert">{{ error }}</div>
    <p>{{ name }} <audio v-if="url" :src="url" controls /> <button type="button" @click="emit('cancel')">{{ t('tool.discard') }}</button></p>
    <div class="spectrum" @dragover.prevent @drop.prevent="drop">
      <canvas ref="canvas" width="800" height="400" :style="{opacity:alpha,filter:'contrast('+(gain*2)+')'}" />
      <svg viewBox="0 0 1200 500" preserveAspectRatio="none" @pointermove="move" @pointerup="finish" @pointercancel="moving=null">
        <path :d="wavePath" stroke="navy" :opacity="wave" />
        <g v-for="n in 8" :key="n"><text x="2" :y="(8-n)*62.5+16">{{ n*limit/8 }} Hz</text></g>
        <g v-for="(b,i) in bands" :key="i" :stroke="active===i?'#d30':'#060'">
          <template v-if="active===i && b.当前倍数 > 0">
            <line v-for="n in 50" v-show="b.倍频有效[n-1]" :key="n" :x1="px(b.开始采样点索引)" :x2="px(b.结束采样点索引)"
              :y1="py(b.开始频率*n/b.当前倍数)" :y2="py(b.结束频率*n/b.当前倍数)" opacity=".35" />
          </template>
          <line :x1="px(b.开始采样点索引)" :x2="px(b.结束采样点索引)" :y1="py(b.开始频率)" :y2="py(b.结束频率)" stroke-width="5" @pointerdown="begin($event,i,0)" />
          <circle :cx="px(b.开始采样点索引)" :cy="py(b.开始频率)" r="7" fill="white" @pointerdown="begin($event,i,-1)" />
          <circle :cx="px(b.结束采样点索引)" :cy="py(b.结束频率)" r="7" fill="white" @pointerdown="begin($event,i,1)" />
        </g>
      </svg>
    </div>
    <div v-if="band">
      <select v-model="active"><option v-for="(_,i) in bands" :key="i" :value="i">#{{ i+1 }}</option></select>
      {{ t('tool.harmonic') }} <select v-model.number="band.当前倍数"><option disabled :value="-1">N</option><option v-for="n in 50" :key="n">{{ n }}</option></select>
      <label>{{ t('tool.eyeStart') }} <input v-model.number="band.开始频率" type="number" min="1" :max="limit" /> Hz</label>
      <label>{{ t('tool.eyeEnd') }} <input v-model.number="band.结束频率" type="number" min="1" :max="limit" /> Hz</label>
      <div><label v-for="n in 50" :key="n"><input v-model="band.倍频有效[n-1]" type="checkbox" />{{ n }}</label></div>
    </div>
  </div>
</template>

<style scoped>
.grab-panel { position: fixed; inset: 0; z-index: 8; padding: 8px; overflow: auto; background: #eef3fc url('/_742/_759.jpg') center / 100% 100%; }
header { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; justify-content: space-between; }
strong { font-size: xx-large; font-weight: normal; }
header small { max-width: 22em; color: darkred; }
header button { cursor: pointer; font: inherit; background: none; border: 0; }
header img, header input { display: block; margin: auto; }
header img { width: 32px; height: 32px; }
audio { vertical-align: middle; height: 32px; }
.spectrum { height: 56vh; position: relative; margin-bottom: 12px; background: #fff9; }
canvas, svg { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; }
circle, line { cursor: move; }
label { display: inline-block; margin: 4px; }
[role=alert] { color: darkred; }
</style>
