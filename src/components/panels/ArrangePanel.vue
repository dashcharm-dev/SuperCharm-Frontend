<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  arrangeAddNote: any;
  arrangeAddSlot: any;
  arrangeAddTrack: any;
  arrangeCopyTrack: any;
  arrangeDeleteTrack: any;
  arrangeInsertTrack: any;
  arrangePanel: any;
  arrangePasteTrack: any;
  arrangeRemoveNote: any;
  arrangeRemoveSlot: any;
  arrangeSelectedTrack: any;
  readFieldInput: any;
  setField: any;
  setSlotColor: any;
  t: any;
}
defineProps<Props>();
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
      <div class="tool-editor-content">
        <div class="panel-toolbar">
          <button type="button" @click="arrangeAddTrack">{{ t('tool.arrangeNew') }}</button>
          <button type="button" @click="arrangeCopyTrack">{{ t('tool.copy') }}</button>
          <button type="button" @click="arrangePasteTrack">{{ t('tool.paste') }}</button>
          <button type="button" :disabled="!arrangeSelectedTrack" @click="arrangeDeleteTrack">
            {{ t('tool.delete') }}
          </button>
          <button type="button" @click="arrangeInsertTrack">{{ t('tool.insert') }}</button>
        </div>
        <div class="arrange-layout">
          <div class="arrange-list">
            <div
              v-for="(track, trackIndex) in arrangePanel.tracks"
              :key="trackIndex"
              class="arrange-list-item"
              :class="{ selected: trackIndex === arrangePanel.selected }"
              @click="arrangePanel.selected = trackIndex"
            >
              <span :style="{ color: track.color }">●</span> {{ track.name }}
            </div>
          </div>
          <div v-if="arrangeSelectedTrack" class="arrange-detail">
            <div class="form-row">
              <span class="form-label">{{ t('tool.name') }}</span>
              <input
                type="text"
                :value="arrangeSelectedTrack.name"
                @input="setField(arrangeSelectedTrack, 'name', readFieldInput($event, 'text'))"
              />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.comment') }}</span>
              <input
                type="text"
                class="wide-input"
                :value="arrangeSelectedTrack.note"
                @input="setField(arrangeSelectedTrack, 'note', readFieldInput($event, 'text'))"
              />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.color') }}</span>
              <input
                type="text"
                :value="arrangeSelectedTrack.color"
                @input="setField(arrangeSelectedTrack, 'color', readFieldInput($event, 'text'))"
              />
              <span class="form-label">{{ t('tool.type') }}</span>
              <select
                :value="arrangeSelectedTrack.typeName"
                @change="setField(arrangeSelectedTrack, 'typeName', readFieldInput($event, 'text'))"
              >
                <option value="">{{ t('tool.arrangeTypeLong') }}</option>
                <option value="echo">{{ t('tool.arrangeTypeEcho') }}</option>
                <option value="start_sing">{{ t('tool.arrangeTypeStart') }}</option>
                <option value="climax">{{ t('tool.arrangeTypeClimax') }}</option>
                <option value="beat">{{ t('tool.arrangeTypeBeat') }}</option>
                <option value="user_defined">{{ t('tool.arrangeTypeCustom') }}</option>
              </select>
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.align') }}</span>
              <label>
                <input
                  type="radio"
                  :checked="arrangeSelectedTrack.align === 'left'"
                  @change="setField(arrangeSelectedTrack, 'align', 'left')"
                />
                {{ t('tool.arrangeAlignLeft') }}
              </label>
              <label>
                <input
                  type="radio"
                  :checked="arrangeSelectedTrack.align === 'right'"
                  @change="setField(arrangeSelectedTrack, 'align', 'right')"
                />
                {{ t('tool.arrangeAlignRight') }}
              </label>
              <span class="form-label">{{ t('tool.volume') }}</span>
              <input
                type="range"
                min="0"
                max="2"
                step="0.01"
                data-default="1"
                :value="arrangeSelectedTrack.userDefine.volume"
                @input="
                  setField(
                    arrangeSelectedTrack.userDefine,
                    'volume',
                    readFieldInput($event, 'number'),
                  )
                "
              />
              <span>{{ arrangeSelectedTrack.userDefine.volume.toFixed(2) }}</span>
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.auto') }}</span>
              <select
                :value="arrangeSelectedTrack.musicSheetType"
                @change="setField(arrangeSelectedTrack, 'musicSheetType', readFieldInput($event, 'text'))"
              >
                <option value="user_edit">{{ t('tool.autoCustom') }}</option>
                <option value="DBugEchoLastBeat">{{ t('tool.autoLastBeat') }}</option>
                <option value="echo_count_half_quarter">{{ t('tool.autoEchoHalf') }}</option>
                <option value="echo_count_2">{{ t('tool.autoEcho2') }}</option>
                <option value="echo_count_3">{{ t('tool.autoEcho3') }}</option>
                <option value="echo_count_4">{{ t('tool.autoEcho4') }}</option>
                <option value="dRepeatLastBeat">{{ t('tool.autoLongLast') }}</option>
                <option value="long_duration_count_half_quarter">{{ t('tool.autoLongHalf') }}</option>
                <option value="long_duration_count_2">{{ t('tool.autoLong2') }}</option>
                <option value="long_duration_count_3">{{ t('tool.autoLong3') }}</option>
                <option value="long_duration_count_4">{{ t('tool.autoLong4') }}</option>
                <option value="musica_before_climax_auto_generate">{{ t('tool.autoClimax') }}</option>
              </select>
            </div>
            <div class="form-row">
              <span class="form-label">{{ t('tool.slots') }}</span>
              <button type="button" @click="arrangeAddSlot">{{ t('tool.add') }}</button>
              <button type="button" @click="arrangeRemoveSlot">{{ t('tool.remove') }}</button>
              <span
                v-for="(slot, slotIndex) in arrangeSelectedTrack.userDefine.slots"
                :key="slotIndex"
                class="slot-item"
              >
                <input
                  type="text"
                  class="tiny-input"
                  :value="slot.instrumentId"
                  @input="setField(slot, 'instrumentId', readFieldInput($event, 'text'))"
                />
                <input
                  type="color"
                  :value="`rgb(${slot.red},${slot.green},${slot.blue})`"
                  @input="setSlotColor(slot, $event)"
                />
              </span>
            </div>
            <div class="form-row notes-header">
              <span class="form-label">{{ t('tool.notes') }}</span>
              <button type="button" @click="arrangeAddNote">{{ t('tool.add') }}</button>
            </div>
            <table class="legacy-table">
              <thead>
                <tr>
                  <th>{{ t('tool.instrument') }}</th>
                  <th>{{ t('tool.pitch') }}</th>
                  <th>{{ t('tool.start') }}</th>
                  <th>{{ t('tool.duration') }}</th>
                  <th>{{ t('tool.strength') }}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(note, noteIndex) in arrangeSelectedTrack.userDefine.notes" :key="noteIndex">
                  <td>
                    <input
                      type="number"
                      :value="note.instrumentIndex"
                      @input="setField(note, 'instrumentIndex', readFieldInput($event, 'number'))"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      :value="note.pitch"
                      @input="setField(note, 'pitch', readFieldInput($event, 'number'))"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="0.125"
                      :value="note.startTimeKey"
                      @input="setField(note, 'startTimeKey', readFieldInput($event, 'number'))"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="0.125"
                      :value="note.duration"
                      @input="setField(note, 'duration', readFieldInput($event, 'number'))"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="0.1"
                      :value="note.strength"
                      @input="setField(note, 'strength', readFieldInput($event, 'number'))"
                    />
                  </td>
                  <td><button type="button" @click="arrangeRemoveNote(noteIndex)">×</button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
</template>
