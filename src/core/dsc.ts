import { evalFilter } from './harmonicControls';
import { readThickness } from './thickness';
import { captureInput } from './timbreGrab';
import { phonemeSpecsForNote } from './phonemizer';
import { instrumentRowFromRaw } from './midi';
import type {
  BakedStageSegment,
  CoreContinuation,
  FollowingTransition,
  InstrumentRowPlan,
  PhonemeSpec,
  PhonemizerData,
  RowLanePlan,
  StageTemplate,
  StageTemplateStage,
  SynthesisNote,
  SynthesisPitchNote,
  SynthesisPlan,
  SynthesisRequest,
  TechniqueEvent,
  TimbreCurves,
  TimbreFilterValue,
  TimbreFrequencyCurve,
  TimbreValueCurve,
  VoiceParams,
  VolumeEnvelopeAnchor,
} from './types';

type Dict = Record<string, unknown>;

const SAMPLE_RATE = 16000;
const DEFAULT_BPM = 120;
const DEFAULT_EDGE_SECONDS = 0.09375;

export const STAGE_TYPE_NAMES: Record<string, string> = {
  普通声带音: 'voiced_core',
  过度声带音: 'voiced_transition',
  浊辅音: 'voiced_consonant',
  '清辅音后的浊辅音': 'voiced_consonant_after_voiceless',
  爆破声带音: 'voiced_plosive',
  英语bglr爆破音: 'english_bglr_plosive',
  浊辅音过度到元音: 'voiced_consonant_to_vowel',
  爆破声带音过度到元音: 'voiced_plosive_to_vowel',
  英语bglr爆破声带音过度到元音: 'english_bglr_voiced_plosive_to_vowel',
  英语bglr过度音: 'english_bglr_transition',
  浊辅音前声带音: 'pre_voiced_voiced_consonant',
  爆破清音: 'voiceless_plosive',
  英语bglr清擦音: 'english_bglr_clear_fricative',
  清摩擦音: 'clear_fricative',
  破擦音: 'affricate',
  过度到附属独立浊辅音_然后过度: 'transition_to_attached_voiced_consonant_then_transition',
  过度到附属独立浊辅音_后跟两个浊辅音_然后过度:
    'transition_to_attached_voiced_consonant_then_two_consonants_then_transition',
  附属独立浊辅音_然后过度: 'attached_voiced_consonant_then_transition',
  附属独立浊辅音_后跟浊辅音1_然后过度:
    'attached_voiced_consonant_then_voiced_consonant_1_then_transition',
  // Older DSC files encode the voiced plosive-to-vowel transition as _9546.
  _9546: 'voiced_plosive_to_vowel',
  _9547: 'legacy_9547',
  _9548: 'legacy_9548',
  _9549: 'legacy_9549',
  _9631: 'legacy_9631',
  _9632: 'legacy_9632',
  _9633: 'legacy_9633',
  _9634: 'legacy_9634',
  _9643: 'legacy_9643',
  _9644: 'legacy_9644',
  _9645: 'legacy_9645',
  _9647: 'legacy_9647',
  _9649: 'legacy_9649',
  _6378: 'legacy_6378',
  _9818: 'legacy_9818',
  _9824: 'legacy_9824',
  _9755: 'legacy_9755',
};

export function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function truthy(value: unknown): boolean {
  return value === true;
}

function textOrEmpty(value: unknown): string {
  return value ? String(value) : '';
}

function stageTypeName(value: string): string {
  return STAGE_TYPE_NAMES[value] ?? value;
}

