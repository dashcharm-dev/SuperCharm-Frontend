import { computed } from 'vue';
import type { Ref } from 'vue';
import { t } from '../i18n';
import { renderableBeatNotes } from '../core/beatData';
import type { BeatPanelState, BeatPatternModel } from '../core/beatData';
import { saveLegacyTextFile } from '../core/download';
import { softLimitSample } from '../core/exportChain';
import { asDict, cloneValue, toNumber } from '../core/values';
import { encodeWavPcm16 } from '../core/wav';
import type { usePreviewPlayer } from './usePreviewPlayer';

export interface BeatPanelDeps {
  beatPanel: Ref<BeatPanelState>;
  preview: ReturnType<typeof usePreviewPlayer>;
  openPanel: (title: string, body?: string) => void;
}

export function useBeatPanel(deps: BeatPanelDeps) {
  const { beatPanel } = deps;
  const { previewBusy, previewError, stopPreview, beginPreview, isPreviewCurrent, playPreviewBlob } = deps.preview;

  const beatPatternList = computed<BeatPatternModel[]>(() => {
    const value = beatPanel.value.data['打节拍'];
    return Array.isArray(value) ? (value as BeatPatternModel[]) : [];
  });
  const beatCurrentPattern = computed(() => beatPatternList.value[beatPanel.value.selectedPattern] ?? null);
  const beatCurrentNotes = computed(() => {
    const pattern = beatCurrentPattern.value;
    if (!pattern) return [];
    return renderableBeatNotes(
      beatPanel.value.selectedSection === 'intro' ? pattern['开始'] : pattern['音符数组'],
    );
  });
  const beatInstrumentNames = computed(() => {
    const names: string[] = [];
    for (const listKey of ['旋律乐器', '鼓乐器']) {
      const list = beatPanel.value.data[listKey];
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        const name = asDict(item)['名称'];
        if (typeof name === 'string' && name && !names.includes(name)) names.push(name);
      }
    }
    return names;
  });

  function uniqueBeatName(name: string) {
    let result = name;
    for (let i = 2; beatPatternList.value.some(p => p.名称 === result); i++) result = name + i;
    return result;
  }

  async function renderBeats(...args: Parameters<typeof import('../core/beatAudio').renderBeats>) {
    return (await import('../core/beatAudio')).renderBeats(...args);
  }

  async function previewBeat() {
    const pattern = beatCurrentPattern.value;
    if (!pattern) return;
    const run = beginPreview();
    previewError.value = '';
    previewBusy.value = true;
    try {
      const length = Math.min(120, Math.max(1, Number(pattern.开始长度) + 2 * toNumber(pattern.周期长度, 2)));
      const row = { 音符: [{ 时长: length }], 每分钟拍数: 88, 打节拍配置名称: pattern.名称 };
      const samples = await renderBeats([row], { ...beatPanel.value.data, 打节拍: [pattern] }, Math.round(length * 16000 * 60 / 88));
      if (!isPreviewCurrent(run)) return;
      if (!samples) throw new Error(t('panel.emptyLanes'));
      const bytes = encodeWavPcm16(Int16Array.from(samples, v => 32767 * softLimitSample(v)), 16000);
      await playPreviewBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' }), run);
    } catch (error) {
      if (isPreviewCurrent(run)) { stopPreview(); previewError.value = String(error); }
    }
  }

  function beatAddPattern() {
    const patterns = beatPatternList.value;
    const template = patterns[beatPanel.value.selectedPattern];
    const next = cloneValue(
      template ?? {
        签名: '大市唱打节拍1.0',
        名称: t('common.untitled'),
        注释: '',
        颜色: 'blue',
        开始: [],
        开始长度: 0,
        音符数组: [],
      },
    );
    next.名称 = uniqueBeatName(next.名称);
    patterns.push(next);
    beatPanel.value.data['打节拍'] = patterns;
    beatPanel.value.selectedPattern = patterns.length - 1;
  }

  function beatDeletePattern() {
    const patterns = beatPatternList.value;
    if (patterns.length <= 1) return;
    const index = beatPanel.value.selectedPattern;
    patterns.splice(index, 1);
    beatPanel.value.selectedPattern = Math.max(0, Math.min(index, patterns.length - 1));
  }

  function beatAddNote() {
    const pattern = beatCurrentPattern.value;
    if (!pattern) return;
    const list = renderableBeatNotes(beatPanel.value.selectedSection === 'intro' ? pattern['开始'] : pattern['音符数组']);
    const instrument = beatInstrumentNames.value[0] ?? '';
    list.push({
      乐器名称: instrument,
      开始时间: 0,
      持续时间: 0.5,
      音高: 60,
      力度: 1,
      技巧数组: [],
      滤波单位是基频倍数不是绝对频率: false,
      滤波: {
        最小值y: -1,
        最大值y: 1,
        最小值x: 0,
        最大值x: 50,
        只能为正: false,
        控制点数组: [],
      },
    });
    if (beatPanel.value.selectedSection === 'intro') pattern['开始'] = list;
    else pattern['音符数组'] = list;
  }

  function beatRemoveNote(index: number) {
    const pattern = beatCurrentPattern.value;
    if (!pattern) return;
    const list = renderableBeatNotes(beatPanel.value.selectedSection === 'intro' ? pattern['开始'] : pattern['音符数组']);
    list.splice(index, 1);
    if (beatPanel.value.selectedSection === 'intro') pattern['开始'] = list;
    else pattern['音符数组'] = list;
  }

  function beatExportConfig() {
    const pattern = beatCurrentPattern.value;
    if (!pattern) return;
    saveLegacyTextFile(`${pattern['名称'] || t('common.untitled')}.json`, JSON.stringify(pattern, null, 1));
  }

  function beatImportConfig(event: Event) {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) return;
    void file.text().then((text) => {
      try {
        const parsed = JSON.parse(text) as BeatPatternModel;
        if (!parsed || typeof parsed !== 'object') return;
        if (!Array.isArray(parsed['开始'])) parsed['开始'] = [];
        if (!Array.isArray(parsed['音符数组'])) parsed['音符数组'] = [];
        if (typeof parsed['开始长度'] !== 'number') parsed['开始长度'] = 0;
        const patterns = beatPatternList.value;
        parsed.名称 = uniqueBeatName(String(parsed.名称 || file.name));
        patterns.push(parsed);
        beatPanel.value.data['打节拍'] = patterns;
        beatPanel.value.selectedPattern = patterns.length - 1;
      } catch (error) {
        deps.openPanel(t('tool.beatTitle'), error instanceof Error ? error.message : String(error));
      }
      if (input) input.value = '';
    });
  }

  return {
    beatPatternList,
    beatCurrentPattern,
    beatCurrentNotes,
    beatInstrumentNames,
    uniqueBeatName,
    renderBeats,
    previewBeat,
    beatAddPattern,
    beatDeletePattern,
    beatAddNote,
    beatRemoveNote,
    beatExportConfig,
    beatImportConfig,
  };
}
