<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { t } from './i18n';
import { requestHealth } from './bridge/api';

interface PanelState {
  title: string;
  body: string;
}

const BACKGROUND_OPTIONS = [
  { value: 'stretch@_13_1.jpg', label: '抽象1' },
  { value: 'stretch@_13_2.jpg', label: '抽象2' },
  { value: 'stretch@_13_3.jpg', label: '抽象3' },
  { value: 'stretch@_13_4.jpg', label: '抽象4' },
  { value: 'stretch@_13_5.jpg', label: '抽象5' },
  { value: 'contain@_14.png', label: '美女1' },
  { value: 'contain@_15.png', label: '美女2' },
  { value: 'contain@_16.jpg', label: '美女3' },
  { value: 'contain@_17.png', label: '美女4' },
] as const;

const MODE_OPTIONS = [
  { value: 'vocal', label: '声乐曲' },
  { value: 'vocal_with_import', label: '声乐曲和导入全局音频' },
  { value: 'import_global_audio', label: '导入的全局音频' },
  { value: 'instrument', label: '器乐曲' },
  { value: 'beat', label: 'Beat' },
  { value: 'modification', label: '编曲修饰' },
  { value: 'vocal_and_beat', label: '声乐曲和Beat' },
  { value: 'vocal_and_modification', label: '声乐曲和编曲修饰' },
  { value: 'vocal_and_instrument', label: '声乐曲和器乐曲' },
  { value: 'instrument_with_import', label: '声乐曲没有其他都有' },
  { value: 'vocal_instrument_import', label: '声乐曲、器乐曲和导入全局音频' },
] as const;

const TECHNIQUE_ITEMS = [
  { key: 'frequency', icon: '/_806.png', label: '频率' },
  { key: 'amplitude', icon: '/_508.png', label: '强度' },
  { key: 'articulation_amp', icon: '/_428.png', label: '吐字（振幅）' },
  { key: 'articulation_freq', icon: '/_429.png', label: '吐字（频率）' },
  { key: 'trill', icon: '/_808.png', label: '颤音' },
  { key: 'echo', icon: '/_478.png', label: '回音' },
  { key: 'overdrive', icon: '/_734.png', label: '过载' },
] as const;

const panel = ref<PanelState | null>(null);
const background = ref<string>(BACKGROUND_OPTIONS[0].value);
const songTitle = ref('');
const lyric = ref('');
const language = ref('chinese');
const editingLyric = ref(false);
const showDownloadMenu = ref(false);
const mode = ref('vocal');
const backendStatus = ref<'checking' | 'online' | 'offline'>('checking');
const backendDetail = ref('');
const openFileName = ref('');
const lyricInput = ref<HTMLInputElement | null>(null);

const backgroundStyle = computed(() => {
  const [modeName, file] = background.value.split('@');
  if (modeName === 'stretch') {
    return {
      backgroundImage: `url(/_12/${file})`,
      backgroundSize: '100% 100%',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed',
    };
  }
  return {
    backgroundImage: `url(/_12/${file})`,
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed',
  };
});

const overlayColor = computed(() =>
  background.value.startsWith('stretch@') ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.8)',
);

function openPanel(title: string, body = '该功能正在从原版迁移接入。') {
  panel.value = { title, body };
}

function closePanel() {
  panel.value = null;
}

function placeholderAction(title: string) {
  openPanel(t(title));
}

function focusLyric() {
  lyricInput.value?.focus();
}

function insertLyric(text: string) {
  lyric.value += text;
  focusLyric();
}

function onPickFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  openFileName.value = file ? file.name : '';
  if (file) {
    openPanel(
      t('打开本地文件'),
      `${t('已选择：')}${file.name}\n${t('.dsc 工程解析将在 M1 接入。')}`,
    );
  }
  input.value = '';
}

async function checkBackend() {
  backendStatus.value = 'checking';
  const result = await requestHealth();
  backendStatus.value = result.ok ? 'online' : 'offline';
  backendDetail.value = result.detail;
}

onMounted(() => {
  void checkBackend();
});
</script>