function convertTimbreCurves(raw: Dict): TimbreCurves {
  const valueCurve = (source: unknown): TimbreValueCurve => {
    const curve = isDict(source) ? source : {};
    const points: TimbreValueCurve['points'] = [];
    const rawPoints = curve['控制点数组'];
    if (Array.isArray(rawPoints)) {
      for (const point of rawPoints) {
        if (!isDict(point)) continue;
        points.push({
          harmonic: num(point['m倍频']),
          value: num(point['m值']),
        });
      }
    }
    return {
      min_value: num(curve['最小值']),
      max_value: num(curve['最大值']),
      points,
    };
  };

  const frequencyCurve = (source: unknown): TimbreFrequencyCurve => {
    const curve = isDict(source) ? source : {};
    const points: TimbreFrequencyCurve['points'] = [];
    const rawPoints = curve['控制点数组'];
    if (Array.isArray(rawPoints)) {
      for (const point of rawPoints) {
        if (!isDict(point)) continue;
        points.push({
          harmonic: num(point['m倍频']),
          min_value: num(point['m最小值']),
          max_value: num(point['m最大值']),
        });
      }
    }
    return {
      min_value: num(curve['最小值']),
      max_value: num(curve['最大值']),
      points,
    };
  };

  return {
    amplitude: valueCurve(raw['振幅变化']),
    amplitude_speed: valueCurve(raw['振幅变化速度']),
    amplitude_random: valueCurve(raw['振幅变化随机分布']),
    frequency: frequencyCurve(raw['频率变化']),
    frequency_speed: valueCurve(raw['频率变化速度']),
    frequency_random: valueCurve(raw['频率变化随机分布']),
  };
}

function resolveTone(project: Dict, row: Dict): Dict | null {
  const tones = project['音色'];
  if (!Array.isArray(tones) || tones.length === 0) return null;
  const names = row['角色'];
  let wanted = '';
  if (Array.isArray(names) && names.length > 0) {
    wanted = textOrEmpty(names[0]).trim();
  }
  if (wanted) {
    for (const tone of tones) {
      if (isDict(tone) && textOrEmpty(tone['名称']).trim() === wanted) return tone;
    }
  }
  const first = tones[0];
  return isDict(first) ? first : null;
}

function voiceParams(tone: Dict): VoiceParams {
  return {
    formant_width: num(tone['共振峰宽度'], 3.0),
    high_formant_shift: num(tone['高阶共振峰频谱位置'], -0.2),
    height: num(tone['身高'], 150.0),
    preserve_low_harmonics: truthy(tone['保留低倍频']),
    first_harmonic_gain: num(tone['第一倍频振幅'], 1.0),
    second_harmonic_gain: num(tone['第二倍频振幅'], 1.0),
    filter_follows_frequency: truthy(tone['滤波跟随频率']),
  };
}

function timbreFilter(tone: Dict): TimbreFilterValue {
  const filterJson = tone['滤波'];
  if (!isDict(filterJson)) return null;
  const points = filterJson['控制点数组'];
  if (!Array.isArray(points) || points.length === 0) return null;
  if (truthy(tone['滤波跟随频率'])) {
    const converted = [];
    for (const point of points) {
      if (!isDict(point)) continue;
      converted.push({
        start_x: num(point['m开始x']),
        peak_x: num(point['m峰的x']),
        end_x: num(point['m结束x']),
        left_sharp: num(point['m左尖锐'], 1.0),
        right_sharp: num(point['m右尖锐'], 1.0),
        peak: num(point['m峰值']),
        increase: truthy(point['m增加']),
      });
    }
    return { harmonic: true, points: converted };
  }
  const gains: number[] = [];
  for (let band = 0; band < 1000; band += 1) {
    const x = 8.0 * (band + 0.5);
    gains.push(1.0 + evalFilter(filterJson, x));
  }
  return gains;
}

function noteLyric(note: Dict, syllable: Dict): string {
  for (const value of [
    syllable['音符显示'],
    note['原文'],
    syllable['原文'],
    note['歌词'],
  ]) {
    const text = textOrEmpty(value).trim();
    if (text) return text;
  }
  return '';
}

