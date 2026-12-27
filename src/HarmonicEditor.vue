<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { t } from './i18n';
import { readControls, replaceControls } from './core/thickness';
import { evalFilter } from './core/harmonicControls';

const props = defineProps<{source:Record<string,unknown>; binary:boolean}>();
type Point = {m开始x:number; m峰的x:number; m结束x:number; m峰值:number; m增加:boolean; m左尖锐:number; m右尖锐:number};
type Curve = {控制点数组:Point[]};
type Settings = {厚度方式:string; 全频段厚度:number; 不同频段厚度:Curve; 整形:Curve};
const settings = ref<Settings>();
const uniform = '全频段厚度同一';
const perBand = '不同频段厚度不同';
const active = ref(0);
const denoise = ref(false);
const curve = computed(()=>denoise.value ? settings.value?.整形 : settings.value?.不同频段厚度);
const points = computed(()=>curve.value?.控制点数组 ?? []);
const selected = computed(()=>points.value[active.value]);
function createCurve(positive:boolean) {
  return {最小值x:0,最大值x:50,最小值y:positive ? 0 : -1,最大值y:1,只能为正:positive,控制点数组:[]};
}
watch(()=>props.source, source=>{
  const data=props.binary ? readControls(source.数据) : source;
  settings.value = data ? {
    厚度方式:String(data.厚度方式 ?? uniform),
    全频段厚度:Number(data.全频段厚度 ?? 0),
    不同频段厚度:data.不同频段厚度 as Curve ?? createCurve(false),
    整形:source.整形 as Curve ?? createCurve(true),
  } : undefined;
  denoise.value=false;
  active.value=0;
},{immediate:true});

function commit() {
  const value=settings.value;
  if (!value) return;
  const target=props.source;
  if (props.binary) target.数据=replaceControls(target.数据,value);
  else Object.assign(target,value);
}
function switchMode(mode:string) {
  finish();
  if(!settings.value)return;
  settings.value.厚度方式=mode;
  denoise.value=false;
  active.value=0;
  commit();
}
const graph = ref<SVGSVGElement>();
const y = (v:number)=>denoise.value ? 150-150*v : 75-75*v;
const path = computed(()=>Array.from({length:501},(_,i)=>{
  const value=evalFilter(curve.value ?? {},i/10);
  return i+','+y(Math.max(denoise.value?0:-1,Math.min(1,value)));
}).join(' '));
let drag: {pointer:number; left:number; right:number} | undefined;
function position(e:PointerEvent) {
  const rect=graph.value!.getBoundingClientRect();
  const x=Math.min(49.99,Math.max(.01,50*(e.clientX-rect.left)/rect.width));
  const height=1-(denoise.value?1:2)*(e.clientY-rect.top)/rect.height;
  return [Number(x.toFixed(2)),Number(Math.min(1,Math.max(denoise.value?0:-1,height)).toFixed(4))];
}
function begin(e:PointerEvent,index?:number) {
  if(e.button!==0 || drag)return;
  if(index===undefined){
    const [x,h]=position(e);
    index=points.value.push({m开始x:Math.max(0,x-5),m峰的x:x,m结束x:Math.min(50,x+5),m峰值:Math.abs(h),m增加:h>=0,m左尖锐:1,m右尖锐:1})-1;
  }
  active.value=index;
  const p=points.value[index];
  drag={pointer:e.pointerId,left:p.m峰的x-p.m开始x,right:p.m结束x-p.m峰的x};
  graph.value!.setPointerCapture(e.pointerId);
}
function move(e:PointerEvent) {
  if(!drag || e.pointerId!==drag.pointer)return;
  const [x,h]=position(e);
  Object.assign(selected.value,{m开始x:Math.max(0,x-drag.left),m峰的x:x,m结束x:Math.min(50,x+drag.right),m峰值:Math.abs(h),m增加:h>=0});
}
function finish() {
  if(!drag)return;
  drag=undefined;
  commit();
}
function remove(){
  points.value.splice(active.value,1);
  active.value=Math.max(0,active.value-1);
  commit();
}
</script>
<template>
  <section v-if="settings" class="harmonics">
    <label><input type="radio" :checked="settings.厚度方式===uniform" @change="switchMode(uniform)" />{{ t('tool.uniform') }}</label>
    <label><input type="radio" :checked="settings.厚度方式===perBand" @change="switchMode(perBand)" />{{ t('tool.perBand') }}</label>
    <div v-if="settings.厚度方式===uniform">
      {{ t('tool.thickness') }} {{ t('tool.thin') }}
      <input v-model.number="settings.全频段厚度" type="range" min="-1" max="1" step=".0001" data-default="0" @change="commit" @dblclick="settings.全频段厚度=0;commit()" />
      {{ t('tool.thick') }} {{ settings.全频段厚度.toFixed(4) }}
    </div>
    <label v-if="!binary"><input v-model="denoise" type="checkbox" @change="active=0" />{{ t('tool.shapeNoise') }}</label>
    <div v-if="denoise || settings.厚度方式===perBand">
      <small>{{ t('tool.shapeHint') }}</small>
      <svg ref="graph" viewBox="0 0 500 150" preserveAspectRatio="none" @pointerdown="begin($event)" @pointermove="move" @lostpointercapture="finish">
        <path v-for="n in 9" :key="n" :d="'M'+n*50+' 0v150'" stroke="#b1b6bc" />
        <line x1="0" x2="500" :y1="y(0)" :y2="y(0)" stroke="#45535a" />
        <polyline :points="path" fill="none" stroke="#576614" stroke-width="2" />
        <circle v-for="(p,i) in points" :key="i" :cx="p.m峰的x*10" :cy="y(p.m峰值*(p.m增加?1:-1))" r="6"
          :fill="active===i?'#c40':'#275c7c'" @pointerdown.stop="begin($event,i)" />
      </svg>
      <div class="axis"><span v-for="n in 11" :key="n">{{ (n-1)*5 }}</span></div>
      <div v-if="selected">
        {{ t('tool.harmonic') }} {{ selected.m峰的x }}
        <input v-model.number="selected.m开始x" type="range" min="0" :max="selected.m峰的x" step=".01" @change="commit" />
        <input v-model.number="selected.m结束x" type="range" :min="selected.m峰的x" max="50" step=".01" @change="commit" />
        <button type="button" @click="remove">{{ t('tool.timbreDelete') }}</button>
      </div>
    </div>
  </section>
  <p v-else role="alert">{{ t('tool.unsupportedThickness') }}</p>
</template>

<style scoped>
.harmonics { padding:8px 0; line-height:1.8; }
label { margin-right:18px; }
svg { display:block; width:100%; height:150px; background:#ffffffad; cursor:crosshair; touch-action:none; }
circle {cursor:move;}
.axis { display:flex; justify-content:space-between; font-size:12px; }
</style>
