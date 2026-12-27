import { t } from '../../i18n';
import { decodeCapture } from '../timbreGrab';
import { requestBackendSynthesis, requestHealth } from '../../bridge/api';
import { interpretProject } from '../dsc';
import type { PhonemizerData, SynthesisRequest } from '../types';
import type { BackendPlan, BackendPrepareContext, SynthesisBackend } from './types';

const SUPERCHARM_LANGUAGES = ['chinese', 'english', 'japanese', 'cantonese'] as const;

function resolvePhonemizerData(context: BackendPrepareContext): PhonemizerData {
  if (context.g2pData && typeof context.g2pData === 'object') {
    return context.g2pData as PhonemizerData;
  }
  const runtime = context.g2pEngine.getRuntimeData?.<PhonemizerData>();
  if (!runtime) {
    throw new Error(`G2P engine "${context.g2pEngine.id}" has no loaded runtime data`);
  }
  return runtime;
}

/**
 * Built-in adapter for SuperCharm.exe. `.dsc` -> SuperCharm request conversion
 * remains in core/dsc.ts; this file is the boundary between the editor and the
 * backend-specific request/transport details.
 */
export const superCharmBackend: SynthesisBackend = {
  id: 'supercharm',
  name: 'SuperCharm',
  kind: 'singing-synthesis',
  capabilities: {
    languages: SUPERCHARM_LANGUAGES,
    supportsSinging: true,
    supportsInstrumentRows: true,
    supportsPhonemeControl: true,
    supportsPitchCurve: true,
    supportsMultiSpeaker: false,
    voicebankFormats: ['supercharm-voicebank'],
    requestFormat: 'supercharm-synthesis-request-v1',
  },
  defaultG2PEngineId: 'dashichang',
  prepare(project: Record<string, unknown>, context: BackendPrepareContext): BackendPlan {
    const data = resolvePhonemizerData(context);
    const plan = interpretProject(project, data);
    const notes = plan.requests.reduce((sum, request) => sum + request.notes.length, 0);
    return {
      backendId: 'supercharm',
      totalSamples: plan.totalSamples,
      totalSeconds: plan.totalSeconds,
      requests: plan.requests,
      rowLanes: plan.rowLanes,
      instruments: plan.instruments,
      warnings: plan.warnings,
      stats: {
        lanes: plan.requests.length + plan.instruments.length,
        notes,
      },
    };
  },
  async synthesizeRequest(request, options) {
    const { recording, unsupportedThickness, ...payload } = request as SynthesisRequest;
    if (unsupportedThickness !== undefined) {
      throw new Error(t('tool.unsupportedThickness') + ' · ' + unsupportedThickness);
    }
    if (recording) payload.recorded_timbre = await decodeCapture(recording);
    return requestBackendSynthesis('supercharm', payload, options);
  },
  async health() {
    return requestHealth();
  },
};