function volumeEnvelopeAnchors(envelope: unknown): VolumeEnvelopeAnchor[] {
  if (!isDict(envelope)) return [];
  const n = (key: string): number => num(envelope[key]);
  return [
    {
      x: n('开始位置x'),
      y: n('开始位置y'),
      left_dx: 0,
      left_dy: 0,
      right_dx: n('开始方向相对x'),
      right_dy: n('开始方向相对y'),
    },
    {
      x: n('中间位置x'),
      y: n('中间位置y'),
      left_dx: n('中间左方向相对x'),
      left_dy: n('中间左方向相对y'),
      right_dx: n('中间右方向相对x'),
      right_dy: n('中间右方向相对y'),
    },
    {
      x: n('结束位置x'),
      y: n('结束位置y'),
      left_dx: n('结束方向相对x'),
      left_dy: n('结束方向相对y'),
      right_dx: 0,
      right_dy: 0,
    },
  ];
}

function bakedSegment(segment: Dict): BakedStageSegment {
  const result: BakedStageSegment = {
    start_key: textOrEmpty(segment['开始音标']),
    end_key: textOrEmpty(segment['结束音标']),
    type: stageTypeName(textOrEmpty(segment['类型'])),
    duration: num(segment['持续时间']),
    continues: truthy(segment['继续']),
    to_continue: truthy(segment['待续']),
  };
  const numericFields: Record<string, string> = {
    clear_duration: '清擦音实际长度',
    pre_voiced_duration: '浊辅音前声带音实际长度',
    start_control_time: '开始控制点时间',
    start_control_freq: '开始控制点频率',
    end_control_time: '结束控制点时间',
    end_control_freq: '结束控制点频率',
    start_influence: '开始音标_非音节性被影响的程度',
    end_influence: '结束音标_非音节性被影响的程度',
  };
  for (const [outKey, sourceKey] of Object.entries(numericFields)) {
    const value = segment[sourceKey];
    if (typeof value === 'number' && Number.isFinite(value)) {
      (result as unknown as Dict)[outKey] = value;
    }
  }
  const stringFields: Record<string, string> = {
    start_influencer: '开始音标_非音节性的影响者',
    end_influencer: '结束音标_非音节性的影响者',
  };
  for (const [outKey, sourceKey] of Object.entries(stringFields)) {
    const value = segment[sourceKey];
    if (typeof value === 'string') {
      (result as unknown as Dict)[outKey] = value;
    }
  }
  const anchors = volumeEnvelopeAnchors(segment['音量包络']);
  if (anchors.length > 0) result.volume_envelope = anchors;
  return result;
}

function templateBakedSegment(stage: StageTemplateStage): BakedStageSegment {
  const segment: BakedStageSegment = {
    start_key: textOrEmpty(stage.startKey),
    end_key: textOrEmpty(stage.endKey),
    type: stageTypeName(textOrEmpty(stage.stageType)),
    duration: num(stage.geo),
    continues: truthy(stage.cfl),
    to_continue: truthy(stage.ctr),
    clear_duration: num(stage.cfGeo),
    pre_voiced_duration: num(stage.preVoicedGeo),
    start_control_time: num(stage.sct),
    start_control_freq: num(stage.scf),
    end_control_time: num(stage.ect),
    end_control_freq: num(stage.ecf),
  };
  if (Array.isArray(stage.vol) && stage.vol.length > 0) {
    segment.volume_envelope = stage.vol.map((anchor) => ({
      x: num(anchor.X),
      y: num(anchor.Y),
      left_dx: num(anchor.LeftDx),
      left_dy: num(anchor.LeftDy),
      right_dx: num(anchor.RightDx),
      right_dy: num(anchor.RightDy),
    }));
  }
  return segment;
}

