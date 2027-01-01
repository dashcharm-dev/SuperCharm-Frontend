<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import { computed } from 'vue';
import type { LocalSinger } from '../../composables/useLocalSingers';
import AvatarControls from '../AvatarControls.vue';
import TimbreGrab from '../../TimbreGrab.vue';
import HarmonicEditor from '../../HarmonicEditor.vue';
import ToneCurves from '../../ToneCurves.vue';

interface Props {
  addTimbre: any;
  addZhaoVoice: any;
  addingZhao: any;
  applyToolPanel: any;
  asDict: any;
  auditionTone: any;
  avatarControls: any;
  bindGrabEditorRef: any;
  bindToneUploadRef: any;
  choosePortrait: any;
  copyTimbre: any;
  deleteTimbre: any;
  diffSettings: any;
  downloadGrabDraft: any;
  exportTone: any;
  finishGrab: any;
  grabDraft: any;
  grabIndex: any;
  hasThicknessVoice: any;
  importTones: any;
  localSingers: any;
  onDiffSettingChange: any;
  pasteTone: any;
  previewBusy: any;
  previewError: any;
  saveGrab: any;
  selectLocalSinger: any;
  selectSuperCharmTimbre: any;
  selectedSinger: any;
  singerId: any;
  startGrab: any;
  stopPreview: any;
  t: any;
  timbrePanel: any;
  timbreSelected: any;
  toneClipboard: any;
  toneUpload: any;
  updateTimbreField: any;
}
const props = defineProps<Props>();

interface GpuDeviceOption {
  id: number;
  name: string;
}
const providerName = computed(() => String(props.diffSettings?.provider ?? 'directml'));
const deviceOptions = computed<GpuDeviceOption[]>(() => {
  const provider = providerName.value;
  if (provider === 'cpu') return [];
  const devices = props.diffSettings?.devices as Record<string, GpuDeviceOption[]> | undefined;
  const list = devices?.[provider] ?? (provider === 'auto' ? devices?.directml : undefined);
  return Array.isArray(list) ? list : [];
});
const maxThreads = computed(() => Math.max(1, Number(props.diffSettings?.cpu_count ?? 8)));
// Older engines expose model filenames but no channel metadata.
const singer = computed<LocalSinger | undefined>(() => props.selectedSinger);
const channels = computed(() => singer.value?.variance_channels);
const canPredict = computed(() => channels.value == null
  ? !!singer.value?.variance : channels.value.length > 0);
const predictEnabled = computed(() => canPredict.value && props.diffSettings.use_variance !== false);
const pitchEnabled = computed(() => !!singer.value?.pitch && props.diffSettings.use_pitch !== false);
const canBoost = computed(() => predictEnabled.value && singer.value?.has_vowels !== false
  && (channels.value == null || channels.value.includes('energy')));
const canLimit = computed(() => !!singer.value?.duration && props.diffSettings.use_duration !== false
  && singer.value.has_onsets !== false);
const channelNames = computed(() => channels.value?.map(key => props.t('tool.channel_' + key)).join(' / '));
const standardPair = computed(() => !channels.value?.length
  || (channels.value.length === 2 && channels.value.includes('energy') && channels.value.includes('breathiness')));
const modelRoles = [
  { key: 'acoustic', label: 'tool.singerAcoustic' },
  { key: 'pitch', label: 'tool.singerPitchModel' },
  { key: 'variance', label: 'tool.singerVarianceModel' },
  { key: 'duration', label: 'tool.singerDurationModel' },
  { key: 'vocoder', label: 'tool.singerVocoder' },
];

