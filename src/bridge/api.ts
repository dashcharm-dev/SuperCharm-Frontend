export interface HealthResult {
  ok: boolean;
  detail: string;
}

export async function requestHealth(): Promise<HealthResult> {
  try {
    const response = await fetch('/api/health', { headers: { Accept: 'application/json' } });
    if (!response.ok) {
      return { ok: false, detail: `HTTP ${response.status}` };
    }
    const data: unknown = await response.json();
    return { ok: true, detail: JSON.stringify(data).slice(0, 160) };
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : String(error) };
  }
}

export interface MidiSynthesisRequest {
  format: 'supercharm-midi-request-v1';
  bpm: number;
  program: number;
  pitch_override: number | null;
  notes: Array<{
    midi: number;
    duration_beats: number;
    rest: boolean;
    early_end_beats: number;
  }>;
}

export async function requestMidiSynthesis(request: MidiSynthesisRequest): Promise<Int16Array> {
  const response = await fetch('/api/midi-synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload.error) message = payload.error;
    } catch {
      // keep status-only message
    }
    throw new Error(message);
  }
  const buffer = await response.arrayBuffer();
  const evenLength = buffer.byteLength - (buffer.byteLength % 2);
  return new Int16Array(buffer.slice(0, evenLength));
}

export async function requestSynthesis(request: unknown): Promise<Blob> {
  const response = await fetch('/api/synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload.error) message = payload.error;
    } catch {
      // keep status-only message
    }
    throw new Error(message);
  }
  return response.blob();
}
