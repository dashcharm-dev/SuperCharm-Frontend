import type { G2PEngine } from '../g2p/types';
import type { InstrumentRowPlan, RowLanePlan } from '../types';

export interface BackendPrepareContext {
  g2pEngine: G2PEngine;
  /** Optional pre-resolved assets for tests or headless callers. */
  g2pData?: unknown;
  sampleRate?: number;
}

export interface BackendCapabilities {
  languages: readonly string[];
  supportsSinging: boolean;
  supportsInstrumentRows: boolean;
  supportsPhonemeControl: boolean;
  supportsPitchCurve: boolean;
  supportsMultiSpeaker: boolean;
  voicebankFormats: readonly string[];
  requestFormat: string;
}

export interface BackendPlanStats {
  lanes: number;
  notes: number;
}

/**
 * Shared plan envelope. The timeline/mixing fields are backend-neutral; each
 * request entry is opaque to the editor and only interpreted by the adapter
 * that produced it.
 */
export interface BackendPlan {
  backendId: string;
  totalSamples: number;
  totalSeconds: number;
  requests: unknown[];
  rowLanes: RowLanePlan[];
  instruments: InstrumentRowPlan[];
  warnings: string[];
  stats: BackendPlanStats;
  meta?: Record<string, unknown>;
}

export interface BackendSynthesisOptions {
  signal?: AbortSignal;
}

/**
 * A singing-synthesis backend adapter converts a project into backend-specific
 * requests and sends each request to its local bridge endpoint.
 * DiffSinger, UTAU/OpenUtau resamplers, etc. plug in by implementing this contract.
 */
export interface SynthesisBackend {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly capabilities: BackendCapabilities;
  readonly defaultG2PEngineId: string;
  prepare(project: Record<string, unknown>, context: BackendPrepareContext): BackendPlan;
  synthesizeRequest(request: unknown, options?: BackendSynthesisOptions): Promise<Blob>;
  health?(): Promise<{ ok: boolean; detail: string }>;
}
