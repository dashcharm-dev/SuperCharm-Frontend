import { computed, ref } from 'vue';
import type { ComputedRef, Ref } from 'vue';
import { t } from '../i18n';
import { autoComposeProject, composeDraft, getEyePresets, getPotentialPresets, saveComposeDraft } from '../core/autocompose';
import type { EyeConfig } from '../core/autocompose';
import { buildEyeThumbnail, rawEyeToConfig } from '../core/eyeThumbnail';
import type { AutoComposeEyeModel, EyeThumbnail } from '../core/eyeThumbnail';
import { buildRowViews } from '../core/rows';
import type { RowView } from '../core/rows';
import { asDict, cloneValue } from '../core/values';

export const composeMenu = [
  ['eyes', 329, 'tool.autoComposeEditEyes'],
  ['paragraphs', 313, 'tool.paragraphs'],
  ['potentials', 322, 'tool.autoComposePotential'],
  ['lengths', 318, 'tool.lengths'],
  ['mapping', 315, 'tool.mapping'],
  ['pauses', 327, 'tool.pauses'],
  ['beats', 336, 'tool.beats'],
  ['middle', 314, 'tool.middle'],
  ['ending', 317, 'tool.ending'],
  ['compose', 335, 'toolbar.autoCompose'],
] as const;

export type ComposeStep = (typeof composeMenu)[number][0];

export interface AutoComposePanelState {
  eyes: AutoComposeEyeModel[];
  potentials: Array<Record<string, unknown>>;
  selectedEye: number;
  selectedSegment: number;
  selectedPotential: number;
  tab: ComposeStep | null;
  lines: ReturnType<typeof composeDraft>;
}

export interface AutoComposeDeps {
  toolPanel: Ref<string | null>;
  activeRow: ComputedRef<RowView | null>;
  currentRawRow: () => Record<string, unknown> | null;
  activeRowAutoSettings: ComputedRef<Record<string, unknown>>;
  activeEyePreset: ComputedRef<EyeConfig | null>;
  rawDataVersion: Ref<number>;
  eyePresetVersion: Ref<number>;
  rows: Ref<RowView[]>;
  activeRowIndex: Ref<number>;
  getProject: () => Record<string, unknown> | null;
  ensureProjectDocument: () => Record<string, unknown>;
  bumpRawData: () => void;
  refreshProjectPlan: (project?: Record<string, unknown> | null) => void;
  clearExport: () => void;
  pushProjectHistory: () => void;
  saveTempProject: () => void;
  openPanel: (title: string, body?: string) => void;
  openToolPanel: (kind: 'autocompose') => void;
  applyToolPanel: (close: boolean) => void;
  runAutoCompose: () => void;
}

