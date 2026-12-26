export interface G2PSyllable {
  rest: boolean;
  display: string;
  origin: string;
  native: string;
  onset: string;
  nucleus: string;
  coda: string;
  leftAux: string;
  rightAux: string;
  continuation: number;
  wordEnd: boolean;
  auxDisplay: string;
  tieAfter: number;
  duplicateSeq: number;
  position: number;
  /** Backend-neutral phoneme sequence, when the engine can provide one directly. */
  phonemes?: string[];
  /** Engine-specific extras that must not leak into shared editor fields. */
  raw?: Record<string, unknown>;
}

export interface G2PSyllableRequest {
  text: string;
  language: string;
  row?: Record<string, unknown>;
}

export interface G2PApplyToRowRequest {
  row: Record<string, unknown>;
  text: string;
  language: string;
}

export interface G2PEngineCapabilities {
  languages: readonly string[];
  supportsRowEditing: boolean;
  supportsLegacyPronunciation: boolean;
  supportsInlineTies: boolean;
}

/**
 * A G2P provider turns lyric text into pronunciation syllables. It is intentionally
 * independent from any synthesis backend: an editor or backend selects an engine
 * through the registry instead of importing a concrete tokenizer.
 */
export interface G2PEngine {
  readonly id: string;
  readonly name: string;
  readonly provider: string;
  readonly capabilities: G2PEngineCapabilities;
  init(): Promise<void>;
  isReady(): boolean;
  analyzeLyrics(request: G2PSyllableRequest): G2PSyllable[];
  /** Fill an editable .dsc-style row when this engine supports the frontend editor format. */
  applyToRow?(request: G2PApplyToRowRequest): Record<string, unknown>[];
  /** Opaque runtime assets for paired backend adapters (for example SuperCharm tables). */
  getRuntimeData?<T = unknown>(): T | null;
  dispose?(): void;
}
