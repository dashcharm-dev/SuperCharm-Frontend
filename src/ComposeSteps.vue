<script setup lang="ts">
import { computed } from 'vue';
import { t } from './i18n';
import {
  beatModes, middleModes, endingModes, composeTargets, composePotential,
  getEyePresets, getPotentialPresets, type ComposeLine,
} from './core/autocompose';

const props = defineProps<{
  step: string;
  lines: ComposeLine[];
  eyes: unknown[];
  potentials: unknown[];
}>();
const eyes = computed(() => getEyePresets({ 谱曲: { 眼睛: props.eyes } }));
const curves = computed(() => getPotentialPresets({ 谱曲: { 整体势: props.potentials } }));
const chart = computed(() => Array.from({ length: 201 }, (_, i) =>
  [i * 3, 50 - 46 * composePotential(curves.value, i / 200)].join(',')).join(' '));
const longest = computed(() => Math.max(1, ...props.lines.map(line => line.notes.length)));
const details = computed(() => props.lines.map(line => {
  const eye = eyes.value.find(item => item.name === line.auto.眼睛曲线名称) ?? eyes.value[0];
  const targets = composeTargets(eye, line.notes.map(note => note.auto));
  let start = 0;
  const beats = line.notes.flatMap((note, i) => {
    if (!note.auto.节拍结束 && i < line.notes.length - 1) return [];
    const beat = { note, count: i + 1 - start, text: line.notes.slice(start, i + 1).map(n => n.text).join('') };
    start = i + 1;
    return [beat];
  });
  return { line, targets, beats };
}));

function toggleBoundary(line: ComposeLine, index: number) {
  const note = line.notes[index];
  // Splitting or joining changes both adjacent beats and invalidates their patterns.
  const next = line.notes.find((item, i) => i > index && item.auto.节拍结束) ?? line.notes.at(-1);
  if (next) next.auto.节拍方式 = '';
  note.auto.节拍方式 = '';
  note.auto.节拍结束 = !note.auto.节拍结束;
}

function distribute() {
  props.lines.forEach((line, i) => {
    line.auto.句子在整体势的时间点 = props.lines.length === 1 ? 0.5 : i / (props.lines.length - 1);
  });
}
</script>

<template>
  <p v-if="!lines.length">{{ t('editor.lyricPlaceholder') }}</p>
  <template v-else>
    <div v-if="step === 'lengths' || step === 'mapping'" class="chart">
      <svg viewBox="0 0 600 100" width="600" height="100">
        <path d="M0 50H600" stroke="#999" />
        <polyline :points="chart" fill="none" stroke="#00668c" stroke-width="2" />
        <circle v-for="{ line } in details" :key="line.index"
          :cx="600 * line.auto.句子在整体势的时间点"
          :cy="50 - 46 * composePotential(curves, line.auto.句子在整体势的时间点)"
          r="3" fill="#c43b24"><title>{{ line.text }}</title></circle>
      </svg>
      <button v-if="step === 'mapping'" type="button" @click="distribute">{{ t('tool.distribute') }}</button>
    </div>
    <p v-if="step === 'beats'">{{ t('tool.beatHelp') }}</p>
    <p v-if="step === 'pauses' || step === 'middle'">{{ t('tool.eyeHelp') }}</p>
    <div v-for="{ line, targets, beats } in details" :key="line.index" class="sentence"
      :class="{ paragraph: line.auto.自然段开始 }">
      <span>{{ line.index + 1 }}. {{ line.text }}</span>
      <label v-if="step === 'paragraphs'">
        <input v-model="line.auto.自然段开始" type="checkbox" />{{ t('tool.paragraphStart') }}
      </label>
      <div v-else-if="step === 'lengths'">
        <meter :value="line.notes.length" :max="longest" /> {{ line.notes.length }}
      </div>
      <label v-else-if="step === 'mapping'">
        <input v-model.number="line.auto.句子在整体势的时间点" type="range" min="0" max="1" step="0.001" data-default="0" />
        {{ Math.round(line.auto.句子在整体势的时间点 * 1000) / 10 }}%
      </label>
      <div v-else-if="step === 'pauses' || step === 'middle'">
        <select v-model="line.auto.眼睛曲线名称" :aria-label="t('editor.eyeCurve')">
          <option value="">— {{ eyes[0].name }}</option>
          <option v-for="(eye, index) in eyes" :key="index" :value="eye.name">{{ eye.name }}</option>
        </select>
        <label v-for="(note, i) in line.notes" :key="note.position">
          {{ note.text }}
          <input v-if="step === 'pauses' && targets.pauses.includes(i)"
            v-model="note.auto.眼睛之间停顿" type="checkbox" />
          <select v-if="step === 'middle' && targets.peaks.includes(i)" v-model="note.auto.句子中间特色">
            <option value="">—</option>
            <option v-for="mode in middleModes" :key="mode">{{ mode }}</option>
          </select>
        </label>
      </div>
      <div v-else-if="step === 'beats'">
        <button v-for="(note, i) in line.notes" :key="note.position" type="button"
          :disabled="i === line.notes.length - 1" :class="{ boundary: note.auto.节拍结束 }"
          :title="t(note.auto.节拍结束 ? 'editor.beatMerge' : 'editor.beatSplit')"
          @click="toggleBoundary(line, i)">
{{ note.text }}
</button>
        <label v-for="beat in beats" :key="beat.note.position">
          <template v-if="beat.count === 2 || beat.note.auto.节拍方式">
            {{ beat.text }}
            <select v-model="beat.note.auto.节拍方式">
              <option value="">—</option>
              <option v-for="mode in beatModes" :key="mode" :disabled="beat.count !== 2">{{ mode }}</option>
            </select>
          </template>
        </label>
      </div>
      <select v-else-if="step === 'ending'" v-model="line.auto.滑音方式" :aria-label="line.text">
        <option value="">—</option>
        <option v-for="mode in endingModes" :key="mode">{{ mode }}</option>
      </select>
    </div>
  </template>
</template>

<style scoped>
.sentence { display: grid; grid-template-columns: minmax(8em, 30%) 1fr; gap: 1em; padding: 9px; border-bottom: 1px solid #0002; overflow-wrap: anywhere; align-items: center; }
.paragraph { border-top: 2px solid #788fa8; }
.chart { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; position: sticky; top: 0; background: #edf2f7; z-index: 1; }
.chart svg, input[type=range], meter { width: min(600px, 75%); }
select { max-width: min(100%, 32em); }
label { margin-inline: 4px; }
.boundary { margin-right: 12px; background: #bedcf8; }
</style>