<template>
  <div class="legacy-shell" :style="backgroundStyle">
    <div class="background-dim" :style="{ backgroundColor: overlayColor }"></div>

    <div class="toolbar-wrap">
      <div id="_52" class="toolbar">
        <input id="_53" class="hidden-file" type="file" accept=".dsc,.json" @change="onPickFile" />
        <label for="_53" class="tool-item" :title="t('打开本地文件')">
          <img src="/_291.png" alt="" /><br />
          <span>{{ t('上传') }}</span>
        </label>

        <span
          class="tool-item download-wrap"
          @mouseenter="showDownloadMenu = true"
          @mouseleave="showDownloadMenu = false"
        >
          <span :title="t('下载到本地')" @click="showDownloadMenu = !showDownloadMenu">
            <img src="/_292.png" alt="" /><br />
            <span>{{ t('下载') }}</span>
          </span>
          <span v-show="showDownloadMenu" class="download-menu">
            <span class="download-row" @click="placeholderAction('MIDI')">
              <img src="/_293.png" alt="" /><span>{{ t('MIDI') }}</span>
            </span>
            <span class="download-row" @click="placeholderAction('简化版本')">
              <img src="/_295.png" alt="" /><span>{{ t('简化版本') }}</span>
            </span>
            <span class="download-row" @click="placeholderAction('ufdata')">
              <img src="/_286.png" alt="" /><span>{{ t('ufdata') }}</span>
            </span>
            <span class="download-row" @click="placeholderAction('工程文件')">
              <img src="/_294.png" alt="" /><span>{{ t('工程文件') }}</span>
            </span>
            <span class="download-row" @click="placeholderAction('人声滤波器')">
              <img src="/_299.png" alt="" /><span>{{ t('人声滤波器') }}</span>
            </span>
            <span class="download-row" @click="placeholderAction('丝腿吉他')">
              <img src="/_611.png" alt="" /><span>{{ t('丝腿吉他') }}</span>
            </span>
          </span>
        </span>

        <span
          class="tool-item"
          :title="t('播放全部（没有选中）\n播放选择部分（有选中）\n按住Ctrl Alt 或者 Shift 重复上次的播放范围')"
          @click="placeholderAction('播放')"
        >
          <img src="/_480.png" alt="" /><br />
          <span>{{ t('播放') }}</span>
        </span>

        <span class="tool-item" :title="t('导出声乐曲')" @click="placeholderAction('导出')">
          <img src="/_501.png" alt="" /><br />
          <span>{{ t('导出') }}</span>
        </span>

        <span
          v-if="backendStatus === 'offline'"
          class="tool-item"
          :title="`${t('离线中，点击连接')} ${backendDetail}`"
          @click="checkBackend"
        >
          <img src="/_604.png" alt="" /><br />
          <span>{{ t('连接') }}</span>
        </span>
        <span v-else-if="backendStatus === 'checking'" class="tool-item" :title="t('连接中')">
          <img src="/_736.gif" alt="" /><br />
          <span>{{ t('连接中') }}</span>
        </span>
        <span v-else class="tool-item" :title="t('在线，双击重连')" @dblclick="checkBackend">
          <img src="/_479.gif" alt="" /><br />
          <span>{{ t('在线') }}</span>
        </span>

        <span class="tool-item" :title="t('新建')" @click="placeholderAction('新建')">
          <img src="/_33.png" alt="" /><br />
          <span>{{ t('新建') }}</span>
        </span>
        <span
          class="tool-item"
          :title="t('保存在本地，刷新或者下次打开网页时自动打开')"
          @click="placeholderAction('临时保存')"
        >
          <img src="/_34.png" alt="" /><br />
          <span>{{ t('临时保存') }}</span>
        </span>
        <span class="tool-item" :title="t('撤回上一次的操作')" @click="placeholderAction('撤销')">
          <img src="/_577.png" alt="" /><br />
          <span>{{ t('撤销') }}</span>
        </span>
        <span class="tool-item" :title="t('重复操作')" @click="placeholderAction('重做')">
          <img src="/_737.png" alt="" /><br />
          <span>{{ t('重做') }}</span>
        </span>

        <span class="tool-item mode-item">
          <span>{{ t('模式') }}</span><br />
          <select v-model="mode" class="retro-select mode-select">
            <option v-for="opt in MODE_OPTIONS" :key="opt.value" :value="opt.value">
              {{ t(opt.label) }}
            </option>
          </select>
        </span>

        <span
          class="tool-item"
          :title="t('自动谱曲整首歌曲\n会删除现在的歌谱，和纯音乐的行')"
          @click="placeholderAction('自动谱曲')"
        >
          <img src="/_335.png" alt="" /><br />
          <span>{{ t('自动谱曲') }}</span>
        </span>

        <span class="tool-item" :title="t('把所有朗读全部转化为声乐曲')" @click="placeholderAction('全部转化')">
          <img src="/_310.png" alt="" /><br />
          <span>{{ t('全部转化') }}</span>
        </span>
        <span class="tool-item" :title="t('取消所有转化任务')" @click="placeholderAction('取消转化')">
          <img src="/_309.png" alt="" /><br />
          <span>{{ t('取消转化') }}</span>
        </span>
        <span class="tool-item auto-convert" :title="t('编辑后自动转换')">
          <span class="small-note">{{ t('自动') }}</span><br />
          <input type="checkbox" checked />
        </span>

        <span class="tool-item" :title="t('背景音乐编曲')" @click="placeholderAction('编曲设置')">
          <img src="/_332.png" alt="" /><br />
          <span>{{ t('编曲设置') }}</span>
        </span>
        <span class="tool-item" :title="t('音色设置，自定义角色')" @click="placeholderAction('音色设置')">
          <img src="/_781.png" alt="" /><br />
          <span>{{ t('音色设置') }}</span>
        </span>
        <span class="tool-item" :title="t('打节拍设置')" @click="placeholderAction('打节拍设置')">
          <img src="/_525.png" alt="" /><br />
          <span>{{ t('打节拍设置') }}</span>
        </span>
        <span class="tool-item" :title="t('导入全局音频')" @click="placeholderAction('导入音频')">
          <img src="/_490.png" alt="" /><br />
          <span>{{ t('导入音频') }}</span>
        </span>
        <span class="tool-item" :title="t('用户自定词典')" @click="placeholderAction('用户词典')">
          <img src="/_370.png" alt="" /><br />
          <span>{{ t('用户词典') }}</span>
        </span>
        <span class="tool-item" :title="t('文件信息')" @click="placeholderAction('文件信息')">
          <img src="/_585.png" alt="" /><br />
          <span>{{ t('文件信息') }}</span>
        </span>

        <span class="tool-item background-select">
          <span>{{ t('背景图片') }}</span><br />
          <select v-model="background" class="retro-select">
            <option v-for="opt in BACKGROUND_OPTIONS" :key="opt.value" :value="opt.value">
              {{ t(opt.label) }}
            </option>
          </select>
        </span>

        <span class="tool-item" :title="t('帮助')" @click="placeholderAction('帮助')">
          <img src="/_506.png" alt="" /><br />
          <span>{{ t('帮助') }}</span>
        </span>
        <span class="tool-item" :title="t('API')" @click="placeholderAction('API')">
          <img src="/_9.png" alt="" /><br />
          <span>{{ t('API') }}</span>
        </span>
      </div>
    </div>

    <div class="top-spacer"></div>

    <div class="song-title-wrap">
      <input
        v-model="songTitle"
        class="song-title-input"
        :placeholder="t('（请在这里输入歌名）')"
      />
    </div>
    <br />

    <div class="section-spacer"></div>
    <br />

    <div class="lyrics-block">
      <div class="section-label" @click="focusLyric">{{ t('歌词：') }}</div>
      <input
        ref="lyricInput"
        v-model="lyric"
        class="lyric-input"
        :placeholder="t('（请在这里输入歌词）')"
        @focus="editingLyric = true"
        @keydown.enter="editingLyric = false"
        @keydown.esc="editingLyric = false"
      />
      <div v-show="editingLyric" class="lyric-extra">
        <span>{{ t('语言：') }}</span>
        <select v-model="language" class="retro-select">
          <option value="english">{{ t('英语') }}</option>
          <option value="chinese">{{ t('汉语') }}</option>
          <option value="japanese">{{ t('日语') }}</option>
          <option value="cantonese">{{ t('粤语') }}</option>
        </select>
        &nbsp;&nbsp;&nbsp;
        <span class="clickable" @click="insertLyric('⌒')">{{ t('插入连音符号：“⌒”') }}</span>
        &nbsp;&nbsp;&nbsp;
        <span class="clickable" @click="insertLyric(',')">{{ t('插入休止符：“，”') }}</span>
      </div>
      <br /><br />

      <div class="score-head">
        <span class="section-label">{{ t('歌谱：') }}</span>
        <img
          src="/_26.png"
          class="icon-btn"
          :title="t('拷贝歌谱')"
          alt=""
          @click="placeholderAction('拷贝歌谱')"
        />&nbsp;
        <img
          src="/_265.png"
          class="icon-btn"
          :title="t('黏贴歌谱')"
          alt=""
          @click="placeholderAction('黏贴歌谱')"
        />&nbsp;&nbsp;
        <img
          src="/_738.png"
          class="icon-btn"
          :title="t('做标记')"
          alt=""
          @click="placeholderAction('做标记')"
        />&nbsp;
        <img
          src="/_288.png"
          class="icon-btn flip-y"
          :title="t('行注释')"
          alt=""
          @click="placeholderAction('行注释')"
        />&nbsp;
      </div>

      <svg class="ruler-svg" viewBox="0 0 1000 40" xmlns="http://www.w3.org/2000/svg"></svg>
      <span class="legend">
        <span>&nbsp;&nbsp;&nbsp;{{ t('长线=♩') }}&nbsp;</span><br />
        <span>&nbsp;&nbsp;&nbsp;{{ t('长线=1/4 四分音符') }}&nbsp;</span>
      </span>

      <div class="score-area">
        <svg class="score-svg" viewBox="0 0 1000 393" xmlns="http://www.w3.org/2000/svg"></svg>
        <div class="score-hint">
          <div>{{ t('超市唱 SuperCharm') }} · {{ t('编辑器') }}</div>
          <div class="hint-small">{{ t('工程区（.dsc 工程渲染将在 M1 接入）') }}</div>
        </div>
      </div>

      <div class="technique-row">
        <svg class="technique-svg" viewBox="0 0 1000 100" xmlns="http://www.w3.org/2000/svg"></svg>
        <span class="tech-height-label">{{ t('技巧编辑器高度') }}</span>
      </div>

      <div class="technique-toolbar">
        <span class="tech-radio">
          <img src="/_592.png" alt="" />
          <input type="radio" name="technique_view" checked />
          <span>{{ t('显示技巧') }}</span>
        </span>
        <span class="tech-radio">
          <img src="/_593.png" alt="" />
          <input type="radio" name="technique_view" />
          <span>{{ t('显示波形') }}</span>
        </span>
        <span v-for="tech in TECHNIQUE_ITEMS" :key="tech.key" class="technique-item">
          <img :src="tech.icon" alt="" /><br />
          <span>{{ t(tech.label) }}</span>
        </span>
      </div>
    </div>

    <div v-if="panel" class="modal-mask" @click.self="closePanel">
      <div class="modal-window">
        <div class="modal-title">
          <span>{{ panel.title }}</span>
          <button class="modal-close" @click="closePanel">×</button>
        </div>
        <div class="modal-body">{{ panel.body }}</div>
      </div>
    </div>

    <div class="status-corner">
      SuperCharm-Frontend M0 · {{ t('修旧如旧') }}
      <template v-if="openFileName"> · {{ openFileName }}</template>
    </div>
  </div>