interface BankSummary {
  id: number;
  name?: string;
  author?: string;
  folder?: string;
  kind?: string;
}
function hasKind(list: BankSummary[], kind: string) {
  return list.some(s => s.kind === kind);
}
function ofKind(list: BankSummary[], kind: string) {
  return list.filter(s => s.kind === kind);
}
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
      <div class="tool-editor-content">
        <TimbreGrab v-if="grabIndex !== null" :ref="bindGrabEditorRef"
          :source="grabIndex < 0 ? grabDraft : asDict(timbreSelected?.音色)" @save="saveGrab" @download="downloadGrabDraft" @cancel="finishGrab" />
        <AvatarControls v-bind="avatarControls" />
        <div class="tone-tools">
          <button type="button" :title="t('toolbar.tempSaveTitle')" @click="applyToolPanel(false)">
            <img src="/_34.png" width="32" height="32" alt="" /><br />{{ t('toolbar.tempSave') }}
          </button>
        </div>
        <div v-if="previewError" role="alert" class="tone-error">{{ previewError }}</div>
        <div class="timbre-layout">
          <div class="arrange-list timbre-list">
            <div class="timbre-list-group">SuperCharm</div>
            <div
              v-for="(entry, entryIndex) in timbrePanel.list"
              :key="entryIndex"
              class="arrange-list-item"
              :class="{ selected: singerId === -1 && entryIndex === timbrePanel.selected }"
              @click="selectSuperCharmTimbre(entryIndex)"
            >
              {{ entry['名称'] }}
            </div>
            <template v-if="localSingers.length">
              <template v-for="kind in ['classic', 'diffsinger']" :key="'timbre-group-' + kind">
                <template v-if="hasKind(localSingers, kind)">
                  <div class="timbre-list-group">{{ kind === 'classic' ? 'UTAU' : 'DiffSinger' }}</div>
                  <div
                    v-for="bank in ofKind(localSingers, kind)"
                    :key="'timbre-bank-' + bank.id"
                    class="arrange-list-item"
                    :class="{ selected: singerId === bank.id }"
                    :title="bank.author || bank.folder"
                    @click="selectLocalSinger(bank.id)"
                  >
                    {{ bank.name }}
                  </div>
                </template>
              </template>
            </template>
            <div v-if="singerId === -1" class="panel-toolbar">
              <button type="button" @click="copyTimbre">{{ t('tool.timbreCopy') }}</button>
              <button type="button" @click="deleteTimbre">{{ t('tool.timbreDelete') }}</button>
            </div>
          </div>
          <div v-if="singerId !== -1 && selectedSinger" class="arrange-detail singer-detail">
            <h3 class="singer-detail-name">{{ selectedSinger.name }}</h3>
            <table class="singer-detail-table">
              <tbody>
                <tr><th>{{ t('tool.singerEngine') }}</th><td>{{ selectedSinger.kind === 'classic' ? 'UTAU' : 'DiffSinger' }}</td></tr>
                <tr v-if="selectedSinger.author"><th>{{ t('tool.singerAuthor') }}</th><td>{{ selectedSinger.author }}</td></tr>
                <tr><th>{{ t('tool.singerFolder') }}</th><td>{{ selectedSinger.folder }}</td></tr>
                <tr><th>{{ t('tool.singerEncoding') }}</th><td>{{ selectedSinger.encoding }}</td></tr>
                <tr>
                  <th>{{ t('tool.singerEntries') }}</th>
                  <td>{{ selectedSinger.count }}{{ selectedSinger.kind === 'classic' ? ' oto' : ' phones' }}{{ selectedSinger.invalid ? ' · ⚠ ' + selectedSinger.invalid : '' }}</td>
                </tr>
                <tr v-if="selectedSinger.acoustic"><th>{{ t('tool.singerAcoustic') }}</th><td>{{ selectedSinger.acoustic }}</td></tr>
                <tr v-if="selectedSinger.vocoder"><th>{{ t('tool.singerVocoder') }}</th><td>{{ selectedSinger.vocoder }}</td></tr>
                <tr v-if="selectedSinger.duration"><th>{{ t('tool.singerDurationModel') }}</th><td>{{ selectedSinger.duration }}</td></tr>
                <tr v-if="selectedSinger.pitch"><th>{{ t('tool.singerPitchModel') }}</th><td>{{ selectedSinger.pitch }}</td></tr>
                <tr v-if="canPredict"><th>{{ t(standardPair ? 'tool.singerVarianceModel' : 'tool.diffPredictionModel') }}</th><td>{{ selectedSinger.variance }}</td></tr>
                <tr v-if="channelNames"><th>{{ t('tool.diffPredictedParameters') }}</th><td>{{ channelNames }}</td></tr>
              </tbody>
            </table>
            <div v-if="selectedSinger.kind === 'diffsinger'" class="diff-settings">
              <h4 class="diff-settings-title">{{ t('tool.diffSettings') }}</h4>
              <div class="form-row">
                <span class="form-label">{{ t('tool.diffRunner') }}</span>
                <select :value="providerName" @change="onDiffSettingChange('provider', 'text', $event)">
                  <option value="directml">DirectML</option>
                  <option value="cuda">CUDA</option>
                  <option value="cpu">CPU</option>
                  <option v-if="providerName === 'auto'" value="auto">Auto</option>
                </select>
              </div>
              <div class="form-row">
                <span class="form-label">{{ t('tool.diffGpu') }}</span>
                <select :value="Number(diffSettings.device_id ?? 0)"
                  :disabled="providerName === 'cpu' || !deviceOptions.length"
                  @change="onDiffSettingChange('device_id', 'number', $event)">
                  <option v-for="device in deviceOptions" :key="device.id" :value="device.id">[{{ device.id }}] {{ device.name }}</option>
                  <option v-if="!deviceOptions.length" :value="Number(diffSettings.device_id ?? 0)">[{{ diffSettings.device_id ?? 0 }}] GPU {{ diffSettings.device_id ?? 0 }}</option>
                </select>
              </div>
              <div class="form-row">
                <span class="form-label">{{ t('tool.diffRoles') }}</span>
              </div>
              <div v-for="role in modelRoles" :key="role.key" class="form-row">
                <span class="form-label">{{ t(role.key === 'variance' && !standardPair ? 'tool.diffPredictionModel' : role.label) }}</span>
                <select :disabled="role.key === 'variance' ? !canPredict : !selectedSinger[role.key]"
                  :value="String(diffSettings.roles?.[role.key] ?? 'auto')"
                  @change="onDiffSettingChange('roles.' + role.key, 'text', $event)">
                  <option value="auto">Auto</option>
                  <option value="gpu">GPU</option>
                  <option value="cpu">CPU</option>
                  <option value="cuda">CUDA</option>
                  <option value="directml">DirectML</option>
                </select>
              </div>
              <div class="form-row">
                <span class="form-label">{{ t('tool.diffThreads') }}</span>
                <input type="range" min="1" :max="maxThreads" step="1" data-default="6"
                  :value="Math.min(Number(diffSettings.threads ?? 6), maxThreads)"
                  @change="onDiffSettingChange('threads', 'number', $event)" />
                <span class="diff-value">{{ Math.min(Number(diffSettings.threads ?? 6), maxThreads) }}</span>
              </div>
              <div class="form-row">
                <span class="form-label">{{ t('tool.diffDepth') }}</span>
                <input type="range" min="0" max="100" step="5" data-default="100" :value="Math.round(Number(diffSettings.depth ?? 1) * 100)"
                  @change="onDiffSettingChange('depth', 'percent', $event)" />
                <span class="diff-value">{{ Math.round(Number(diffSettings.depth ?? 1) * 100) }}%</span>
              </div>
              <div class="form-row">
                <span class="form-label">{{ t('tool.diffSteps') }}</span>
                <input type="number" min="1" max="100" step="1" :value="Number(diffSettings.steps ?? 12)"
                  @change="onDiffSettingChange('steps', 'number', $event)" />
              </div>
              <div class="form-row" :title="t('tool.diffAuxStepsHint')">
                <label class="form-label" for="pitch-steps">{{ t('tool.diffPitchSteps') }}</label>
                <input id="pitch-steps" type="number" min="0" max="100" step="1"
                  :disabled="!pitchEnabled" :value="Number(diffSettings.pitch_steps ?? 0)"
                  @change="onDiffSettingChange('pitch_steps', 'number', $event)" />
              </div>
              <div class="form-row" :title="t('tool.diffAuxStepsHint')">
                <label class="form-label" for="variance-steps">{{ t(standardPair ? 'tool.diffVarianceSteps' : 'tool.diffPredictionSteps') }}</label>
                <input id="variance-steps" type="number" min="0" max="100" step="1"
                  :disabled="!predictEnabled" :value="Number(diffSettings.variance_steps ?? 0)"
                  @change="onDiffSettingChange('variance_steps', 'number', $event)" />
              </div>
              <div class="form-row">
                <span class="form-label">{{ t('tool.diffPitchStrength') }}</span>
                <input type="range" min="0" max="1" step="0.05" data-default="0.65" :disabled="!pitchEnabled" :value="Number(diffSettings.pitch_strength ?? 0.65)"
                  @change="onDiffSettingChange('pitch_strength', 'number', $event)" />
                <span class="diff-value">{{ Number(diffSettings.pitch_strength ?? 0.65).toFixed(2) }}</span>
              </div>
              <div class="form-row">
                <label>
                  <input type="checkbox" :disabled="!selectedSinger.pitch" :checked="pitchEnabled"
                    @change="onDiffSettingChange('use_pitch', 'bool', $event)" />
                  {{ t('tool.diffUsePitch') }}
                </label>
                <label>
                  <input type="checkbox" :disabled="!canPredict" :checked="predictEnabled"
                    @change="onDiffSettingChange('use_variance', 'bool', $event)" />
                  {{ t(standardPair ? 'tool.diffUseVariance' : 'tool.diffPrediction') }}
                </label>
              </div>
              <div class="form-row">
                <label :title="t('tool.diffStabilizeVowelsHint')">
                  <input type="checkbox" :checked="canBoost && !!diffSettings.stabilize_vowels"
                    :disabled="!canBoost"
                    @change="onDiffSettingChange('stabilize_vowels', 'bool', $event)" />
                  {{ t('tool.diffStabilizeVowels') }}
                </label>
                <label :title="t('tool.diffLimitOnsetsHint')">
                  <input type="checkbox" :checked="canLimit && !!diffSettings.limit_onsets"
                    :disabled="!canLimit"
                    @change="onDiffSettingChange('limit_onsets', 'bool', $event)" />
                  {{ t('tool.diffLimitOnsets') }}
                </label>
              </div>
            </div>
            <p class="singer-detail-hint">{{ t('tool.singerDefaultHint') }}</p>
          </div>
          <div v-else-if="timbreSelected" class="arrange-detail">
            <div class="form-row">
              <label>{{ t('tool.avatar') }}<input type="file" accept="image/*" @change="choosePortrait" /></label>
              <label>{{ t('tool.color') }}<input v-model="timbreSelected.颜色" size="10" /></label>
              <button v-if="timbreSelected.类型 === '攫取'" type="button" @click="startGrab(timbrePanel.selected)">{{ t('tool.extract') }}</button>
              <button type="button" @click="previewBusy ? stopPreview() : auditionTone()">{{ t(previewBusy ? 'toolbar.stop' : 'editor.audition') }}</button>
              <button type="button" @click="exportTone()">{{ t('toolbar.download') }} .dsc.timbre</button>
              <button v-if="timbreSelected.类型 === '攫取'" type="button" @click="exportTone(true)">{{ t('tool.grab') }} .dsc_timbre_grab</button>
            </div>
            <div class="form-row">
              <label>
                <input
                  type="checkbox"
                  :checked="Boolean(timbreSelected['身高自动'])"
                  @change="updateTimbreField('身高自动', $event)"
                />
                {{ t('tool.timbreHeightAuto') }}
              </label>
              <span class="form-label">{{ t('tool.name') }}</span>
              <input
                type="text"
                :value="timbreSelected['名称']"
                @input="updateTimbreField('名称', $event)"
              />
              <span class="form-label">{{ t('tool.comment') }}</span>
              <input
                type="text"
                class="wide-input"
                :value="timbreSelected['注释']"
                @input="updateTimbreField('注释', $event)"
              />
            </div>
            <div class="form-row">
              <label>
                <input
                  type="checkbox"
                  :checked="Boolean(timbreSelected['保留低倍频'])"
                  @change="updateTimbreField('保留低倍频', $event)"
                />
                {{ t('tool.timbrePreserveLow') }}
              </label>
              <label>
                <input
                  type="checkbox"
                  :checked="Boolean(timbreSelected['滤波跟随频率'])"
                  @change="updateTimbreField('滤波跟随频率', $event)"
                />
                {{ t('tool.timbreFilterFollows') }}
              </label>
              <span class="form-label">{{ t('tool.color') }}</span>
              <input
                type="text"
                class="tiny-input"
                :value="timbreSelected['颜色']"
                @input="updateTimbreField('颜色', $event)"
              />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.timbreHeight') }}</span>
              <input
                type="number"
                step="1"
                :value="timbreSelected['身高']"
                @input="updateTimbreField('身高', $event)"
              />
              <span class="form-label">{{ t('tool.timbreFormantWidth') }}</span>
              <input
                type="number"
                step="0.1"
                :value="timbreSelected['共振峰宽度']"
                @input="updateTimbreField('共振峰宽度', $event)"
              />
              <span class="form-label">{{ t('tool.timbreHighOrder') }}</span>
              <input
                type="number"
                step="0.05"
                :value="timbreSelected['高阶共振峰频谱位置']"
                @input="updateTimbreField('高阶共振峰频谱位置', $event)"
              />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.timbreFirstHarmonic') }}</span>
              <input
                type="number"
                step="0.05"
                :value="timbreSelected['第一倍频振幅']"
                @input="updateTimbreField('第一倍频振幅', $event)"
              />
              <span class="form-label">{{ t('tool.timbreSecondHarmonic') }}</span>
              <input
                type="number"
                step="0.05"
                :value="timbreSelected['第二倍频振幅']"
                @input="updateTimbreField('第二倍频振幅', $event)"
              />
            </div>
            <HarmonicEditor v-if="['厚度','攫取'].includes(String(timbreSelected.类型))"
              :key="timbrePanel.selected" :source="asDict(timbreSelected.音色)" :binary="timbreSelected.类型 === '厚度'" />
            <ToneCurves :tone="timbreSelected" />
          </div>
        </div>
        <div v-if="singerId === -1" class="panel-toolbar">
          <button type="button" @click="addTimbre">{{ t('tool.newComputed') }}</button>
          <button type="button" @click="startGrab(-1)">{{ t('tool.newGrab') }}</button>
          <button type="button" :disabled="addingZhao || hasThicknessVoice"
            :title="hasThicknessVoice ? t('tool.oneThickness') : ''" @click="addZhaoVoice">
            {{ t('tool.newZhao') }}
          </button>
          <button type="button" :disabled="!toneClipboard" @click="pasteTone">{{ t('tool.pasteTone') }}</button>
          <input :ref="bindToneUploadRef" type="file" multiple hidden accept=".timbre,.dsc_timbre_grab" @change="importTones" />
          <button type="button" @click="toneUpload?.click()">{{ t('tool.uploadTone') }}</button>
        </div>
      </div>
</template>
