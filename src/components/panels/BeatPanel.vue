<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  beatAddNote: any;
  beatAddPattern: any;
  beatCurrentNotes: any;
  beatCurrentPattern: any;
  beatDeletePattern: any;
  beatExportConfig: any;
  beatImportConfig: any;
  beatInstrumentNames: any;
  beatPanel: any;
  beatPatternList: any;
  beatRemoveNote: any;
  previewBeat: any;
  previewBusy: any;
  previewError: any;
  readFieldInput: any;
  setField: any;
  stopPreview: any;
  t: any;
}
defineProps<Props>();
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
      <div class="tool-editor-content">
        <div class="panel-toolbar">
          <button type="button" @click="beatAddPattern">{{ t('tool.add') }}</button>
          <button type="button" :disabled="beatPatternList.length <= 1" @click="beatDeletePattern">
            {{ t('tool.delete') }}
          </button>
          <select
            :value="beatPanel.selectedPattern"
            @change="beatPanel.selectedPattern = Number(readFieldInput($event, 'number'))"
          >
            <option v-for="(pattern, patternIndex) in beatPatternList" :key="patternIndex" :value="patternIndex">
              {{ pattern['名称'] }}
            </option>
          </select>
          <button type="button" @click="previewBusy ? stopPreview() : previewBeat()">
            {{ t(previewBusy ? 'toolbar.stop' : 'editor.audition') }}
          </button>
          <span v-if="previewError" role="alert" class="tone-error">{{ previewError }}</span>
          <button type="button" @click="beatExportConfig">{{ t('tool.beatExport') }}</button>
          <label class="file-label">
            {{ t('tool.beatImport') }}
            <input type="file" accept=".json" hidden @change="beatImportConfig" />
          </label>
        </div>
        <div v-if="beatCurrentPattern" class="arrange-detail">
          <div class="form-row">
            <span class="form-label">{{ t('tool.name') }}</span>
            <input
              type="text"
              :value="beatCurrentPattern['名称']"
              @input="setField(beatCurrentPattern, '名称', readFieldInput($event, 'text'))"
            />
            <span class="form-label">{{ t('tool.comment') }}</span>
            <input
              type="text"
              class="wide-input"
              :value="beatCurrentPattern['注释']"
              @input="setField(beatCurrentPattern, '注释', readFieldInput($event, 'text'))"
            />
            <span class="form-label">{{ t('tool.color') }}</span>
            <input
              type="text"
              class="tiny-input"
              :value="beatCurrentPattern['颜色']"
              @input="setField(beatCurrentPattern, '颜色', readFieldInput($event, 'text'))"
            />
          </div>
          <div class="form-row">
            <span class="form-label">{{ t('tool.beatIntroLength') }}</span>
            <input
              type="number"
              step="0.25"
              :value="beatCurrentPattern['开始长度']"
              @input="setField(beatCurrentPattern, '开始长度', readFieldInput($event, 'number'))"
            />
            <span class="form-label">{{ t('tool.beatCycleLength') }}</span>
            <input
              type="number"
              step="0.25"
              :value="beatCurrentPattern['周期长度']"
              @input="setField(beatCurrentPattern, '周期长度', readFieldInput($event, 'number'))"
            />
            <span class="form-label">{{ t('tool.beatCycleMode') }}</span>
            <select
              :value="beatCurrentPattern['周期音高循环方式']"
              @change="setField(beatCurrentPattern, '周期音高循环方式', readFieldInput($event, 'text'))"
            >
              <option value="自然段">{{ t('tool.beatParagraph') }}</option>
              <option value="句子">{{ t('tool.beatSentence') }}</option>
              <option value="n个周期">{{ t('tool.beatCycles') }}</option>
            </select>
            <template v-if="beatCurrentPattern['周期音高循环方式'] === 'n个周期'">
              <span class="form-label">{{ t('tool.beatCycleCount') }}</span>
              <select
                :value="beatCurrentPattern['周期音高循环周期数']"
                @change="setField(beatCurrentPattern, '周期音高循环周期数', readFieldInput($event, 'number'))"
              >
                <option v-for="count in 60" :key="count" :value="count">{{ count }}</option>
              </select>
            </template>
          </div>
          <div class="form-row">
            <label>
              <input
                type="radio"
                :checked="beatPanel.selectedSection === 'intro'"
                @change="beatPanel.selectedSection = 'intro'"
              />
              {{ t('tool.beatIntro') }}
            </label>
            <label>
              <input
                type="radio"
                :checked="beatPanel.selectedSection === 'loop'"
                @change="beatPanel.selectedSection = 'loop'"
              />
              {{ t('tool.beatLoop') }}
            </label>
            <button type="button" @click="beatAddNote">{{ t('tool.add') }}</button>
          </div>
          <table class="legacy-table">
            <thead>
              <tr>
                <th>{{ t('tool.instrument') }}</th>
                <th>{{ t('tool.start') }}</th>
                <th>{{ t('tool.duration') }}</th>
                <th>{{ t('tool.pitch') }}</th>
                <th>{{ t('tool.strength') }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(note, noteIndex) in beatCurrentNotes" :key="noteIndex">
                <td>
                  <select
                    :value="note['乐器名称']"
                    @change="setField(note, '乐器名称', readFieldInput($event, 'text'))"
                  >
                    <option v-for="name in beatInstrumentNames" :key="name" :value="name">{{ name }}</option>
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    step="0.125"
                    :value="note['开始时间']"
                    @input="setField(note, '开始时间', readFieldInput($event, 'number'))"
                  />
                </td>
                <td>
                  <input
                    type="number"
                    step="0.125"
                    :value="note['持续时间']"
                    @input="setField(note, '持续时间', readFieldInput($event, 'number'))"
                  />
                </td>
                <td>
                  <input
                    type="number"
                    :value="note['音高']"
                    @input="setField(note, '音高', readFieldInput($event, 'number'))"
                  />
                </td>
                <td>
                  <input
                    type="number"
                    step="0.1"
                    :value="note['力度']"
                    @input="setField(note, '力度', readFieldInput($event, 'number'))"
                  />
                </td>
                <td><button type="button" @click="beatRemoveNote(noteIndex)">×</button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
</template>
