<script setup lang="ts">
import type { RowView } from '../core/rows';
import { t } from '../i18n';
import LyricMarker from './LyricMarker.vue';

defineProps<{
  rows: RowView[];
  start: number;
  active: Set<number>;
  markers: number[];
  progress: (index: number) => number;
  waiting: (row: RowView) => boolean;
  text: (row: RowView) => string;
}>();
defineEmits<{ select: [position: number] }>();
</script>

<template>
  <div class="rows-list">
    <div v-for="(row, idx) in rows" :key="row.index" :data-playback-row="row.index" class="row-line">
      <span class="row-lyric" :class="{ 'row-playing': active.has(row.index) }" @click="$emit('select', start + idx)">
        {{ text(row) }}
        <LyricMarker v-if="markers.includes(row.index)" :index="row.index"
          :lead="markers[0] === row.index" :progress="progress" />
      </span>
      <span v-if="waiting(row)" class="row-waiting" :title="t('editor.waitingSynthesis')" inert>
        <img src="/_607.png" alt="" />
      </span>
      <img src="/_480.png" class="row-speaker" :title="t('editor.playRow')" alt="" inert />
    </div>
  </div>
</template>
