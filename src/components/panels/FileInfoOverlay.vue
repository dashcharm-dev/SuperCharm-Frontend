<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import { computed } from 'vue';

interface Props {
  closeFileInfo: any;
  fileAuthor: any;
  fileDescription: any;
  fileInfoOpen: any;
  fileOrganization: any;
  setFileAuthor: any;
  setFileDescription: any;
  setFileOrganization: any;
  t: any;
}
const props = defineProps<Props>();

const fileAuthorModel = computed({
  get: () => props.fileAuthor,
  set: value => props.setFileAuthor(value),
});
const fileOrganizationModel = computed({
  get: () => props.fileOrganization,
  set: value => props.setFileOrganization(value),
});
const fileDescriptionModel = computed({
  get: () => props.fileDescription,
  set: value => props.setFileDescription(value),
});
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
    <div v-if="fileInfoOpen" class="file-info-overlay">
      <img class="file-info-bg" src="/_589.jpg" alt="" />
      <div class="file-info-top">
        <label class="file-info-back" :title="t('fileInfo.back')" @click="closeFileInfo">
          <img src="/_735.png" alt="" /><br />
          <span>{{ t('fileInfo.back') }}</span>
        </label>
      </div>
      <div class="file-info-content">
        <div class="file-info-title">{{ t('fileInfo.title') }}</div>
        <br />
        <div>{{ t('fileInfo.author') }}</div>
        <input v-model="fileAuthorModel" type="text" :placeholder="t('fileInfo.authorPlaceholder')" />
        <br />
        <div>{{ t('fileInfo.organization') }}</div>
        <input v-model="fileOrganizationModel" type="text" :placeholder="t('fileInfo.orgPlaceholder')" />
        <br />
        <div>{{ t('fileInfo.description') }}</div>
      </div>
      <div class="file-info-textarea-wrap">
        <textarea
          v-model="fileDescriptionModel"
          class="file-info-textarea"
          :placeholder="t('fileInfo.descPlaceholder')"
        ></textarea>
      </div>
    </div>
</template>
