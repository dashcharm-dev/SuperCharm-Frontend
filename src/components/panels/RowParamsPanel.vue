<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  activeRow: any;
  activeRowConverted: any;
  activeRowPlaying: any;
  activeRowWaiting: any;
  auditionInstrument: any;
  beatMode: any;
  cancelSynthesis: any;
  changeInstrument: any;
  changeRowSetting: any;
  convertRow: any;
  enlargeSlider: any;
  instrumentOptions: any;
  instrumentSlots: any;
  localSingers: any;
  onSliderTap: any;
  onTimbreSlotChange: any;
  roleSelectValue: any;
  rowBeatNames: any;
  rowSettings: any;
  t: any;
  timbreNameOptions: any;
  toggleActiveRowPlay: any;
}
defineProps<Props>();

interface BankSummary {
  id: number;
  name?: string;
  kind?: string;
}
function ofKind(list: BankSummary[], kind: string) {
  return list.filter(s => s.kind === kind);
}
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
        <div v-if="activeRow" class="row-params" @pointerup="onSliderTap" @dblclick="enlargeSlider">
          <span class="row-params-col convert-col">
            <span
              v-if="activeRowConverted"
              class="row-params-action"
              :title="t('editor.playRow')"
              @click="toggleActiveRowPlay"
            >
              <img :src="activeRowPlaying ? '/_298.png' : '/_480.png'" alt="" /><br />
              <span>{{ activeRowPlaying ? t('toolbar.stop') : t('toolbar.play') }}</span>
            </span>
            <span
              v-else-if="activeRowWaiting"
              class="row-params-action"
              :title="t('editor.waitingSynthesis')"
              @click.stop="cancelSynthesis"
            >
              <img src="/_607.png" alt="" /><br />
              <span>{{ t('editor.waitingConvert') }}</span>
            </span>
            <span v-else class="row-params-action" @click="convertRow(activeRow)">
              <img src="/_488.png" alt="" /><br />
              <span>{{ t('editor.convertRow') }}</span>
            </span>
          </span>

          <span class="row-params-col key-col">
            <label class="param-line">
              <input type="checkbox" checked /> {{ t('editor.auto') }}
            </label>
            <select class="retro-select key-select" :value="rowSettings.调号 ?? 60" :disabled="!!rowSettings.调号自动" @change="changeRowSetting('调号',$event)">
              <option v-for="n in 48" :key="n" :value="84-n">∮ 1={{ ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][(84-n)%12] }}{{ Math.floor((84-n)/12)-1 }}</option>
            </select>
            <span class="param-line">
              <span>{{ t('editor.keySignature') }}</span>
              <img src="/_308.png" class="copy-all" @click="changeRowSetting('调号')" :title="t('editor.copyToAll')" alt="" />
            </span>
          </span>

          <span class="row-params-col bpm-col">
            <span class="bpm-value">{{ Math.round(activeRow.bpm) }}</span>
            <input
              class="retro-range"
              type="range"
              min="40"
              max="200"
              data-default="88"
              :value="Math.round(activeRow.bpm > 130 ? (activeRow.bpm + 130)/2 : activeRow.bpm)" @change="changeRowSetting('每分钟拍数',$event)"
            /><br />
            <span class="param-line">
              <span>{{ t('editor.beatsPerMinute') }}</span>
              <img src="/_308.png" class="copy-all" @click="changeRowSetting('每分钟拍数')" :title="t('editor.copyToAll')" alt="" />
            </span>
          </span>

          <span v-if="activeRow.pureMusic" class="row-params-col instrument-col">
            <span class="param-label">{{ t('editor.pureMusicInstrument') }}</span><br />
            <span class="param-line">
              <select class="retro-select instrument-select" :value="instrumentSlots[0]" @change="changeInstrument(0,$event)">
                <option v-for="item in instrumentOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
              </select>
              <button class="param-action" @click="auditionInstrument(instrumentSlots[0])">{{ t('editor.audition') }}</button>
            </span>
          </span>

          <span class="row-params-col volumes-col">
            <span class="volume-line">
              <span>{{ activeRow.pureMusic ? t('editor.mainMelodyVolume') : t('editor.vocalVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['声乐曲音量'] ?? 0.84)" data-default="0.84" @change="changeRowSetting('声乐曲音量',$event)" />
              <span>{{ t('editor.beatMelodyVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['打节拍旋律音量'] ?? 0.8)" data-default="0.8" @change="changeRowSetting('打节拍旋律音量',$event)" />
            </span>
            <span class="volume-line">
              <span>{{ t('editor.arrangeVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['编曲修饰音量'] ?? 0.8)" data-default="0.8" @change="changeRowSetting('编曲修饰音量',$event)" />
              <span>{{ t('editor.beatDrumVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['打节拍鼓音量'] ?? 0.8)" data-default="0.8" @change="changeRowSetting('打节拍鼓音量',$event)" />
            </span>
          </span>

          <span class="row-params-col toggles-col">
            <label class="param-toggle">
              <input type="checkbox" :checked="!!rowSettings['说唱']" @change="changeRowSetting('说唱',$event)" />
              <span>{{ t('editor.rap') }}</span>
            </label>
            <label class="param-toggle">
              <input type="checkbox" :checked="!!rowSettings['纯音乐']" @change="changeRowSetting('纯音乐',$event)" />
              <span>{{ t('editor.pureMusicLabel') }}</span>
            </label>
            <label class="param-toggle">
              <input type="checkbox" :checked="!!rowSettings['纯朗读']" @change="changeRowSetting('纯朗读',$event)" />
              <span>{{ t('editor.pureReading') }}</span>
            </label>
          </span>

          <span v-if="activeRow.pureMusic || beatMode" class="row-params-col beat-col">
            <span class="param-line">
              <span>{{ t('editor.beatMethod') }}</span>
              <select class="retro-select beat-method-select" :value="activeRow.beatMethod || rowBeatNames.find(Boolean)" @change="changeRowSetting('打节拍配置名称',$event)">
                <option v-for="name in rowBeatNames" :key="name" :value="name">{{ name || '—' }}</option>
              </select>
            </span>
            <span class="param-line">
              <span>{{ t('editor.beatLink') }}</span>
              <select class="retro-select beat-link-select" :value="activeRow.beatLink || '自动'" @change="changeRowSetting('打节拍衔接',$event)">
                <option value="自动">{{ t('editor.auto') }}</option>
                <option value="重新开始">{{ t('editor.beatRestart') }}</option>
                <option value="继续上一行">{{ t('editor.beatContinue') }}</option>
              </select>
            </span>
            <span class="param-label">{{ t('editor.beatSection') }}</span>
          </span>

          <span v-if="!activeRow.pureMusic" class="row-params-col vocal-col">
            <span class="param-line">
              <span>{{ t('editor.role') }}</span>
              <select class="retro-select role-select" :value="roleSelectValue" @change="onTimbreSlotChange(0,$event)">
                <option v-for="name in timbreNameOptions" :key="'tone-' + name" :value="name">{{ name }}</option>
                <template v-if="localSingers.length">
                  <optgroup v-for="kind in ['classic', 'diffsinger']" :key="'role-' + kind" :label="kind === 'classic' ? 'UTAU' : 'DiffSinger'">
                    <option v-for="bank in ofKind(localSingers, kind)" :key="'role-bank-' + bank.id" :value="'local:' + bank.id">{{ bank.name }}</option>
                  </optgroup>
                </template>
              </select>
              <img src="/_308.png" class="copy-all" @click="changeRowSetting('角色')" :title="t('editor.copyToAll')" alt="" />
            </span>
            <label class="param-toggle">
              <input type="checkbox" :checked="!!rowSettings['当前音节开始的清擦音放在前面的音节']" @change="changeRowSetting('当前音节开始的清擦音放在前面的音节',$event)" />
              <span>{{ t('editor.consonantAdvance') }}</span>
            </label>
            <span class="param-line">
              <span>{{ t('editor.clearRelativeVolume') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['声乐曲清擦相对音量'] ?? 1)" data-default="1" @change="changeRowSetting('声乐曲清擦相对音量',$event)" />
            </span>
          </span>

          <span class="row-params-col follower-col">
            <label class="param-toggle">
              <input
                type="checkbox"
                :checked="activeRow.followPrevious"
                @change="changeRowSetting('跟随上一行一起播放',$event)"
              />
              <span>{{ t('editor.followPrevious') }}</span>
            </label>
          </span>

          <span class="row-params-col wet-col">
            <span class="param-line">
              <span>{{ activeRow.pureMusic ? t('editor.arrangeWet') : t('editor.vocalFilterWet') }}</span>
              <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings[activeRow.pureMusic ? '编曲修饰被人声滤波干湿比' : '被上面的人声滤波干湿比'] ?? 0.5)" data-default="0.5" @change="changeRowSetting(activeRow.pureMusic ? '编曲修饰被人声滤波干湿比' : '被上面的人声滤波干湿比',$event)" />
            </span>
            <template v-if="activeRow.pureMusic">
              <span class="param-line">
                <span>{{ t('editor.beatMelodyWet') }}</span>
                <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['打节拍旋律被人声滤波干湿比'] ?? 0.5)" data-default="0.5" @change="changeRowSetting('打节拍旋律被人声滤波干湿比',$event)" />
              </span>
              <span class="param-line">
                <span>{{ t('editor.beatDrumWet') }}</span>
                <input class="retro-range" type="range" min="0" max="1" step="0.01" :value="Number(rowSettings['打节拍鼓被人声滤波干湿比'] ?? 0.5)" data-default="0.5" @change="changeRowSetting('打节拍鼓被人声滤波干湿比',$event)" />
              </span>
            </template>
            <template v-else>
              <span class="param-line">
                <span>{{ t('editor.vocalFilterData') }}</span>
                <img src="/_509.png" class="row-filter-icon" alt="" />
              </span>
            </template>
          </span>
        </div>
</template>