export function editableStages(lyric: string, syllable: Dict, data: PhonemizerData): Dict[] {
  const detail = syllable['发音详细参数'];
  const stored = isDict(detail) ? detail['核心发音小段数组'] : null;
  if (Array.isArray(stored) && stored.some(isDict)) return stored.filter(isDict);
  const template = templateForNote(lyric, syllable, data);
  if (!template?.stages.length) {
    const symbol = textOrEmpty(syllable['核心元音']) || lyric;
    return [{ 类型: '普通声带音', 开始音标: symbol, 结束音标: symbol, 持续时间: 1000 }];
  }
  return template.stages.map(stage => {
    const [a, b, c] = templateBakedSegment(stage).volume_envelope ?? [];
    return {
      类型: stage.stageType, 开始音标: stage.startKey, 结束音标: stage.endKey,
      持续时间: stage.geo, 继续: !!stage.cfl, 待续: !!stage.ctr,
      清擦音实际长度: num(stage.cfGeo), 浊辅音前声带音实际长度: num(stage.preVoicedGeo),
      开始控制点时间: num(stage.sct), 开始控制点频率: num(stage.scf),
      结束控制点时间: num(stage.ect), 结束控制点频率: num(stage.ecf),
      音量包络: a && b && c ? {
        开始位置x: a.x, 开始位置y: a.y, 开始方向相对x: a.right_dx, 开始方向相对y: a.right_dy,
        中间位置x: b.x, 中间位置y: b.y, 中间左方向相对x: b.left_dx, 中间左方向相对y: b.left_dy,
        中间右方向相对x: b.right_dx, 中间右方向相对y: b.right_dy,
        结束位置x: c.x, 结束位置y: c.y, 结束方向相对x: c.left_dx, 结束方向相对y: c.left_dy,
      } : undefined,
    };
  });
}

function templateForNote(
  lyric: string,
  syllable: Dict,
  frontendData: PhonemizerData,
): StageTemplate | null {
  const templates = frontendData.stageTemplates;
  if (!templates) return null;
  const native = textOrEmpty(syllable['原生表音法的音节'])
    .trim()
    .replace(/[0-9]/g, '')
    .replaceAll('v', 'ü');
  if (native && templates[native]) return templates[native];
  const entry = frontendData.lexicon[lyric];
  if (Array.isArray(entry) && entry.length > 0 && typeof entry[0] === 'string') {
    const pinyin = entry[0].trim().replace(/[0-9]/g, '').replaceAll('v', 'ü');
    if (pinyin && pinyin !== 'null' && templates[pinyin]) return templates[pinyin];
  }
  return null;
}

function templateContinuation(template: StageTemplate): CoreContinuation {
  const coreStage =
    template.stages.find((stage) => stage.stageType === '普通声带音') ?? template.stages[0];
  return {
    from_left: truthy(coreStage?.cfl),
    to_right: truthy(coreStage?.ctr),
  };
}

function fallbackCoreStage(nucleus: string): BakedStageSegment {
  const key = nucleus.replaceAll('𓍱', '') || 'a';
  return {
    start_key: key,
    end_key: key,
    type: 'voiced_core',
    duration: 1000,
    continues: true,
    to_continue: false,
    clear_duration: 0,
    pre_voiced_duration: 0,
    start_control_time: 0.3,
    start_control_freq: -0.1,
    end_control_time: -0.3,
    end_control_freq: 0.1,
    volume_envelope: [
      { x: 0, y: 0, left_dx: 0, left_dy: 0, right_dx: 0.2, right_dy: 0.2 },
      { x: 0.5, y: 0.3, left_dx: -0.2, left_dy: 0, right_dx: 0.2, right_dy: 0 },
      { x: 1, y: 0, left_dx: -0.2, left_dy: 0.2, right_dx: 0, right_dy: 0 },
    ],
  };
}

interface RowNotesResult {
  notes: SynthesisNote[];
  pitchNotes: SynthesisPitchNote[];
  hasTies: boolean;
  following: Record<string, FollowingTransition>;
  coreContinuations: Record<string, CoreContinuation>;
  bakedStages: Record<string, { core: BakedStageSegment[] }>;
  phonemeSpecs: Record<string, PhonemeSpec[]>;
}

