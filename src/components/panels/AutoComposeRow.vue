<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  activeEyePreset: any;
  activeEyeThumbnail: any;
  activeRow: any;
  applyEyeCurveToAllRows: any;
  bindEyeDropdownRefRef: any;
  eyeDropdownOpen: any;
  eyePresets: any;
  eyeThumbnails: any;
  openAutoComposePanel: any;
  rowBeatTokens: any;
  runAutoComposeRow: any;
  selectEyeCurve: any;
  t: any;
  toggleNoteBeatEnd: any;
}
defineProps<Props>();
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
        <div v-if="activeRow && !activeRow.pureMusic" class="auto-compose-row">
          <span
            class="auto-compose-row-btn"
            :title="t('editor.autoComposeRowTitle')"
            @click="runAutoComposeRow"
          >
            <img src="/_724.png" width="32" height="32" alt="" /><br />
            <span>{{ t('toolbar.autoCompose') }}</span>
          </span>&nbsp;&nbsp;&nbsp;&nbsp;
          <span class="beat-config-span" :title="t('editor.beatConfigTip')">
            <span class="beat-tokens-line">
              <template v-for="token in rowBeatTokens" :key="token.key">
                <span
                  v-if="token.kind === 'syllable'"
                  class="beat-syllable"
                  :style="{ backgroundColor: token.background }"
                >{{ token.text }}</span>
                <span
                  v-else
                  class="beat-separator"
                  :class="{ clickable: token.clickable }"
                  :title="token.title"
                  :style="{
                    backgroundColor: token.background,
                    cursor: token.clickable ? 'pointer' : 'default',
                  }"
                  @click="token.clickable && toggleNoteBeatEnd(token.noteIndex ?? 0)"
                >{{ token.text }}</span>
              </template>
            </span>
            <br /><br />
            <span class="beat-caption">{{ t('editor.beat') }}</span>
          </span>&nbsp;&nbsp;&nbsp;&nbsp;
          <span class="eye-curve-col">
            <span class="eye-curve-label-block">
              <span>{{ t('editor.eyeCurve') }}</span><br />
              <img
                src="/_308.png"
                width="16"
                height="16"
                class="eye-icon"
                :title="t('editor.copyToAll')"
                alt=""
                @click="applyEyeCurveToAllRows"
              />
              <img
                src="/_31.png"
                width="16"
                height="16"
                class="eye-icon"
                :title="t('editor.syllableToEyeCurve')"
                alt=""
                @click="openAutoComposePanel"
              />
            </span>
            <span :ref="bindEyeDropdownRefRef" class="eye-dropdown">
              <span class="eye-dropdown-trigger" @click="eyeDropdownOpen = !eyeDropdownOpen">
                <span class="eye-thumb-wrap">
                  <svg
                    v-if="activeEyeThumbnail"
                    width="150"
                    height="50"
                    class="eye-thumbnail"
                    xmlns="http://www.w3.org/2000/svg"
                    version="1.1"
                  >
                    <polyline
                      :points="activeEyeThumbnail.points"
                      fill="none"
                      stroke="rgb(0 50 0)"
                      stroke-width="1"
                    />
                    <circle
                      v-for="(anchor, anchorIndex) in activeEyeThumbnail.anchors"
                      :key="anchorIndex"
                      :cx="anchor.x"
                      :cy="anchor.y"
                      r="3"
                      fill="rgba(180, 20, 0, 0.1)"
                      stroke="rgba(180, 20, 0, 0.6)"
                      stroke-width="1"
                    />
                  </svg>
                  <img src="/_30.png" width="15" height="18" class="eye-dropdown-arrow" alt="" />
                </span>
                <span class="eye-dropdown-name">{{ activeEyePreset?.name ?? '' }}</span>
              </span>
              <div v-if="eyeDropdownOpen" class="eye-dropdown-list">
                <div
                  v-for="(preset, presetIndex) in eyePresets"
                  :key="`${preset.name}-${presetIndex}`"
                  class="eye-dropdown-item"
                  :class="{ selected: preset.name === activeEyePreset?.name }"
                  @click.stop="selectEyeCurve(preset.name)"
                >
                  <svg
                    v-if="eyeThumbnails[preset.name]"
                    width="150"
                    height="50"
                    class="eye-thumbnail"
                    xmlns="http://www.w3.org/2000/svg"
                    version="1.1"
                  >
                    <polyline
                      :points="eyeThumbnails[preset.name].points"
                      fill="none"
                      stroke="rgb(0 50 0)"
                      stroke-width="1"
                    />
                    <circle
                      v-for="(anchor, anchorIndex) in eyeThumbnails[preset.name].anchors"
                      :key="anchorIndex"
                      :cx="anchor.x"
                      :cy="anchor.y"
                      r="3"
                      fill="rgba(180, 20, 0, 0.1)"
                      stroke="rgba(180, 20, 0, 0.6)"
                      stroke-width="1"
                    />
                  </svg>
                  <div>{{ preset.name }}</div>
                </div>
              </div>
            </span>
          </span>&nbsp;&nbsp;
          <span class="auto-compose-detail-link" @click="openAutoComposePanel">
            {{ t('editor.eyeCurveDetail') }}
          </span>
        </div>
</template>
