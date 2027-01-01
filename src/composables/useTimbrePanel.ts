import { computed, ref } from 'vue';
import type { ComputedRef, Ref } from 'vue';
import { t } from '../i18n';
import { getActiveSynthesisBackend } from '../core/backends/registry';
import type { BackendPlan } from '../core/backends/types';
import { createDefaultTimbre } from '../core/defaultTimbre';
import { downloadBlob, saveLegacyTextFile } from '../core/download';
import { createBlankProject } from '../core/lyrics';
import { isBand, isDraftBand } from '../core/timbreGrab';
import { createThicknessData, readThickness } from '../core/thickness';
import { asDict, cloneValue, toNumber } from '../core/values';
import type { RowView } from '../core/rows';
import type { usePreviewPlayer } from './usePreviewPlayer';

export interface TimbrePanelState {
  list: Record<string, unknown>[];
  selected: number;
  opacity: number;
  whitening: number;
  avatarZoom: number;
  avatarOffsetX: number;
  avatarOffsetY: number;
}

export interface TimbrePanelDeps {
  timbrePanel: Ref<TimbrePanelState>;
  timbreSelected: ComputedRef<Record<string, unknown> | null>;
  toolPanel: Ref<string | null>;
  rawDataVersion: Ref<number>;
  activeRow: ComputedRef<RowView | null>;
  refreshProjectViews: (selectRawIndex: number) => void;
  rawRowsArray: () => unknown[];
  applyLyricWithG2P: (row: Record<string, unknown>, text: string, lang: string) => void;
  createPlanForProject: (project: Record<string, unknown>) => BackendPlan | null;
  preview: ReturnType<typeof usePreviewPlayer>;
}

