<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import ComposeSteps from '../../ComposeSteps.vue';
import CurvePlot from '../../CurvePlot.vue';

interface Props {
  autoComposeEyeAdd: any;
  autoComposeEyeDelete: any;
  autoComposeEyeThumbs: any;
  autoComposeEyes: any;
  autoComposePanelState: any;
  autoComposePotentialAdd: any;
  autoComposePotentialDelete: any;
  autoComposePotentials: any;
  autoComposeSegmentAdd: any;
  autoComposeSegmentDelete: any;
  autoComposeSelectedPotential: any;
  autoComposeSelectedSegments: any;
  busy: any;
  composeMenu: any;
  converting: any;
  defaultEyeNames: any;
  duplicateEye: any;
  readFieldInput: any;
  renameEye: any;
  selectComposeStep: any;
  setField: any;
  t: any;
}
defineProps<Props>();
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
      <div class="tool-editor-content auto-compose-panel">
        <div v-if="!autoComposePanelState?.tab" class="compose-home">
          <div>{{ t('tool.autoComposeHint') }}</div>
          <div class="compose-menu">
            <button v-for="[step, icon, label] in composeMenu" :key="step" type="button"
              :disabled="step === 'compose' && (busy || converting || !autoComposePanelState?.lines.length)"
              :title="t(label)" @click="selectComposeStep(step)">
              <img :src="'/_311/_' + icon + '.png'" width="64" height="64" alt="" />
              {{ t(label) }}
            </button>
          </div>
          <p>{{ t('tool.composeAdvice') }}<br />{{ t('tool.composeEditor') }}</p>
        </div>
        <ComposeSteps v-else-if="autoComposePanelState.tab !== 'eyes' && autoComposePanelState.tab !== 'potentials'"
          :step="autoComposePanelState.tab" :lines="autoComposePanelState.lines"
          :eyes="autoComposePanelState.eyes" :potentials="autoComposePanelState.potentials" />
        <div v-else-if="autoComposePanelState.tab === 'eyes'" class="eye-page">
          <div>{{ t('tool.eyeIntro') }}</div>
          <section v-for="(eye, i) in autoComposeEyes" :key="i">
            <div class="eye-info">
              <label>{{ t('tool.name') }}<input :disabled="defaultEyeNames.includes(eye.名称)" :value="eye.名称" @change="renameEye(eye,$event)" /></label>
              <label>{{ t('tool.comment') }}<input v-model="eye.注释" :disabled="defaultEyeNames.includes(eye.名称)" /></label>
              <template v-if="i !== autoComposePanelState.selectedEye">
                <svg viewBox="0 0 150 50" width="120" height="40" @click="autoComposePanelState.selectedEye = i">
                  <polyline :points="autoComposeEyeThumbs[i].points" fill="none" stroke="darkgreen" />
                </svg>
                <button type="button" :title="t('tool.autoComposeEditEyes')" @click="autoComposePanelState.selectedEye = i"><img src="/_31.png" alt="" /></button>
                <button type="button" :disabled="defaultEyeNames.includes(eye.名称) || autoComposeEyes.length < 2" :title="t('tool.delete')" @click="autoComposeEyeDelete(i)"><img src="/_21.png" alt="" /></button>
              </template>
            </div>
            <template v-if="i === autoComposePanelState.selectedEye">
              <div v-if="defaultEyeNames.includes(eye.名称)" class="eye-warning">
                <img src="/_602.png" width="32" height="32" alt="" />{{ t('tool.eyeLocked') }}
              </div>
              <CurvePlot :eye="eye" :locked="defaultEyeNames.includes(eye.名称)" />
              <button type="button" @click="duplicateEye(i)">{{ t('tool.copy') }}</button>
              <button type="button" :disabled="defaultEyeNames.includes(eye.名称) || autoComposeEyes.length < 2" @click="autoComposeEyeDelete(i)">{{ t('tool.eyePresetDelete') }}</button>
              <details v-if="!defaultEyeNames.includes(eye.名称)">
                <summary>{{ t('editor.eyeCurveDetail') }}</summary>
            <div
              v-for="(segment, segmentIndex) in autoComposeSelectedSegments"
              :key="segmentIndex"
              class="eye-segment-card"
            >
              <div class="form-row">
                <b>#{{ Number(segmentIndex) + 1 }}</b>
                <button
                  type="button"
                  :disabled="autoComposeSelectedSegments.length <= 1"
                  @click="autoComposeSegmentDelete(segmentIndex)"
                >
                  {{ t('tool.delete') }}
                </button>
              </div>
              <div class="form-row">
                <span class="form-label">{{ t('tool.eyeStart') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['开始']"
                  @input="setField(segment, '开始', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyePeakAt') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['峰的时间']"
                  @input="setField(segment, '峰的时间', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyeEnd') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['结束']"
                  @input="setField(segment, '结束', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyePeak') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['峰值']"
                  @input="setField(segment, '峰值', readFieldInput($event, 'number'))"
                />
              </div>
              <div class="form-row">
                <span class="form-label">{{ t('tool.eyeLeftSharp') }}</span>
                <input
                  type="number"
                  step="0.05"
                  :value="segment['左尖锐']"
                  @input="setField(segment, '左尖锐', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyeRightSharp') }}</span>
                <input
                  type="number"
                  step="0.05"
                  :value="segment['右尖锐']"
                  @input="setField(segment, '右尖锐', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyeStartBase') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['开始基值']"
                  @input="setField(segment, '开始基值', readFieldInput($event, 'number'))"
                />
                <span class="form-label">{{ t('tool.eyeEndBase') }}</span>
                <input
                  type="number"
                  step="0.01"
                  :value="segment['结束基值']"
                  @input="setField(segment, '结束基值', readFieldInput($event, 'number'))"
                />
              </div>
            </div>
            <button type="button" @click="autoComposeSegmentAdd">{{ t('tool.eyeSegmentAdd') }}</button>
              </details>
            </template>
          </section>
          <button type="button" :title="t('tool.eyePresetAdd')" @click="autoComposeEyeAdd"><img src="/_0.png" width="25" height="25" alt="" />{{ t('tool.eyePresetAdd') }}</button>
        </div>
        <template v-else>
          <div>{{ t('tool.forceIntro') }}</div>
          <CurvePlot :potentials="autoComposePotentials" />
          <div class="timbre-layout">
          <div class="arrange-list eye-preset-list">
            <div
              v-for="(curve, curveIndex) in autoComposePotentials"
              :key="curveIndex"
              class="eye-preset-item"
              :class="{ selected: curveIndex === autoComposePanelState.selectedPotential }"
              @click="autoComposePanelState.selectedPotential = curveIndex"
            >
              #{{ Number(curveIndex) + 1 }}
            </div>
            <div class="panel-toolbar">
              <button type="button" @click="autoComposePotentialAdd">{{ t('tool.potentialAdd') }}</button>
              <button
                type="button"
                :disabled="autoComposePotentials.length <= 1"
                @click="autoComposePotentialDelete"
              >
                {{ t('tool.potentialDelete') }}
              </button>
            </div>
          </div>
          <div v-if="autoComposeSelectedPotential" class="arrange-detail">
            <div class="form-row">
              <span class="form-label">{{ t('tool.curveStartX') }}</span>
              <input
                type="number"
                step="0.01"
                :value="autoComposeSelectedPotential['m开始x']"
                @input="setField(autoComposeSelectedPotential, 'm开始x', readFieldInput($event, 'number'))"
              />
              <span class="form-label">{{ t('tool.curvePeakX') }}</span>
              <input
                type="number"
                step="0.01"
                :value="autoComposeSelectedPotential['m峰的x']"
                @input="setField(autoComposeSelectedPotential, 'm峰的x', readFieldInput($event, 'number'))"
              />
              <span class="form-label">{{ t('tool.curveEndX') }}</span>
              <input
                type="number"
                step="0.01"
                :value="autoComposeSelectedPotential['m结束x']"
                @input="setField(autoComposeSelectedPotential, 'm结束x', readFieldInput($event, 'number'))"
              />
              <span class="form-label">{{ t('tool.eyePeak') }}</span>
              <input
                type="number"
                step="0.01"
                :value="autoComposeSelectedPotential['m峰值']"
                @input="setField(autoComposeSelectedPotential, 'm峰值', readFieldInput($event, 'number'))"
              />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.eyeLeftSharp') }}</span>
              <input
                type="number"
                step="0.05"
                :value="autoComposeSelectedPotential['m左尖锐']"
                @input="setField(autoComposeSelectedPotential, 'm左尖锐', readFieldInput($event, 'number'))"
              />
              <span class="form-label">{{ t('tool.eyeRightSharp') }}</span>
              <input
                type="number"
                step="0.05"
                :value="autoComposeSelectedPotential['m右尖锐']"
                @input="setField(autoComposeSelectedPotential, 'm右尖锐', readFieldInput($event, 'number'))"
              />
              <label>
                <input
                  type="checkbox"
                  :checked="autoComposeSelectedPotential['m增加'] !== false"
                  @change="setField(autoComposeSelectedPotential, 'm增加', readFieldInput($event, 'bool'))"
                />
                {{ t('tool.eyeIncrease') }}
              </label>
            </div>
          </div>
        </div>
        </template>
      </div>
</template>
