export interface MidiNoteRequest {
  midi: number;
  duration_beats: number;
  rest: boolean;
  early_end_beats: number;
}

export interface MidiRequest {
  bpm: number;
  program: number;
  pitch_override: number | null;
  notes: MidiNoteRequest[];
}

export interface MidiConfig {
  exe: string;
  sf2: string;
}

export function resolveMidiConfig(overrides?: { timidity?: string; sf2?: string }): MidiConfig;
export function buildMidi(request: MidiRequest): Buffer;
export function runTiMidity(midiBuffer: Buffer, config?: MidiConfig): Promise<Buffer>;
export function synthesizeMidiRequest(request: MidiRequest): Promise<Buffer>;