export function useTimbrePanel(deps: TimbrePanelDeps) {
  const { timbrePanel, timbreSelected } = deps;
  const { previewBusy, previewError, stopPreview, beginPreview, isPreviewCurrent, playPreviewBlob } = deps.preview;

  const grabIndex = ref<number | null>(null);
  const grabDraft = ref<Record<string, unknown>>({});

  function startGrab(index: number, draft: Record<string, unknown> = {}) {
    grabDraft.value = draft;
    grabIndex.value = index;
  }

  function finishGrab() {
    grabIndex.value = null;
    grabDraft.value = {};
  }

  function downloadGrabDraft(data: Record<string, unknown>) {
    saveLegacyTextFile(t('tool.grab') + '.dsc_timbre_grab', JSON.stringify(data));
  }

  const toneUpload = ref<HTMLInputElement>();
  const toneClipboard = ref<Record<string, unknown> | null>(null);
  const showAvatar = ref(false);

  function restoreAvatarSettings() {
    try {
      const saved = asDict(JSON.parse(localStorage.getItem('supercharm.timbrePreview') ?? '{}'));
      showAvatar.value = Boolean(saved.show);
      timbrePanel.value.opacity = toNumber(saved.opacity, .6);
      timbrePanel.value.whitening = toNumber(saved.whitening, .3);
      timbrePanel.value.avatarZoom = Math.min(1.5, Math.max(.5, toNumber(saved.zoom, 1)));
      timbrePanel.value.avatarOffsetX = Math.min(30, Math.max(-30, toNumber(saved.offsetX, 0)));
      timbrePanel.value.avatarOffsetY = Math.min(30, Math.max(-30, toNumber(saved.offsetY, 0)));
    } catch {
      showAvatar.value = false;
    }
  }

  function saveTimbreSettings() {
    try {
      localStorage.setItem(
        'supercharm.timbrePreview',
        JSON.stringify({
          show: showAvatar.value,
          opacity: timbrePanel.value.opacity,
          whitening: timbrePanel.value.whitening,
          zoom: timbrePanel.value.avatarZoom,
          offsetX: timbrePanel.value.avatarOffsetX,
          offsetY: timbrePanel.value.avatarOffsetY,
        }),
      );
    } catch {
      // ignore storage failures
    }
  }

  let oldToneNames: string[] = [];

  function openTimbrePanel(project: Record<string, unknown>) {
    const rawTimbres = Array.isArray(project['音色']) ? project['音色'] : [];
    const list = rawTimbres.length > 0 ? cloneValue(rawTimbres) : [cloneValue(asDict(createDefaultTimbre()))];
    const { opacity, whitening, avatarZoom, avatarOffsetX, avatarOffsetY } = timbrePanel.value;
    previewError.value = '';
    oldToneNames = list.map(item => String(asDict(item).名称));
    timbrePanel.value = {
      list: list.map((item) => asDict(item)),
      selected: 0,
      opacity,
      whitening,
      avatarZoom,
      avatarOffsetX,
      avatarOffsetY,
    };
  }

  async function auditionTone() {
    const run = beginPreview();
    const tone = timbreSelected.value;
    if (!tone) return;
    previewError.value = '';
    previewBusy.value = true;
    try {
      const doc = createBlankProject();
      doc.音色 = [cloneValue(tone)];
      const row = (doc.声乐曲 as Record<string, unknown>[])[0];
      row.角色 = [tone.名称, '', '', '', ''];
      deps.applyLyricWithG2P(row, '啊', 'chinese');
      Object.assign((row.音符 as object[])[0], { 时长: 1.5, 音高: 60 });
      const plan = deps.createPlanForProject(doc);
      if (!plan?.requests.length) throw new Error(t('panel.playHint'));
      const audio = await getActiveSynthesisBackend().synthesizeRequest(plan.requests[0]);
      if (!isPreviewCurrent(run)) return;
      await playPreviewBlob(audio, run);
    } catch (e) {
      if (isPreviewCurrent(run)) {
        stopPreview();
        previewError.value = String(e);
      }
    }
  }

  function uniqueTone(name: string) {
    let next = name;
    for (let n = 2; timbrePanel.value.list.some(tone => tone.名称 === next); n++) next = name + n;
    return next;
  }

  function newRecordedVoice() {
    const voice = createDefaultTimbre();
    asDict(voice.滤波).控制点数组 = [];
    return voice;
  }

  const addingZhao = ref(false);
  const hasThicknessVoice = computed(() => timbrePanel.value.list.some(tone => tone.类型 === '厚度'));

  async function addZhaoVoice() {
    if (addingZhao.value || hasThicknessVoice.value) return;
    const state = timbrePanel.value;
    addingZhao.value = true;
    previewError.value = '';
    try {
      const response = await fetch('/data/unfiltered-vocal-source.bin');
      if (!response.ok) throw new Error(t('panel.openFailed'));
      const data = createThicknessData(await response.arrayBuffer());
      if (!readThickness(data)) throw new Error(t('tool.unsupportedThickness'));
      if (deps.toolPanel.value !== 'timbre' || state !== timbrePanel.value || hasThicknessVoice.value) return;
      state.selected = state.list.push({
        ...newRecordedVoice(), 类型: '厚度', 名称: uniqueTone('赵磊'),
        注释: t('tool.zhaoDescription'), 音色: { 数据: data },
      }) - 1;
    } catch (error) {
      previewError.value = String(error);
    } finally {
      addingZhao.value = false;
    }
  }

  function saveGrab(data: Record<string, unknown>) {
    const state = timbrePanel.value;
    const index = grabIndex.value;
    if (index === null) return;
    if (index < 0) {
      const fresh = newRecordedVoice();
      fresh.名称 = uniqueTone(t('tool.grab'));
      fresh.注释 = String(data.原始文件名);
      state.selected = state.list.push(fresh) - 1;
    }
    Object.assign(state.list[index < 0 ? state.selected : index], { 类型: '攫取', 音色: data });
    finishGrab();
  }

  async function importTones() {
    const input = toneUpload.value;
    if (!input?.files) return;
    previewError.value = '';
    const state = timbrePanel.value;
    for (const file of Array.from(input.files)) {
      try {
        const data = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
        if (data && Array.isArray(data.N倍频数组)) {
          if (!data.原始数据 || !data.N倍频数组.every(isDraftBand))
            throw new Error(t('tool.noBands'));
          if (!data.N倍频数组.length || !data.N倍频数组.every(isBand)) {
            if (input.files.length !== 1) throw new Error(t('tool.noBands'));
            startGrab(-1, data);
          } else {
            startGrab(-1);
            saveGrab(data);
          }
        } else {
          if (data?.签名 !== '大市唱音色1.0' || !data.音色 || typeof data.音色 !== 'object')
            throw new Error(t('panel.openFailed'));
          data.名称 = uniqueTone(String(data.名称 || file.name));
          state.selected = state.list.push(data) - 1;
        }
      } catch (e) { previewError.value = file.name + ' ' + String(e); }
    }
    input.value = '';
  }

  function exportTone(grab = false) {
    const item = timbreSelected.value;
    if (!item) return;
    downloadBlob(new Blob([JSON.stringify(grab ? item.音色 : item)], { type: 'application/json' }),
      String(item.名称) + (grab ? '.dsc_timbre_grab' : '.dsc.timbre'));
  }

  function choosePortrait(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const tone = timbreSelected.value;
    if (!file || !tone) return;
    const reader = new FileReader();
    reader.onload = () => {
      tone.头像 = String(reader.result).split(',')[1];
      showAvatar.value = true;
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  function pasteTone() {
    if (!toneClipboard.value) return;
    const copy = cloneValue(toneClipboard.value);
    copy.名称 = uniqueTone(String(copy.名称) + ' - ' + t('tool.copySuffix'));
    timbrePanel.value.selected = timbrePanel.value.list.push(copy) - 1;
  }

  function commitTones(project: Record<string, unknown>) {
    const names = timbrePanel.value.list.map(tone => String(tone.名称 ?? '').trim());
    if (names.some(name => !name) || new Set(names).size !== names.length) {
      previewError.value = t('tool.toneNameError');
      return false;
    }
    timbrePanel.value.list.forEach((tone, i) => { tone.名称 = names[i]; });
    for (const row of deps.rawRowsArray()) {
      const roles = asDict(row).角色;
      if (!Array.isArray(roles)) continue;
      roles.forEach((role, i) => {
        if (!role) return;
        const pos = oldToneNames.indexOf(role);
        if (pos >= 0) roles[i] = names[pos];
        else if (!names.includes(role)) roles[i] = i === 0 ? names[0] : '';
      });
    }
    oldToneNames = names;
    project.音色 = cloneValue(timbrePanel.value.list);
    deps.rawDataVersion.value += 1;
    deps.refreshProjectViews(deps.activeRow.value?.index ?? -1);
    return true;
  }

  function addTimbre() {
    const fresh = cloneValue(asDict(createDefaultTimbre()));
    fresh['名称'] = uniqueTone(t('common.untitled'));
    timbrePanel.value.list.push(fresh);
    timbrePanel.value.selected = timbrePanel.value.list.length - 1;
  }

  function copyTimbre() {
    toneClipboard.value = cloneValue(timbreSelected.value);
  }

  function deleteTimbre() {
    if (timbrePanel.value.list.length <= 1) return;
    const index = timbrePanel.value.selected;
    oldToneNames.splice(index, 1);
    timbrePanel.value.list.splice(index, 1);
    timbrePanel.value.selected = Math.max(0, Math.min(index, timbrePanel.value.list.length - 1));
  }

  function updateTimbreField(key: string, event: Event) {
    const item = timbreSelected.value;
    if (!item) return;
    const input = event.target as HTMLInputElement | HTMLSelectElement | null;
    if (!input) return;
    if (input instanceof HTMLInputElement && input.type === 'checkbox') item[key] = input.checked;
    else if (input instanceof HTMLInputElement && input.type === 'number') item[key] = Number(input.value);
    else item[key] = input.value;
  }

  return {
    grabIndex,
    grabDraft,
    startGrab,
    finishGrab,
    downloadGrabDraft,
    toneUpload,
    toneClipboard,
    showAvatar,
    restoreAvatarSettings,
    saveTimbreSettings,
    openTimbrePanel,
    auditionTone,
    uniqueTone,
    newRecordedVoice,
    addingZhao,
    hasThicknessVoice,
    addZhaoVoice,
    saveGrab,
    importTones,
    exportTone,
    choosePortrait,
    pasteTone,
    commitTones,
    addTimbre,
    copyTimbre,
    deleteTimbre,
    updateTimbreField,
  };
}
