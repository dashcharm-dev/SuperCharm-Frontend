import { afterEach, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { usePlayback } from '../src/composables/usePlayback';
import { encodeWavPcm16, decodeWavPcm16 } from '../src/core/wav';
import { requestBackendSynthesis } from '../src/bridge/api';
import type { RowView } from '../src/core/rows';

vi.mock('../src/bridge/api', () => ({ requestBackendSynthesis: vi.fn() }));
vi.mock('../src/core/backends/registry', () => ({ getSynthesisBackend: () => ({ id: 'test' }) }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

function setup(starts = [16000, 0]) {
  const startsAt: number[] = [];
  const buffers: Float32Array[] = [];
  const stopped = vi.fn();
  class Context {
    currentTime = 0;
    createBuffer(_: number, length: number, rate: number) {
      const data = new Float32Array(length);
      buffers.push(data);
      return { duration: length / rate, getChannelData: () => data };
    }
    createBufferSource() {
      return { start: (when: number) => startsAt.push(when), connect() {}, disconnect() {}, stop: stopped };
    }
  }
  vi.stubGlobal('window', { AudioContext: Context });
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const pending: Array<(blob: Blob) => void> = [];
  const request = vi.mocked(requestBackendSynthesis);
  request.mockImplementation(() => new Promise(resolve => pending.push(resolve)));
  const finish = () => pending.shift()!(new Blob([encodeWavPcm16(new Int16Array(16000).fill(1000), 16000).buffer as ArrayBuffer]));
  const plan = ref({
    backendId: 'test', totalSamples: 32000, totalSeconds: 2, instruments: [],
    requests: starts.map((_, i) => ({ total_seconds: 1, notes: [{ midi: 60 + i }] })),
    rowLanes: starts.map((start, i) => ({ row_index: i, request_index: i, start_sample: start,
      start_seconds: start / 16000, volume: 1, techniques: [] })),
  });
  const rows = ref(starts.map((start, index) => ({ index, notes: [], techniques: [],
    startSeconds: start / 16000, endSeconds: start / 16000 + 1 })));
  const exportBlob = ref<Blob | null>(null);
  const openPanel = vi.fn();
  const playback = usePlayback({
    plan, rows, exportBlob, openPanel, mode: ref('vocal'), techniqueView: ref('notes'),
    t: (key: string) => key, effectiveRowSingerId: () => 1, rowUsesLocalSinger: () => true,
    instrumentSoloSamples: new Map(), stopPreview: vi.fn(), rowConverting: ref(null),
    busy: ref(false), converting: ref(false), statusText: ref(''), beatMode: ref(false),
    projectDocument: ref({}), diffSettings: ref({}), exportUrl: ref(null), synthInfo: ref(''),
    mixedSamplesCache: ref(null), waveformVersion: ref(0), convertedRows: ref({}),
    currentTime: ref(0), soloRowIndex: ref(null), isPlaying: ref(false),
  });
  return { playback, request, pending, finish, startsAt, stopped, exportBlob, openPanel, rows, buffers };
}

it('plays a finished prefix in timeline order before the final WAV exists', async () => {
  const x = setup();
  const run = x.playback.playAll();
  expect(x.request).toHaveBeenCalledTimes(1);
  expect(x.request.mock.calls[0][1]).toMatchObject({ notes: [{ midi: 61 }] });
  x.finish();
  await vi.waitFor(() => expect(x.startsAt).toEqual([0]));
  expect(x.exportBlob.value).toBeNull();
  x.finish();
  await run;
  expect(x.openPanel).not.toHaveBeenCalled();
  expect(x.startsAt).toEqual([0, 1]);
  const wav = decodeWavPcm16(await x.exportBlob.value!.arrayBuffer());
  expect(wav.samples.length).toBe(32000);
  expect(x.buffers[1][0]).toBe(wav.samples[16000] / 32768);
});

it('waits for overlapping voices and lets play join a conversion', async () => {
  const x = setup([0, 0, 16000]);
  const run = x.playback.convertAll();
  x.finish();
  await vi.waitFor(() => expect(x.request).toHaveBeenCalledTimes(2));
  await x.playback.playAll();
  expect(x.startsAt).toEqual([]);
  x.finish();
  await vi.waitFor(() => expect(x.startsAt).toEqual([0]));
  expect(x.buffers[0][0]).toBeGreaterThan(1500 / 32768);
  x.playback.cancelConvert();
  x.finish();
  await run;
  expect(x.stopped).toHaveBeenCalled();
  expect(x.exportBlob.value).toBeNull();
});

it('only renders the selected row and reuses it for the complete mix', async () => {
  const x = setup();
  const row = x.playback.convertRow(x.rows.value[1] as unknown as RowView);
  x.finish();
  await row;
  expect(x.openPanel).not.toHaveBeenCalled();
  expect(x.exportBlob.value).toBeNull();
  const all = x.playback.convertAll();
  await vi.waitFor(() => expect(x.pending.length).toBe(1));
  x.finish();
  await all;
  expect(x.request).toHaveBeenCalledTimes(2);
  expect(x.exportBlob.value).not.toBeNull();
});
it('cancels before starting any later requests', async () => {
  const x = setup([0, 16000, 32000]);
  const run = x.playback.playAll();
  x.playback.cancelSynthesis();
  x.finish();
  await run;
  expect(x.request).toHaveBeenCalledTimes(1);
  expect(x.startsAt).toEqual([]);
  expect(x.exportBlob.value).toBeNull();
});

it('stopping playback does not restart audio when conversion finishes', async () => {
  const x = setup();
  const run = x.playback.playAll();
  x.finish();
  await vi.waitFor(() => expect(x.startsAt).toEqual([0]));
  x.playback.stopPlayback();
  x.finish();
  await run;
  expect(x.startsAt).toEqual([0]);
  expect(x.exportBlob.value).not.toBeNull();
});

it('joins a still-running request after cancel and restart', async () => {
  const x = setup();
  const oldRun = x.playback.playAll();
  x.playback.cancelSynthesis();
  const newRun = x.playback.playAll();
  expect(x.request).toHaveBeenCalledTimes(1);
  x.finish();
  await oldRun;
  await vi.waitFor(() => expect(x.pending.length).toBe(1));
  x.finish();
  await newRun;
  expect(x.request).toHaveBeenCalledTimes(2);
  expect(x.startsAt).toEqual([0, 1]);
});
