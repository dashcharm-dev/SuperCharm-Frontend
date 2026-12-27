<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { t } from './i18n';

type Data = Record<string, unknown>;
const props = defineProps<{ title: string; stages: Data[] }>();
const emit = defineEmits<{ close: [stages?: Data[]] }>();
const copy = () => JSON.parse(JSON.stringify(props.stages)) as Data[];
const draft = ref(copy());
const svg = ref<SVGSVGElement>();
const zoom = ref(1);
const clip = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const val = (s: Data, key: string, fallback = 0) => Number(s[key] ?? fallback);
function symbol(s: unknown) {
  const key = String(s ?? '');
  const legacy = (globalThis as {
    LegacyPronunciation?: { displaySymbol?: (key: string) => string };
  }).LegacyPronunciation;
  try {
    return legacy?.displaySymbol?.(key) || key;
  } catch {
    return key;
  }
}
const width = 1100;
const height = 190;
const plots = computed(() => {
  const sizes = draft.value.map(s => Math.max(1, val(s, '持续时间')));
  const total = sizes.reduce((a,b) => a+b, 0);
  let x = 0;
  return draft.value.map((s,i) => {
    const w = sizes[i] * width / total;
    const env = (s.音量包络 ?? {}) as Data;
    const vw = Math.min(width - x, (val(s,'清擦音实际长度') || val(s,'浊辅音前声带音实际长度') || sizes[i]) * width / total);
    const anchors = ['开始','中间','结束'].map((key,j) => ({
      x: val(env,key+'位置x',j/2), y: val(env,key+'位置y',j===1 ? .3 : 0), key,
    }));
    const levels = anchors.map(a => [a.x * vw, height*(1-a.y)]);
    const ctrl = (j:number, key:string) => [
      levels[j][0] + vw * val(env,key+'方向相对x'),
      levels[j][1] - height * val(env,key+'方向相对y'),
    ];
    const volume = 'M'+levels[0]+' C'+ctrl(0,'开始')+' '+ctrl(1,'中间左')+' '+levels[1]
      +' C'+ctrl(1,'中间右')+' '+ctrl(2,'结束')+' '+levels[2];
    const c1 = [w*val(s,'开始控制点时间',.3), -height*val(s,'开始控制点频率',-.1)];
    const c2 = [w*(1+val(s,'结束控制点时间',-.3)), height*(1-val(s,'结束控制点频率',.1))];
    const curve = 'M0 0 C'+c1+' '+c2+' '+w+' '+height;
    const color = val(s,'清擦音实际长度') ? 'blue' : val(s,'浊辅音前声带音实际长度') ? 'green' : '#c50';
    const plot = { s,x,w,vw,levels,volume,curve,c1,c2,color,total };
    x += w;
    return plot;
  });
});
let drag: ((dx:number,dy:number)=>void) | undefined;
function start(e:PointerEvent, i:number, type:string, j=0) {
  if (!svg.value || !e.isPrimary || e.button !== 0) return;
  const scale = 1200 / svg.value.getBoundingClientRect().width;
  const {s,w,vw,total} = plots.value[i];
  const snapshot = { ...s };
  const prev = draft.value[i-1];
  const before = prev ? val(prev,'持续时间') : 0;
  const size = val(s,'持续时间');
  const env = { ...(s.音量包络 as Data) };
  svg.value.setPointerCapture(e.pointerId);
  drag = (x,y) => {
    const dx = (x-e.clientX)*scale, dy = (y-e.clientY)*scale;
    if (type==='boundary') {
      const delta = clip(dx*total/width,1-before,size-1);
      prev.持续时间 = before+delta;
      s.持续时间 = size-delta;
    } else if (type==='volume') {
      const key = ['开始','中间','结束'][j];
      const min = j ? val(env,j===1?'开始位置x':'中间位置x',j===1?0:.5) : 0;
      const max = j<2 ? val(env,j===1?'结束位置x':'中间位置x',j===1?1:.5) : 1;
      s.音量包络 = { ...env, [key+'位置x']:clip(val(env,key+'位置x',j/2)+dx/vw,min,max),
        [key+'位置y']:clip(val(env,key+'位置y',j === 1 ? .3 : 0)-dy/height,0,1) };
    } else {
      const left = type==='开始';
      s[type+'控制点时间'] = clip(val(snapshot,type+'控制点时间',left ? .3 : -.3)+dx/w,left?0:-1,left?1:0);
      s[type+'控制点频率'] = clip(val(snapshot,type+'控制点频率',left ? -.1 : .1)-dy/height,left?-1:0,left?0:1);
    }
  };
}
function close() {
  emit('close', JSON.stringify(draft.value)===JSON.stringify(props.stages) ? undefined : draft.value);
}
function key(e:KeyboardEvent) {
  if (e.key==='Escape' && !e.isComposing) { e.preventDefault(); close(); }
}
onMounted(()=>window.addEventListener('keydown',key,true));
onBeforeUnmount(()=>window.removeEventListener('keydown',key,true));
</script>