</template>

<style scoped>
.legacy-shell {
  position: relative;
  min-height: 100vh;
  width: 100%;
  box-sizing: border-box;
  padding-bottom: 160px;
  background-color: #fff;
}

.background-dim {
  position: fixed;
  inset: 0;
  z-index: -2;
  pointer-events: none;
}

.toolbar-wrap {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  text-align: right;
  z-index: 10000;
  pointer-events: none;
  box-sizing: border-box;
  padding-right: 2px;
}

.toolbar {
  display: inline-block;
  white-space: nowrap;
  border-width: 2px;
  border-style: outset;
  border-radius: 10px;
  backdrop-filter: blur(10px);
  padding: 5px;
  pointer-events: auto;
  background-color: rgba(255, 255, 255, 0.3);
  text-align: left;
}

.hidden-file {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(1px, 1px, 1px, 1px);
}

.tool-item {
  display: inline-block;
  vertical-align: top;
  cursor: pointer;
  text-align: center;
  margin-right: 5px;
  user-select: none;
}

.tool-item img {
  width: 32px;
  height: 32px;
}

.download-wrap {
  position: relative;
}

.download-menu {
  position: absolute;
  top: 52px;
  left: -40px;
  display: inline-block;
  text-align: left;
  background-color: rgba(255, 255, 255, 0.75);
  border-style: outset;
  border-width: 1px;
  padding: 5px;
  z-index: 1000000;
  white-space: nowrap;
}

