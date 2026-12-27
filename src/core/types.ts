export type PhonemeRole = 'O' | 'N' | 'C';

export interface PhonemeSpec {
  sym: string;
  role: PhonemeRole;
  natural?: number;
  stretch?: number;
}

export interface PhonemeFields {
  onset?: string;
  nucleus?: string;
  coda?: string;
  left_aux?: string;
  right_aux?: string;
}

export interface G2pSyllable {
  syms?: unknown[];
  roles?: unknown[];
  [key: string]: unknown;
}

export interface G2pTable {
  syllables?: Record<string, G2pSyllable>;
  symbolNatural?: Record<string, number>;
  symbolStretch?: Record<string, number>;
  [key: string]: unknown;
}

export interface StageTemplateAnchor {
  X?: number;
  Y?: number;
  LeftDx?: number;
  LeftDy?: number;
  RightDx?: number;
  RightDy?: number;
}

export interface StageTemplateStage {
  key: string;
  stageType: string;
  geo: number;
  cfGeo?: number;
  preVoicedGeo?: number;
  placement?: string;
  idx?: number;
  startKey: string;
  endKey: string;
  cfl?: boolean;
  ctr?: boolean;
  ift?: boolean;
  sct?: number;
  ect?: number;
  scf?: number;
  ecf?: number;
  vol?: StageTemplateAnchor[];
}

export interface StageTemplate {
  stages: StageTemplateStage[];
  totalGeo?: number;
}

export interface PinyinResources {
  pinyinDict: Record<string, string>;
  pinyinPhrases: Record<string, string>;
  chineseSimplified: Record<string, string>;
}

export type EnglishWordSyllable = [string, string, string, string, string, string];

export interface PhonemizerData {
  g2p: G2pTable;
  lexicon: Record<string, unknown>;
  symbolNatural: Record<string, number>;
  symbolStretch: Record<string, number>;
  alphabet: string[];
  stageTemplates?: Record<string, StageTemplate>;
  pinyin?: PinyinResources;
  englishWords?: Map<string, EnglishWordSyllable[]>;
  cantoneseWords?: Map<string, string>;
}

export interface TimbreValuePoint {
  harmonic: number;
  value: number;
}

export interface TimbreFrequencyPoint {
  harmonic: number;
  min_value: number;
  max_value: number;
}

export interface TimbreValueCurve {
  min_value: number;
  max_value: number;
  points: TimbreValuePoint[];
}

export interface TimbreFrequencyCurve {
  min_value: number;
  max_value: number;
  points: TimbreFrequencyPoint[];
}

export interface TimbreCurves {
  amplitude: TimbreValueCurve;
  amplitude_speed: TimbreValueCurve;
  amplitude_random: TimbreValueCurve;
  frequency: TimbreFrequencyCurve;
  frequency_speed: TimbreValueCurve;
  frequency_random: TimbreValueCurve;
}

export interface VoiceParams {
  formant_width: number;
  high_formant_shift: number;
  height: number;
  preserve_low_harmonics: boolean;
  first_harmonic_gain: number;
  second_harmonic_gain: number;
  filter_follows_frequency: boolean;
}

export interface TimbreFilterPoint {
  start_x: number;
  peak_x: number;
  end_x: number;
  left_sharp: number;
  right_sharp: number;
  peak: number;
  increase: boolean;
}

export type TimbreFilterValue =
  | null
  | number[]
  | { harmonic: true; points: TimbreFilterPoint[] };

export interface SynthesisNote {
  id: string;
  lyric: string;
  midi: number;
  start_seconds: number;
  end_seconds: number;
  transition_left_seconds: number;
  transition_right_seconds: number;
  attack_seconds: number;
  release_seconds: number;
  put_clear_in_previous_note: boolean;
  coda_stage: boolean;
  early_end_seconds?: number;
}

export interface SynthesisPitchNote {
  midi: number;
  start_seconds: number;
  end_seconds: number;
  transition_left_seconds: number;
  transition_right_seconds: number;
}

export interface TechniqueEvent {
  type: string;
  start: number;
  end: number;
  peak: number;
  rate: number;
  phase: number;
  sharp: number;
  peak_at: number;
  increase: boolean;
  sine_ratio: number;
  strength_increase?: boolean | null;
  rate_gradient?: number;
  echo_delay_seconds?: number;
  echo_duration_seconds?: number;
  echo_start_freq?: number;
  echo_end_freq?: number;
  echo_shape?: number;
  beat_seconds?: number;
}

export interface VolumeEnvelopeAnchor {
  x: number;
  y: number;
  left_dx: number;
  left_dy: number;
  right_dx: number;
  right_dy: number;
}

export interface BakedStageSegment {
  start_key: string;
  end_key: string;
  type: string;
  duration: number;
  continues: boolean;
  to_continue: boolean;
  clear_duration?: number;
  pre_voiced_duration?: number;
  start_control_time?: number;
  start_control_freq?: number;
  end_control_time?: number;
  end_control_freq?: number;
  start_influence?: number;
  end_influence?: number;
  start_influencer?: string;
  end_influencer?: string;
  volume_envelope?: VolumeEnvelopeAnchor[];
}

export interface FollowingTransition {
  enabled: boolean;
  duration: number;
  continues_from_left: boolean;
  continues_to_right: boolean;
  start_key: string;
  end_key: string;
}

export interface CoreContinuation {
  from_left: boolean;
  to_right: boolean;
}

export interface SynthesisRequest {
  format: 'supercharm-synthesis-request-v1';
  sample_rate: 16000;
  total_seconds: number;
  notes: SynthesisNote[];
  pitch_notes?: SynthesisPitchNote[];
  voice: VoiceParams;
  timbre?: TimbreCurves;
  unsupportedThickness?: string;
  recording?: import('./timbreGrab').CaptureInput;
  recorded_timbre?: ReturnType<typeof import('./thickness').readThickness> | Awaited<ReturnType<typeof import('./timbreGrab').decodeCapture>>;
  timbre_filter: TimbreFilterValue;
  techniques: TechniqueEvent[];
  clear_consonant_gain: number;
  following_transitions: Record<string, FollowingTransition>;
  core_continuations: Record<string, CoreContinuation>;
  baked_stages: Record<string, { core: BakedStageSegment[] }>;
  phoneme_specs: Record<string, PhonemeSpec[]>;
}

export interface InstrumentSlotPlan {
  slot_index: number;
  program: number;
  pitch_override: number | null;
}

export interface InstrumentNotePlan {
  midi: number;
  duration_beats: number;
  rest: boolean;
  early_end_beats: number;
}

export interface InstrumentTechniquePlan {
  type: string;
  start: number;
  peak_at: number;
  end: number;
  peak: number;
  sharp: number;
  strength_increase: boolean | null;
  echo_delay_seconds: number;
  echo_duration_seconds: number;
  echo_start_freq: number;
  echo_end_freq: number;
  echo_shape: number;
}

export interface InstrumentRowPlan {
  row_index: number;
  start_seconds: number;
  total_seconds: number;
  bpm: number;
  volume: number;
  slots: InstrumentSlotPlan[];
  notes: InstrumentNotePlan[];
  techniques: InstrumentTechniquePlan[];
}

export interface RowLanePlan {
  row_index: number;
  request_index: number;
  start_sample: number;
  start_seconds: number;
  row_samples: number;
  volume: number;
  techniques: TechniqueEvent[];
}

export interface SynthesisPlan {
  totalSamples: number;
  totalSeconds: number;
  requests: SynthesisRequest[];
  rowLanes: RowLanePlan[];
  instruments: InstrumentRowPlan[];
  warnings: string[];
}
