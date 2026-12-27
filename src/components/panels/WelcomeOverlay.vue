<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  dismissWelcome: any;
  t: any;
  welcomeDismissed: any;
  welcomeError: any;
  welcomeErrorMessage: any;
  welcomeProgress: any;
}
defineProps<Props>();
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
    <div v-if="!welcomeDismissed" class="welcome-overlay">
      <img
        class="welcome-bg"
        :src="welcomeError ? '/_12/_13_5.jpg' : '/_12/_13_3.jpg'"
        alt=""
      />
      <div class="welcome-center">
        <span class="welcome-card">
          <div class="welcome-title">
            {{ welcomeError ? t('welcome.errorTitle') : t('welcome.title') }}
          </div>
          <div v-if="!welcomeError" class="welcome-progress">
            <div class="welcome-progress-bg"></div>
            <div class="welcome-progress-track">
              <div class="welcome-progress-fill" :style="{ width: welcomeProgress + '%' }">
                <img src="/_269.png" alt="" />
                <img src="/_268.png" alt="" />
                <img src="/_270.png" alt="" />
              </div>
            </div>
          </div>
          <div class="welcome-message">
            {{ welcomeError ? welcomeErrorMessage : t('welcome.loading') }}
          </div>
          <input
            v-if="welcomeError"
            type="button"
            :value="t('welcome.confirm')"
            @click="dismissWelcome"
          />
        </span>
      </div>
      <div v-if="!welcomeError" class="welcome-copyright">{{ t('welcome.copyright') }}</div>
    </div>
</template>