function rowNotes(
  rowIndex: number,
  rowStartSeconds: number,
  row: Dict,
  beatSeconds: number,
  frontendData: PhonemizerData,
): RowNotesResult {
  const notesOut: SynthesisNote[] = [];
  const pitchNotes: SynthesisPitchNote[] = [];
  let hasTies = false;
  const following: Record<string, FollowingTransition> = {};
  const coreContinuations: Record<string, CoreContinuation> = {};
  const bakedStages: Record<string, { core: BakedStageSegment[] }> = {};
  const phonemeSpecs: Record<string, PhonemeSpec[]> = {};
  const notes = row['音符'];
  if (!Array.isArray(notes)) {
    return { notes: notesOut, pitchNotes, hasTies, following, coreContinuations, bakedStages, phonemeSpecs };
  }
  const putClear = row['当前音节开始的清擦音放在前面的音节'] !== false;
  let cursor = 0;
  for (let noteIndex = 0; noteIndex < notes.length; noteIndex += 1) {
    const note = notes[noteIndex];
    if (!isDict(note)) continue;
    const durationBeats = Math.max(0, num(note['时长']));
    const durationSeconds = durationBeats * beatSeconds;
    const startSeconds = rowStartSeconds + cursor;
    cursor += durationSeconds;
    if (truthy(note['连音'])) {
      hasTies = true;
      const previous = notesOut[notesOut.length - 1];
      if (previous && durationSeconds > 0) {
        const tiedEnd = startSeconds + durationSeconds;
        const tiedRight =
          Math.max(0, num(note['右侧过度时长'], DEFAULT_EDGE_SECONDS)) * beatSeconds;
        previous.end_seconds = Math.max(previous.end_seconds, tiedEnd);
        previous.transition_right_seconds = tiedRight;
        pitchNotes.push({
          midi: num(note['音高'], 60.0),
          start_seconds: startSeconds,
          end_seconds: tiedEnd,
          transition_left_seconds:
            Math.max(0, num(note['左侧过度时长'], DEFAULT_EDGE_SECONDS)) * beatSeconds,
          transition_right_seconds: tiedRight,
        });
      }
      continue;
    }
    const rawSyllable = note['音节发音'];
    const syllable: Dict = isDict(rawSyllable) ? rawSyllable : {};
    const isRest = truthy(syllable['休止符']) || truthy(note['休止符']);
    const lyric = noteLyric(note, syllable);
    if (isRest || !lyric || durationSeconds <= 0) continue;
    const noteId = `n${noteIndex}`;
    const parsedNote: SynthesisNote = {
      id: noteId,
      lyric,
      midi: num(note['音高'], 60.0),
      start_seconds: startSeconds,
      end_seconds: startSeconds + durationSeconds,
      transition_left_seconds:
        Math.max(0, num(note['左侧过度时长'], DEFAULT_EDGE_SECONDS)) * beatSeconds,
      transition_right_seconds:
        Math.max(0, num(note['右侧过度时长'], DEFAULT_EDGE_SECONDS)) * beatSeconds,
      attack_seconds:
        Math.max(0, num(note['左侧吐字建立耗时'], DEFAULT_EDGE_SECONDS)) * beatSeconds,
      release_seconds:
        Math.max(0, num(note['右侧吐字消失耗时'], DEFAULT_EDGE_SECONDS)) * beatSeconds,
      put_clear_in_previous_note: putClear,
      coda_stage: Boolean(textOrEmpty(syllable['右核心辅音'])),
    };
    const earlyEndSeconds = Math.max(0, num(note['右侧吐字提前结束'])) * beatSeconds;
    if (earlyEndSeconds > 0) parsedNote.early_end_seconds = earlyEndSeconds;
    notesOut.push(parsedNote);
    pitchNotes.push({
      midi: parsedNote.midi,
      start_seconds: parsedNote.start_seconds,
      end_seconds: parsedNote.end_seconds,
      transition_left_seconds: parsedNote.transition_left_seconds,
      transition_right_seconds: parsedNote.transition_right_seconds,
    });
    const fields = {
      onset: textOrEmpty(syllable['左核心辅音']),
      nucleus: textOrEmpty(syllable['核心元音']),
      coda: textOrEmpty(syllable['右核心辅音']),
      left_aux: textOrEmpty(syllable['左附属辅音']),
      right_aux: textOrEmpty(syllable['右附属辅音']),
    };
    const specs = phonemeSpecsForNote(lyric, fields, frontendData);
    const detail = syllable['发音详细参数'];
    if (isDict(detail)) {
      const segments = detail['核心发音小段数组'];
      const stored = Array.isArray(segments) ? segments.filter(isDict) : [];
      if (stored.length) {
        const core = stored.find(segment => segment['类型'] === '普通声带音') ?? stored[0];
        bakedStages[noteId] = { core: stored.map(bakedSegment) };
        coreContinuations[noteId] = {
          from_left: truthy(core['继续']),
          to_right: truthy(core['待续']),
        };
      }
      const transition = detail['后面的音节过度发音小段'];
      if (isDict(transition)) {
        following[noteId] = {
          enabled: truthy(transition['用于过度时使能']),
          duration: num(transition['持续时间']),
          continues_from_left: truthy(transition['继续']),
          continues_to_right: truthy(transition['待续']),
          start_key: textOrEmpty(transition['开始音标']),
          end_key: textOrEmpty(transition['结束音标']),
        };
      }
    }
    // An empty detail block may still carry a user-edited following transition.
    if (!bakedStages[noteId] && frontendData.stageTemplates) {
      const template = templateForNote(lyric, syllable, frontendData);
      if (template && template.stages.length > 0) {
        bakedStages[noteId] = {
          core: template.stages.map(templateBakedSegment),
        };
        coreContinuations[noteId] = templateContinuation(template);
      } else {
        const fallback = fallbackCoreStage(textOrEmpty(fields.nucleus));
        bakedStages[noteId] = { core: [fallback] };
        coreContinuations[noteId] = { from_left: true, to_right: false };
      }
    }

    // A lone voiced consonant is syllabic. Pair it with one sustained span;
    // an onset span would move the only voiced stage into the preceding note.
    const stages = bakedStages[noteId]?.core;
    const only = stages?.length === 1 ? stages[0] : undefined;
    if (only?.type === 'voiced_consonant' && only.start_key &&
        (specs.length !== 1 || specs[0].role !== 'N')) {
      const nucleus = specs.find(spec => spec.role === 'N');
      phonemeSpecs[noteId] = [{
        sym: only.start_key, role: 'N',
        natural: nucleus?.natural ?? 0.1, stretch: nucleus?.stretch ?? 1,
      }];
    } else {
      phonemeSpecs[noteId] = specs;
    }
  }
  return { notes: notesOut, pitchNotes, hasTies, following, coreContinuations, bakedStages, phonemeSpecs };
}