<template>
  <section class="diction" role="dialog" aria-modal="true" :aria-label="title">
    <button class="back" @click="close"><img src="/_735.png" width="32" alt="" /><br />{{ t('fileInfo.back') }}</button>
    <div class="heading">{{ title }}</div>
    <div class="viewport">
      <svg ref="svg" viewBox="0 0 1200 420" :style="{width:zoom*100+'%'}"
        @pointermove="drag?.($event.clientX,$event.clientY)" @lostpointercapture="drag=undefined">
        <rect width="1190" height="190" fill="#fee4e766" />
        <rect y="190" width="1190" height="30" fill="#e2ffed55" />
        <rect y="220" width="1190" height="190" fill="#d7e6ff99" />
        <g text-anchor="end" font-size="12">
          <text x="84" y="78">{{ t('diction.volume') }}</text>
          <text x="84" y="94" fill="#c50">{{ t('diction.voiced') }}</text>
          <text x="84" y="110" fill="blue">{{ t('diction.clear') }}</text>
          <text x="84" y="126" fill="green" font-size="10">{{ t('diction.pre') }}</text>
          <text x="84" y="211">{{ t('diction.phones') }}</text>
          <text x="84" y="320">{{ t('diction.params') }}</text>
        </g>
        <g v-for="(p,i) in plots" :key="i" :transform="'translate('+(86+p.x)+' 0)'">
          <line y2="410" stroke="#99895888" stroke-width="2" />
          <path :d="p.volume" :stroke="p.color" fill="none" />
          <g v-if="p.s.开始音标!==p.s.结束音标" transform="translate(0 220)" fill="none">
            <path :d="p.curve" stroke="#dd7800" />
            <path :d="p.curve" stroke="#dd7800" transform="translate(0 190) scale(1 -1)" />
            <path :d="'M0 0 L'+p.c1+' M'+p.w+' 190 L'+p.c2" stroke="#8768" />
            <rect v-for="(c,j) in [p.c1,p.c2]" :key="j" :x="c[0]-3" :y="c[1]-3" width="6" height="6"
              class="handle" @pointerdown.prevent="start($event,i,j?'结束':'开始')" />
          </g>
          <rect v-if="i" x="-5" width="10" height="410" fill="transparent" style="cursor:ew-resize"
            @pointerdown.prevent="start($event,i,'boundary')" />
          <text y="210" font-size="18" style="pointer-events:none">{{ symbol(p.s.开始音标) }}</text>
          <text v-if="i===plots.length-1" :x="p.w" y="210" text-anchor="end" font-size="18">{{ symbol(p.s.结束音标) }}</text>
          <circle v-for="(a,j) in p.levels" :key="j" :cx="a[0]" :cy="a[1]" r="4" class="handle"
            @pointerdown.prevent="start($event,i,'volume',j)" />
        </g>
      </svg>
    </div>
    <input v-model.number="zoom" type="range" min="1" max="5" step=".05" data-default="1" :aria-label="t('diction.zoom')" />
  </section>
</template>

<style scoped>
.diction { position:fixed; inset:0; overflow:auto; z-index:15000; padding:1%; background:linear-gradient(128deg,#e3ebfbf7,#f5f7fbee,#e1ebfbf7); color:#000; }
.back { position:absolute; top:6px; right:8px; cursor:pointer; border:0; background:transparent; }
.heading { font-size:clamp(24px,2.3vw,42px); white-space:pre-wrap; text-align:center; margin:6vh 50px; }
.viewport { overflow-x:auto; }
svg { min-width:850px; display:block; user-select:none; }
.handle { fill:#aaa5; stroke:#565688; cursor:move; }
.handle:hover { fill:#86c9ff; }
.handle,rect[style] { touch-action:none; }
input { display:block; width:91%; margin-left:7%; accent-color:#7ab693; }
</style>