.download-row {
  display: block;
  cursor: pointer;
  border-top-style: outset;
  border-top-width: 1px;
  border-bottom-style: outset;
  border-bottom-width: 1px;
  padding: 1px 4px;
}

.download-row:hover {
  background-color: aquamarine;
}

.download-row img {
  width: 21px;
  height: 21px;
  vertical-align: middle;
}

.mode-item {
  vertical-align: top;
  min-width: 120px;
}

.mode-select {
  max-width: 150px;
  margin-top: 4px;
}

.retro-select {
  font-size: 12px;
  font-family: inherit;
}

.auto-convert {
  vertical-align: top;
}

.small-note {
  font-size: smaller;
  color: brown;
}

.background-select {
  vertical-align: top;
  text-align: center;
}

.top-spacer {
  display: inline-block;
  height: 69px;
}

.song-title-wrap {
  text-align: center;
}

.song-title-input {
  font-weight: bold;
  font-size: x-large;
  text-align: center;
  width: 100%;
  border: 0;
  background-color: rgb(0 0 0 / 0);
  font-family: inherit;
}

.section-spacer {
  height: 1px;
}

.lyrics-block {
  padding: 0 8px;
}

.section-label {
  font-weight: bold;
  font-size: large;
  cursor: pointer;
  display: inline-block;
}