export function rowTechniques(
  rowStartSeconds: number,
  row: Dict,
  beatSeconds: number,
): TechniqueEvent[] {
  const out: TechniqueEvent[] = [];
  const techniques = row['技巧'];
  if (!Array.isArray(techniques)) return out;
  for (const technique of techniques) {
    if (!isDict(technique)) continue;
    const kind = textOrEmpty(technique['类型']);
    if (!kind) continue;
    const strengthRaw = technique['强度增加'];
    const strengthIncrease =
      strengthRaw === undefined || strengthRaw === null ? null : truthy(strengthRaw);
    const peakBeats =
      technique['峰的时间'] === null || technique['峰的时间'] === undefined
        ? technique['开始']
        : technique['峰的时间'];
    out.push({
      type: kind,
      start: rowStartSeconds + num(technique['开始']) * beatSeconds,
      end: rowStartSeconds + num(technique['结束']) * beatSeconds,
      peak: num(technique['峰值']),
      rate: num(technique['颤音速度']),
      phase: num(technique['颤音相位']),
      sharp: num(technique['峰尖锐']),
      peak_at: rowStartSeconds + num(peakBeats) * beatSeconds,
      increase: technique['频率增加'] === true,
      sine_ratio: Math.max(0, Math.min(1, num(technique['颤音正弦比例']))),
      strength_increase: strengthIncrease,
      rate_gradient: num(technique['颤音速度渐变']),
      echo_delay_seconds: num(technique['回音延迟']) * beatSeconds,
      echo_duration_seconds: num(technique['回音持续']) * beatSeconds,
      echo_start_freq: num(technique['回音开始频率']),
      echo_end_freq:
        technique['回音结束频率'] === null || technique['回音结束频率'] === undefined
          ? -1
          : num(technique['回音结束频率']),
      echo_shape: num(technique['回音形状']),
      beat_seconds: beatSeconds,
    });
  }
  return out;
}

