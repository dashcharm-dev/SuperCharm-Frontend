<script setup lang="ts">
import { computed } from 'vue';
import { t } from './i18n';

const props = defineProps<{ tone: Record<string, unknown> }>();
const names = {
  振幅变化: 'tool.ampDelta', 振幅变化速度: 'tool.ampSpeed', 振幅变化随机分布: 'tool.ampRandom',
  频率变化: 'tool.freqDelta', 频率变化速度: 'tool.freqSpeed', 频率变化随机分布: 'tool.freqRandom',
} as const;
type Point = Record<string, number>;
type Curve = { 最小值: number; 最大值: number; 上下对称?: boolean; 控制点数组: Point[] };
const curves = computed(() => {
  if (props.tone.类型 !== '纯计算') return [];
  const data = props.tone.音色 as Record<string, Curve>;
  return (Object.keys(names) as (keyof typeof names)[]).flatMap(name => {
    const curve = data?.[name];
    return Array.isArray(curve?.控制点数组) ? [{
      title: t(names[name]), curve,
      fields: name === '频率变化' ? ['m最小值','m最大值'] : ['m值'],
    }] : [];
  });
});
const filter = computed(() => (props.tone.滤波 as {控制点数组: (Record<string, number | boolean>)[]})?.控制点数组);
function change(curve: Curve, point: Point, key: string, event: Event) {
  const input = event.target as HTMLInputElement;
  if (!input.checkValidity() || !Number.isFinite(input.valueAsNumber)) {
    input.value = String(point[key]);
    return;
  }
  point[key] = input.valueAsNumber;
  if (curve.上下对称 && key !== 'm倍频') {
    point.m最大值 = Math.abs(point[key]);
    point.m最小值 = -point.m最大值;
  }
}
function graph(curve: Curve, key: string) {
  return curve.控制点数组.map(p => [p.m倍频, 100*(curve.最大值-p[key])/(curve.最大值-curve.最小值)].join(',')).join(' ');
}
</script>

<template>
  <details v-for="{title,curve,fields} in curves" :key="title">
    <summary>{{ title }}</summary>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <g v-for="field in fields" :key="field">
        <polyline :points="graph(curve,field)" fill="none" stroke="teal" vector-effect="non-scaling-stroke" />
        <circle v-for="(p,i) in curve.控制点数组" :key="i" :cx="p.m倍频" :cy="100*(curve.最大值-p[field])/(curve.最大值-curve.最小值)" r="1" fill="teal" />
      </g>
    </svg>
    <div v-for="(point,i) in curve.控制点数组" :key="i">
      × <input type="number" required :value="point.m倍频" :min="(curve.控制点数组[i-1]?.m倍频 ?? 0)+1" :max="(curve.控制点数组[i+1]?.m倍频 ?? 101)-1" @change="change(curve,point,'m倍频',$event)" />
      <input v-for="field in fields" :key="field" type="number" required :min="curve.最小值" :max="curve.最大值" step="any" :value="point[field]" @change="change(curve,point,field,$event)" />
      <button :disabled="curve.控制点数组.length===1" @click="curve.控制点数组.splice(i,1)">−</button>
      <button :disabled="point.m倍频+1 >= (curve.控制点数组[i+1]?.m倍频 ?? 101)" @click="curve.控制点数组.splice(i+1,0,{...point,m倍频:point.m倍频+1})">+</button>
    </div>
  </details>
  <details v-if="Array.isArray(filter)">
    <summary>{{ t('tool.toneFilter') }}</summary>
    {{ t('tool.filterPoints') }}
    <div v-for="(p,i) in filter" :key="i">
      <input v-for="key in ['m开始x','m峰的x','m结束x','m峰值','m左尖锐','m右尖锐']" :key="key" v-model.number="p[key]" type="number" step="any" />
      <input v-model="p.m增加" type="checkbox" />
      <button @click="filter.splice(i,1)">−</button>
    </div>
    <button @click="filter.push({m开始x:0,m峰的x:1000,m结束x:2000,m峰值:0,m左尖锐:0.5,m右尖锐:0.5,m增加:true})">+</button>
  </details>
</template>

<style scoped>
summary { cursor:pointer; padding:4px; }
input[type=number] { width:76px; }
svg { width:100%; height:100px; background:repeating-linear-gradient(#ffffff80 0 24px,#a8baca 24px 25px); }
</style>
