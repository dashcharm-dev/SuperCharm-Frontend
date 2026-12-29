<script setup lang="ts">
// Subscribe to frame-by-frame progress here, leaving the full lyric list stable.
defineProps<{ index: number; lead: boolean; progress: (index: number) => number }>();
</script>

<template>
  <img :src="lead ? '/_798.png' : '/_799.png'" :class="lead ? 'row-play-arrow' : 'row-play-underline'"
    :style="{ left: progress(index) * 100 + '%' }" alt="" />
</template>
