<script setup lang="ts">
import { computed } from 'vue';

interface AvatarStyleState {
  opacity: number;
  whitening: number;
  avatarZoom: number;
  avatarOffsetX: number;
  avatarOffsetY: number;
}

interface Props {
  showAvatar: boolean;
  setShowAvatar: (value: boolean) => void;
  timbrePanel: AvatarStyleState;
  t: (key: string) => string;
  saveTimbreSettings: () => void;
}

const props = defineProps<Props>();

const showAvatarModel = computed({
  get: () => props.showAvatar,
  set: (value: boolean) => {
    props.setShowAvatar(value);
    props.saveTimbreSettings();
  },
});
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
  <div class="avatar-tools" :class="{ disabled: !showAvatar }">
    <div class="avatar-tools-row">
      <label class="avatar-tools-toggle">
        <input v-model="showAvatarModel" type="checkbox" />{{ t('tool.showAvatar') }}
      </label>
      <label class="avatar-tools-field">
        <span>{{ t('tool.timbreOpacity') }}</span>
        <input v-model.number="timbrePanel.opacity" :disabled="!showAvatar" type="range" min=".2" max="1" step=".01" data-default=".6" @change="saveTimbreSettings()" />
        <span class="avatar-tools-value">{{ Math.round(Number(timbrePanel.opacity) * 100) }}%</span>
      </label>
      <label class="avatar-tools-field">
        <span>{{ t('tool.timbreWhitening') }}</span>
        <input v-model.number="timbrePanel.whitening" :disabled="!showAvatar" type="range" min="0" max=".8" step=".01" data-default=".3" @change="saveTimbreSettings()" />
        <span class="avatar-tools-value">{{ Math.round(Number(timbrePanel.whitening) * 100) }}%</span>
      </label>
    </div>
    <div class="avatar-tools-row">
      <label class="avatar-tools-field">
        <span>{{ t('tool.avatarZoom') }}</span>
        <input v-model.number="timbrePanel.avatarZoom" :disabled="!showAvatar" type="range" min="0.5" max="1.5" step="0.01" data-default="1" @change="saveTimbreSettings()" />
        <span class="avatar-tools-value">{{ Math.round(Number(timbrePanel.avatarZoom ?? 1) * 100) }}%</span>
      </label>
      <label class="avatar-tools-field">
        <span>{{ t('tool.avatarOffsetX') }}</span>
        <input v-model.number="timbrePanel.avatarOffsetX" :disabled="!showAvatar" type="range" min="-30" max="30" step="1" data-default="0" @change="saveTimbreSettings()" />
        <span class="avatar-tools-value">{{ Math.round(Number(timbrePanel.avatarOffsetX ?? 0)) }}vw</span>
      </label>
      <label class="avatar-tools-field">
        <span>{{ t('tool.avatarOffsetY') }}</span>
        <input v-model.number="timbrePanel.avatarOffsetY" :disabled="!showAvatar" type="range" min="-30" max="30" step="1" data-default="0" @change="saveTimbreSettings()" />
        <span class="avatar-tools-value">{{ Math.round(Number(timbrePanel.avatarOffsetY ?? 0)) }}vw</span>
      </label>
    </div>
  </div>
</template>