.lyric-input {
  width: 100%;
  height: 23px;
  font-size: large;
  border: 0;
  background-color: rgb(0 0 0 / 0);
  font-family: inherit;
  box-sizing: border-box;
}

.lyric-extra {
  font-size: 14px;
}

.clickable {
  cursor: pointer;
}

.score-head {
  white-space: nowrap;
}

.icon-btn {
  width: 20px;
  height: 20px;
  cursor: pointer;
  vertical-align: middle;
}

.flip-y {
  transform: rotate(180deg);
}

.ruler-svg {
  width: min(1000px, 100%);
  height: 40px;
  background-color: rgb(0 0 0 / 0.1);
  vertical-align: bottom;
  display: block;
}

.legend {
  background-color: rgb(0 0 0 / 0.1);
  display: inline-block;
  position: relative;
  left: -5px;
  margin-top: -4px;
}

.score-area {
  position: relative;
  width: min(1000px, 100%);
}

.score-svg {
  width: 100%;
  height: 393px;
  background-color: rgb(0 0 255 / 0.03);
  vertical-align: top;
  display: block;
}

.score-hint {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: rgb(0 0 0 / 0.35);
  font-size: 22px;
  pointer-events: none;
  gap: 6px;
}

.hint-small {
  font-size: 14px;
}

.technique-row {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 4px;
  background-color: rgb(100 0 100 / 0.05);
  width: min(1000px, 100%);
}

.technique-svg {
  width: 100%;
  flex: 1;
  height: 100px;
  background-color: rgb(100 0 100 / 0.05);
  display: block;
}

.tech-height-label {
  writing-mode: vertical-rl;
  font-size: small;
  padding: 4px 2px;
  white-space: nowrap;
}

.technique-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  background-color: rgb(100 0 100 / 0.07);
  padding: 6px 4px;
  width: min(1000px, 100%);
  box-sizing: border-box;
}

.tech-radio,
.technique-item {
  display: inline-block;
  text-align: center;
  font-size: 13px;
}

.tech-radio img,
.technique-item img {
  width: 27px;
  height: 27px;
  vertical-align: middle;
}

.technique-item img {
  width: 32px;
  height: 32px;
}

.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 20000000;
  background-color: rgb(0 0 0 / 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-window {
  min-width: 360px;
  max-width: 80vw;
  background-color: rgb(230 230 230 / 0.96);
  border: 2px outset #d8d8d8;
  box-shadow: 2px 2px 8px rgb(0 0 0 / 0.35);
}

.modal-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  background: linear-gradient(90deg, #0a246a, #a6caf0);
  color: #fff;
  font-weight: bold;
  font-size: 14px;
}

.modal-close {
  cursor: pointer;
  border: 1px outset #d8d8d8;
  background: #d4d0c8;
  color: #000;
  width: 22px;
  height: 20px;
  line-height: 16px;
  padding: 0;
}

.modal-body {
  padding: 16px;
  white-space: pre-wrap;
  font-size: 14px;
}

.status-corner {
  position: fixed;
  left: 6px;
  bottom: 4px;
  font-size: 12px;
  color: rgb(0 0 0 / 0.55);
  z-index: 10000;
  pointer-events: none;
}

@media (max-width: 900px) {
  .toolbar {
    white-space: normal;
    max-width: calc(100vw - 8px);
  }

  .top-spacer {
    height: 130px;
  }
}
</style>