function fallbackTimbre(): { timbre: TimbreCurves; voice: VoiceParams } {
  const curve: TimbreValueCurve = {
    min_value: 0,
    max_value: 1,
    points: [{ harmonic: 1, value: 0.5 }],
  };
  const frequency: TimbreFrequencyCurve = {
    min_value: -0.15,
    max_value: 0.15,
    points: [{ harmonic: 1, min_value: -0.01, max_value: 0.01 }],
  };
  const timbre: TimbreCurves = {
    amplitude: curve,
    amplitude_speed: {
      min_value: 0,
      max_value: 10,
      points: [{ harmonic: 1, value: 0.2 }],
    },
    amplitude_random: {
      min_value: -1,
      max_value: 1,
      points: [{ harmonic: 1, value: 0.5 }],
    },
    frequency,
    frequency_speed: {
      min_value: 0,
      max_value: 10,
      points: [{ harmonic: 1, value: 0.2 }],
    },
    frequency_random: {
      min_value: -1,
      max_value: 1,
      points: [{ harmonic: 1, value: 0.5 }],
    },
  };
  const voice: VoiceParams = {
    formant_width: 3.0,
    high_formant_shift: -0.2,
    height: 150.0,
    preserve_low_harmonics: false,
    first_harmonic_gain: 1.0,
    second_harmonic_gain: 1.0,
    filter_follows_frequency: false,
  };
  return { timbre, voice };
}

