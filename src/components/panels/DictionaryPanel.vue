<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import { computed } from 'vue';

interface Props {
  dictionaryLanguage: any;
  dictionaryPreview: any;
  dictionaryText: any;
  setDictionaryLanguage: any;
  setDictionaryText: any;
  t: any;
}
const props = defineProps<Props>();

const dictionaryLanguageModel = computed({
  get: () => props.dictionaryLanguage,
  set: value => props.setDictionaryLanguage(value),
});
const dictionaryTextModel = computed({
  get: () => props.dictionaryText,
  set: value => props.setDictionaryText(value),
});
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
      <div class="tool-editor-content dictionary-panel">
        <div class="dictionary-languages">
          <span>{{ t('tool.language') }}</span>
          <label><input v-model="dictionaryLanguageModel" type="radio" value="chinese" />{{ t('tool.dictChinese') }}</label>
          <label><input v-model="dictionaryLanguageModel" type="radio" value="english" />{{ t('tool.dictEnglish') }}</label>
          <label><input v-model="dictionaryLanguageModel" type="radio" value="japanese" />{{ t('tool.dictJapanese') }}</label>
          <label><input v-model="dictionaryLanguageModel" type="radio" value="cantonese" />{{ t('tool.dictCantonese') }}</label>
        </div>
        <label class="dictionary-query">
          {{ t('tool.pronunciationPreview') }}
          <input v-model="dictionaryTextModel" :placeholder="t('editor.lyricPlaceholder')" />
        </label>
        <div class="dictionary-result" aria-live="polite">
          <span v-for="(part, index) in dictionaryPreview" :key="index" :title="part.origin">
            <b>{{ part.display }}</b>
            <small>{{ part.rest ? '—' : part.native }}</small>
          </span>
          <span v-if="dictionaryText.trim() && !dictionaryPreview.length">{{ t('tool.noPronunciation') }}</span>
        </div>
        <div v-if="dictionaryLanguage === 'chinese'" class="dictionary-help">
          <p>{{ t('tool.dictChineseHelp1') }}</p>
          <p>{{ t('tool.dictChineseHelp2') }}</p>
          <p>{{ t('tool.dictChineseHelp3') }}</p>
          <p>{{ t('tool.dictChineseHelp4') }}</p>
          <p>{{ t('tool.dictChineseHelp5') }}</p>
        </div>
        <div v-else-if="dictionaryLanguage === 'english'" class="dictionary-help">
          <p>{{ t('tool.dictEnglishHelp1') }}</p>
          <p>{{ t('tool.dictEnglishHelp2') }}</p>
          <p>{{ t('tool.dictEnglishHelp3') }}</p>
        </div>
        <div v-else-if="dictionaryLanguage === 'japanese'" class="dictionary-help">
          <p>{{ t('tool.dictJapaneseHelp1') }}</p>
          <p>{{ t('tool.dictJapaneseHelp2') }}</p>
          <p>{{ t('tool.dictJapaneseHelp3') }}</p>
          <p>{{ t('tool.dictJapaneseHelp4') }}</p>
        </div>
        <div v-else class="dictionary-help">
          <p>{{ t('tool.dictCantoneseHelp1') }}</p>
          <p>{{ t('tool.dictCantoneseHelp2') }}</p>
          <p>{{ t('tool.dictCantoneseHelp3') }}</p>
        </div>
      </div>
</template>