export function useAutoComposePanel(deps: AutoComposeDeps) {
  const eyeDropdownOpen = ref(false);
  const autoComposePanelState = ref<AutoComposePanelState | null>(null);

  const composeSubpage = computed(() => deps.toolPanel.value === 'autocompose' && autoComposePanelState.value?.tab);
  const defaultEyeNames = getEyePresets({}).map(item => item.name);
  const autoComposeEyes = computed<AutoComposeEyeModel[]>(() => autoComposePanelState.value?.eyes ?? []);
  const autoComposeSelectedEye = computed<AutoComposeEyeModel | null>(() => {
    const state = autoComposePanelState.value;
    if (!state) return null;
    return state.eyes[state.selectedEye] ?? null;
  });
  const autoComposeEyeThumbs = computed<EyeThumbnail[]>(() =>
    autoComposeEyes.value.map((eye) => buildEyeThumbnail(rawEyeToConfig(eye))),
  );
  const autoComposeSelectedSegments = computed<Array<Record<string, unknown>>>(() => {
    const eye = autoComposeSelectedEye.value;
    return eye && Array.isArray(eye.眼睛数组) ? eye.眼睛数组 : [];
  });
  const autoComposePotentials = computed<Array<Record<string, unknown>>>(() =>
    autoComposePanelState.value?.potentials ?? [],
  );
  const autoComposeSelectedPotential = computed<Record<string, unknown> | null>(() => {
    const state = autoComposePanelState.value;
    if (!state) return null;
    return state.potentials[state.selectedPotential] ?? null;
  });

  function ensureRowAutoSettings(rawRow: Record<string, unknown>): Record<string, unknown> {
    let auto = rawRow['自动谱曲'];
    if (!auto || typeof auto !== 'object' || Array.isArray(auto)) {
      auto = {};
      rawRow['自动谱曲'] = auto;
    }
    return auto as Record<string, unknown>;
  }

  function toggleNoteBeatEnd(noteIndex: number) {
    const raw = deps.currentRawRow();
    if (!raw) return;
    const rawNotes = Array.isArray(raw['音符']) ? raw['音符'] : [];
    const rawNote = rawNotes[noteIndex];
    if (!rawNote || typeof rawNote !== 'object' || Array.isArray(rawNote)) return;
    const auto = ensureRowAutoSettings(rawNote as Record<string, unknown>);
    auto['节拍结束'] = auto['节拍结束'] !== true;
    deps.bumpRawData();
  }

  function selectEyeCurve(name: string) {
    const raw = deps.currentRawRow();
    if (!raw) return;
    const auto = ensureRowAutoSettings(raw);
    auto['眼睛曲线名称'] = name;
    eyeDropdownOpen.value = false;
    deps.bumpRawData();
  }

  function applyEyeCurveToAllRows() {
    const project = deps.getProject();
    if (!project) return;
    const rawRows = project['声乐曲'];
    if (!Array.isArray(rawRows)) return;
    const sourceName =
      typeof deps.activeRowAutoSettings.value['眼睛曲线名称'] === 'string' &&
      deps.activeRowAutoSettings.value['眼睛曲线名称']
        ? (deps.activeRowAutoSettings.value['眼睛曲线名称'] as string)
        : deps.activeEyePreset.value?.name ?? '';
    if (!sourceName) return;
    for (const row of rawRows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
      const rawRow = row as Record<string, unknown>;
      if (rawRow['纯音乐'] === true) continue;
      ensureRowAutoSettings(rawRow)['眼睛曲线名称'] = sourceName;
    }
    deps.bumpRawData();
  }

  function openAutoComposePanel() {
    eyeDropdownOpen.value = false;
    deps.openToolPanel('autocompose');
  }

  function selectComposeStep(step: ComposeStep) {
    const state = autoComposePanelState.value;
    if (!state) return;
    if (step !== 'compose') {
      state.tab = step;
      return;
    }
    if (!window.confirm(t('toolbar.autoComposeTitle'))) return;
    deps.applyToolPanel(true);
    deps.runAutoCompose();
    deps.saveTempProject();
  }

  function duplicateEye(index: number) {
    const state = autoComposePanelState.value;
    if (!state) return;
    const eye = cloneValue(state.eyes[index]);
    const name = eye.名称 + ' - ' + t('tool.copySuffix');
    eye.名称 = name;
    let n = 2;
    while (state.eyes.some(item => item.名称 === eye.名称)) eye.名称 = name + ' ' + n++;
    state.selectedEye = state.eyes.push(eye) - 1;
  }

  function renameEye(eye: AutoComposeEyeModel, event: Event) {
    const input = event.target as HTMLInputElement;
    const name = input.value.trim();
    const state = autoComposePanelState.value;
    if (!state || !name || state.eyes.some(item => item !== eye && item.名称 === name)) {
      input.value = eye.名称;
      return;
    }
    for (const line of state.lines) {
      if (line.auto.眼睛曲线名称 === eye.名称) line.auto.眼睛曲线名称 = name;
    }
    eye.名称 = name;
  }

  function autoComposeEyeAdd() {
    const state = autoComposePanelState.value;
    if (!state) return;
    state.eyes.push({
      名称: t('tool.eyePresetAdd') + (state.eyes.length + 1),
      注释: '',
      眼睛数组: [
        {
          开始: 0,
          峰的时间: 0.5,
          结束: 1,
          峰值: 0.7,
          左尖锐: 1,
          右尖锐: 1,
          开始基值: 0,
          结束基值: 0,
        },
      ],
      辅助数组: [],
    });
    state.selectedEye = state.eyes.length - 1;
    state.selectedSegment = 0;
  }

  function autoComposeEyeDelete(index: number) {
    const state = autoComposePanelState.value;
    if (!state || state.eyes.length <= 1) return;
    if (defaultEyeNames.includes(state.eyes[index].名称)) return;
    const [removed] = state.eyes.splice(index, 1);
    for (const line of state.lines) {
      if (line.auto.眼睛曲线名称 === removed.名称) line.auto.眼睛曲线名称 = '';
    }
    if (index <= state.selectedEye) state.selectedEye = Math.max(0, state.selectedEye - 1);
    state.selectedSegment = 0;
  }

  function autoComposeSegmentAdd() {
    const eye = autoComposeSelectedEye.value;
    if (!eye) return;
    eye.眼睛数组.push({
      开始: 0,
      峰的时间: 0.5,
      结束: 1,
      峰值: 0.7,
      左尖锐: 1,
      右尖锐: 1,
      开始基值: 0,
      结束基值: 0,
    });
    if (autoComposePanelState.value) {
      autoComposePanelState.value.selectedSegment = eye.眼睛数组.length - 1;
    }
  }

  function autoComposeSegmentDelete(index: number) {
    const eye = autoComposeSelectedEye.value;
    if (!eye || eye.眼睛数组.length <= 1) return;
    eye.眼睛数组.splice(index, 1);
    if (autoComposePanelState.value) {
      autoComposePanelState.value.selectedSegment = Math.max(
        0,
        Math.min(index, eye.眼睛数组.length - 1),
      );
    }
  }

  function autoComposePotentialAdd() {
    const state = autoComposePanelState.value;
    if (!state) return;
    state.potentials.push({
      m开始x: 0,
      m峰的x: 0.5,
      m结束x: 1,
      m峰值: 0.7,
      m左尖锐: 1,
      m右尖锐: 1,
      m增加: true,
    });
    state.selectedPotential = state.potentials.length - 1;
  }

  function autoComposePotentialDelete() {
    const state = autoComposePanelState.value;
    if (!state || state.potentials.length <= 1) return;
    state.potentials.splice(state.selectedPotential, 1);
    state.selectedPotential = Math.max(
      0,
      Math.min(state.selectedPotential, state.potentials.length - 1),
    );
  }

  function initAutoComposePanel(project: Record<string, unknown>) {
    const eyes = getEyePresets(project).map((eye) => ({
      名称: eye.name,
      注释: eye.comment,
      眼睛数组: eye.segments.map((segment) => ({
        开始: segment.start,
        峰的时间: segment.peakAt,
        结束: segment.end,
        峰值: segment.peak,
        左尖锐: segment.leftSharp,
        右尖锐: segment.rightSharp,
        开始基值: segment.startBase,
        结束基值: segment.endBase,
      })),
      辅助数组: eye.aux.map((item) => ({
        开始: item.start,
        峰的: item.peakAt,
        结束: item.end,
        峰值: item.peak,
        左尖锐: item.leftSharp,
        右尖锐: item.rightSharp,
        增加: item.increase,
      })),
    }));
    const potentials = getPotentialPresets(project).map((curve) => ({
      m开始x: curve.start,
      m峰的x: curve.peakAt,
      m结束x: curve.end,
      m峰值: curve.peak,
      m左尖锐: curve.leftSharp,
      m右尖锐: curve.rightSharp,
      m增加: curve.increase,
    }));
    autoComposePanelState.value = {
      eyes,
      potentials,
      selectedEye: 0,
      selectedSegment: 0,
      selectedPotential: 0,
      tab: null,
      lines: composeDraft(project),
    };
  }

  function commitAutoComposePanel(project: Record<string, unknown>) {
    const state = autoComposePanelState.value;
    if (!state) return;
    saveComposeDraft(project, state.lines);
    project['谱曲'] = {
      ...asDict(project['谱曲']),
      眼睛: cloneValue(state.eyes),
      整体势: cloneValue(state.potentials),
    };
    deps.eyePresetVersion.value += 1;
    deps.rawDataVersion.value += 1;
  }

  function runAutoComposeRow() {
    const row = deps.activeRow.value;
    if (!row || !deps.getProject()) return;
    if (row.notes.length === 0) return;
    const project = deps.ensureProjectDocument();
    const rawRows = project['声乐曲'];
    if (!Array.isArray(rawRows)) return;
    const targetRaw = rawRows[row.index];
    if (!targetRaw || typeof targetRaw !== 'object' || Array.isArray(targetRaw)) return;
    const targetRecord = targetRaw as Record<string, unknown>;
    const vocalOrdinal = rawRows
      .slice(0, row.index)
      .filter((item) => item && typeof item === 'object' && (item as Record<string, unknown>)['纯音乐'] !== true)
      .length;
    const cloneProject = cloneValue(project);
    const outcome = autoComposeProject(cloneProject);
    const composedRows = Array.isArray(cloneProject['声乐曲'])
      ? (cloneProject['声乐曲'] as unknown[])
      : [];
    const targetText = typeof targetRecord['音节'] === 'string' ? targetRecord['音节'] : '';
    const targetLanguage = targetRecord['语种'];
    const composedVocals = composedRows.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        !Array.isArray(item) &&
        (item as Record<string, unknown>)['纯音乐'] !== true,
    );
    let composedTarget: unknown =
      composedVocals[Math.min(vocalOrdinal, Math.max(0, composedVocals.length - 1))] ?? null;
    if (targetText) {
      const matches = composedRows.filter((item) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
        const record = item as Record<string, unknown>;
        return record['音节'] === targetText && record['语种'] === targetLanguage;
      });
      if (matches.length > 0) {
        composedTarget = matches[Math.min(vocalOrdinal, matches.length - 1)];
      }
    }
    if (!composedTarget) {
      deps.openPanel(t('tool.autoComposeTitle'), outcome.warnings.join('\n'));
      return;
    }
    rawRows[row.index] = cloneValue(composedTarget);
    const rowDoc = buildRowViews(project);
    deps.rows.value = rowDoc.rows;
    const nextIndex = rowDoc.rows.findIndex((item) => item.index === row.index);
    if (nextIndex >= 0) deps.activeRowIndex.value = nextIndex;
    deps.refreshProjectPlan(project);
    deps.rawDataVersion.value += 1;
    deps.clearExport();
    deps.pushProjectHistory();
    deps.saveTempProject();
  }

  return {
    eyeDropdownOpen,
    autoComposePanelState,
    composeSubpage,
    defaultEyeNames,
    autoComposeEyes,
    autoComposeSelectedEye,
    autoComposeEyeThumbs,
    autoComposeSelectedSegments,
    autoComposePotentials,
    autoComposeSelectedPotential,
    toggleNoteBeatEnd,
    selectEyeCurve,
    applyEyeCurveToAllRows,
    openAutoComposePanel,
    selectComposeStep,
    duplicateEye,
    renameEye,
    autoComposeEyeAdd,
    autoComposeEyeDelete,
    autoComposeSegmentAdd,
    autoComposeSegmentDelete,
    autoComposePotentialAdd,
    autoComposePotentialDelete,
    initAutoComposePanel,
    commitAutoComposePanel,
    runAutoComposeRow,
  };
}