export function parseDscText(text: string): Dict {
  const normalized = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  let parsed: unknown;
  try {
    parsed = JSON.parse(normalized);
  } catch (error) {
    throw new Error(
      `invalid .dsc JSON: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  if (!isDict(parsed)) {
    throw new Error('.dsc project must be a JSON object');
  }
  return parsed;
}

interface RowInfo {
  index: number;
  row: Dict;
  beatSeconds: number;
  rowSamples: number;
  startSamples: number;
}

export function interpretProject(
  project: Dict,
  frontendData: PhonemizerData,
  totalSamplesLimit?: number,
): SynthesisPlan {
  const rows = project['声乐曲'];
  if (!Array.isArray(rows)) {
    throw new Error('missing 声乐曲 array');
  }
  const warnings: string[] = [];
  const rowInfos: RowInfo[] = [];
  let cursorSamples = 0;
  let baseStartSamples = 0;
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (!isDict(row)) continue;
    let bpm = num(row['每分钟拍数'], DEFAULT_BPM);
    if (bpm <= 0) bpm = DEFAULT_BPM;
    const beatSeconds = 60 / bpm;
    const rawNotes = row['音符'];
    const notes = Array.isArray(rawNotes) ? rawNotes : [];
    let totalBeats = 0;
    for (const note of notes) {
      if (!isDict(note)) continue;
      totalBeats += Math.max(0, num(note['时长']));
    }
    const rowSamples = Math.round(totalBeats * beatSeconds * SAMPLE_RATE);
    const follow = truthy(row['跟随上一行一起播放']);
    let startSamples: number;
    if (follow) {
      startSamples = baseStartSamples;
    } else {
      startSamples = cursorSamples;
      baseStartSamples = startSamples;
      cursorSamples += rowSamples;
    }
    rowInfos.push({ index, row, beatSeconds, rowSamples, startSamples });
  }
  let totalSamples = cursorSamples;
  if (totalSamples <= 0) totalSamples = 16000;
  if (totalSamplesLimit !== undefined && totalSamplesLimit > 0) {
    totalSamples = Math.min(totalSamples, totalSamplesLimit);
  }
  const totalSeconds = totalSamples / SAMPLE_RATE;
  const requests: SynthesisRequest[] = [];
  const rowLanes: RowLanePlan[] = [];
  const spectra = new Map<Dict, ReturnType<typeof readThickness>>();
  for (const info of rowInfos) {
    const { row } = info;
    if (truthy(row['纯音乐'])) continue;
    const tone = resolveTone(project, row);
    let timbre: TimbreCurves | undefined;
    let spectrum: ReturnType<typeof readThickness>;
    let recording: SynthesisRequest['recording'];
    let voice: VoiceParams;
    if (tone === null) {
      warnings.push(`row ${info.index}: no tone, using fallback timbre`);
      ({ timbre, voice } = fallbackTimbre());
    } else {
      const rawTimbre = tone['音色'];
      if (tone['类型'] === '厚度') {
        if (!spectra.has(tone)) {
          spectra.set(tone, readThickness(isDict(rawTimbre) ? rawTimbre.数据 : undefined));
        }
        spectrum = spectra.get(tone);
        voice = voiceParams(tone);
      } else if (tone['类型'] === '攫取') {
        recording = captureInput(isDict(rawTimbre) ? rawTimbre : {});
        voice = voiceParams(tone);
      } else if (!isDict(rawTimbre)) {
        warnings.push(
          `row ${info.index}: tone ${JSON.stringify(textOrEmpty(tone['名称']))} has no 音色 curves, using fallback`,
        );
        ({ timbre, voice } = fallbackTimbre());
      } else {
        timbre = convertTimbreCurves(rawTimbre);
        voice = voiceParams(tone);
      }
    }
    const rowResult = rowNotes(info.index, 0, row, info.beatSeconds, frontendData);
    if (rowResult.notes.length === 0) continue;
    const techniques = rowTechniques(0, row, info.beatSeconds);
    const notesSorted = [...rowResult.notes].sort((a, b) => a.start_seconds - b.start_seconds);
    const requestIndex = requests.length;
    requests.push({
      format: 'supercharm-synthesis-request-v1',
      sample_rate: SAMPLE_RATE,
      total_seconds: info.rowSamples / SAMPLE_RATE,
      notes: notesSorted,
      ...(rowResult.hasTies ? { pitch_notes: rowResult.pitchNotes } : {}),
      voice,
      ...(spectrum
        ? { recorded_timbre: spectrum }
        : tone?.['类型'] === '厚度'
          ? { unsupportedThickness: textOrEmpty(tone['名称']) }
          : recording ? { recording } : { timbre }),
      timbre_filter: tone !== null ? timbreFilter(tone) : null,
      techniques,
      clear_consonant_gain: Math.max(0, num(row['声乐曲清擦相对音量'], 1.0)),
      following_transitions: rowResult.following,
      core_continuations: rowResult.coreContinuations,
      baked_stages: rowResult.bakedStages,
      phoneme_specs: rowResult.phonemeSpecs,
    });
    rowLanes.push({
      row_index: info.index,
      request_index: requestIndex,
      start_sample: info.startSamples,
      start_seconds: info.startSamples / SAMPLE_RATE,
      row_samples: info.rowSamples,
      volume: Math.max(0, num(row['声乐曲音量'], 0.84)),
      techniques,
    });
  }
  const instruments: InstrumentRowPlan[] = [];
  for (const info of rowInfos) {
    if (!truthy(info.row['纯音乐'])) continue;
    const instrumentRow = instrumentRowFromRaw(
      info.row,
      info.index,
      info.startSamples / SAMPLE_RATE,
      info.rowSamples / SAMPLE_RATE,
    );
    if (instrumentRow && instrumentRow.notes.some((note) => !note.rest)) {
      instruments.push(instrumentRow);
    }
  }
  return { totalSamples, totalSeconds, requests, rowLanes, instruments, warnings };
}
