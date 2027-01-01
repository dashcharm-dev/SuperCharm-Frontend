import { afterEach, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { usePlayback } from '../src/composables/usePlayback';
import { encodeWavPcm16, decodeWavPcm16 } from '../src/core/wav';
import { requestBackendSynthesis, requestMidiSynthesis } from '../src/bridge/api';
import type { RowView } from '../src/core/rows';

vi.mock('../src/bridge/api', () => ({ requestBackendSynthesis: vi.fn(), requestMidiSynthesis: vi.fn() }));
vi.mock('../src/core/backends/registry', () => ({
  getSynthesisBackend: () => ({
    id: 'test', name: 'SuperCharm',
    synthesizeRequest: (request: unknown) => requestBackendSynthesis('test', request),
  }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

function setup(starts = [16000, 0], singerId: number | null = 1) {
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
  const finish = (rate = 16000, samples = new Int16Array(rate).fill(1000)) =>
    pending.shift()!(new Blob([encodeWavPcm16(samples, rate).buffer as ArrayBuffer]));
  const plan = ref({
    backendId: 'test', totalSamples: 32000, totalSeconds: 2, instruments: [],
    requests: starts.map((_, i) => ({ total_seconds: 1, notes: [{ midi: 60 + i }] })),
    rowLanes: starts.map((start, i) => ({ row_index: i, request_index: i, start_sample: start,
      start_seconds: start / 16000, volume: 1, techniques: [] })),
  });
  const rows = ref(starts.map((start, index) => ({ index, notes: [], techniques: [],
    startSeconds: start / 16000, endSeconds: start / 16000 + 1 })));
  const exportBlob = ref<Blob | null>(null);
  const currentTime = ref(0);
  const openPanel = vi.fn();
  const synthInfo = ref('');
  const statusText = ref('');
  const playback = usePlayback({
    plan, rows, exportBlob, openPanel, mode: ref('vocal'), techniqueView: ref('notes'),
    t: (key: string) => key === 'panel.synthesisRow' ? 'Row {row}' : key,
    effectiveRowSingerId: () => singerId, rowUsesLocalSinger: () => singerId !== null,
    instrumentSoloSamples: new Map(), stopPreview: vi.fn(), rowConverting: ref(null),
    busy: ref(false), converting: ref(false), statusText, beatMode: ref(false),
    projectDocument: ref({}), diffSettings: ref({}), exportUrl: ref(null), synthInfo,
    mixedSamplesCache: ref(null), waveformVersion: ref(0), convertedRows: ref({}),
    currentTime, soloRowIndex: ref(null), isPlaying: ref(false),
  });
  return { playback, request, pending, finish, startsAt, stopped, exportBlob, openPanel, rows, buffers, currentTime, plan, synthInfo, statusText };
}

it('renders only the selected SuperCharm lane, preserving its timeline position', async () => {
  const x = setup([16000, 16000], null);
  const row = x.rows.value[1] as unknown as RowView;
  const run = x.playback.playRow(row);
  expect(x.request).toHaveBeenCalledTimes(1);
  expect(x.request.mock.calls[0][1]).toMatchObject({ notes: [{ midi: 61 }] });
  x.finish();
  await run;
  expect(x.openPanel).not.toHaveBeenCalled();
  expect(x.buffers[0]).toHaveLength(16000);
  expect(x.currentTime.value).toBe(1);
  const all = x.playback.convertAll();
  x.finish();
  await all;
  const mix = x.exportBlob.value!;
  const summary = x.synthInfo.value;
  expect(summary).toContain('32000');
  const wav = decodeWavPcm16(await mix.arrayBuffer());
  expect(wav.samples[16000]).toBeGreaterThan(1500);
  await x.playback.playRow(row);
  expect(x.buffers[1]).toEqual(x.buffers[0]);
  expect(x.exportBlob.value).toBe(mix);
  expect(x.synthInfo.value).toBe(summary);
  expect(x.request).toHaveBeenCalledTimes(2);
});

it('isolates a MIDI solo and reports the affected row on failure', async () => {
  const x = setup([0, 0], null);
  Object.assign(x.plan.value, { instruments: [0, 1].map(index => ({
    row_index: index, bpm: 120, slots: [{ program: index, slot_index: 0 }], notes: [],
  })) });
  vi.mocked(requestMidiSynthesis).mockRejectedValue(new Error('unavailable'));
  await x.playback.playRow({ ...x.rows.value[1], pureMusic: true } as unknown as RowView);
  expect(x.request).not.toHaveBeenCalled();
  expect(requestMidiSynthesis).toHaveBeenCalledTimes(1);
  expect(requestMidiSynthesis).toHaveBeenCalledWith(expect.objectContaining({ program: 1 }));
  expect(x.openPanel.mock.calls.flat().join(' ')).toMatch(/Row 2.*MIDI.*unavailable/s);
});

it('identifies the failing project row and keeps the original diagnostic', async () => {
  const x = setup([16000, 0], null);
  x.request.mockRejectedValueOnce(new Error('missing phone for note n7'));
  await x.playback.convertRow(x.rows.value[1] as unknown as RowView);
  expect(x.openPanel).toHaveBeenCalledWith('panel.synthesizeFailed', 'Row 2 · SuperCharm\nmissing phone for note n7');
  expect(x.exportBlob.value).toBeNull();
});

it('shares an in-flight SuperCharm request between identical lanes without dropping either voice', async () => {
  const x = setup([0, 0], null);
  x.plan.value.requests[1] = x.plan.value.requests[0];
  const run = x.playback.convertAll();
  expect(x.request).toHaveBeenCalledTimes(1);
  x.finish();
  await run;
  expect(decodeWavPcm16(await x.exportBlob.value!.arrayBuffer()).samples[0]).toBeGreaterThan(1500);
});

it('reuses the other 99 vocal rows after a single edit in a long project', async () => {
  const x = setup(Array(100).fill(0), null);
  const wav = new Blob([encodeWavPcm16(new Int16Array(16000), 16000).buffer as ArrayBuffer]);
  x.request.mockResolvedValue(wav);
  await x.playback.convertAll();
  expect(x.request).toHaveBeenCalledTimes(100);
  x.playback.clearExport();
  x.plan.value.requests[0].notes[0].midi = 42;
  await x.playback.convertAll();
  expect(x.openPanel).not.toHaveBeenCalled();
  expect(x.request).toHaveBeenCalledTimes(101);
});

it('counts completed tasks and ignores late progress after cancellation', async () => {
  const x = setup([0, 16000], null);
  const run = x.playback.convertAll();
  expect(x.statusText.value).toContain('0/2');
  x.finish();
  await vi.waitFor(() => expect(x.statusText.value).toContain('1/2'));
  x.playback.cancelConvert();
  x.finish();
  await run;
  expect(x.statusText.value).toBe('');
});

it('bounds native clients and stops submitting queued rows on cancellation', async () => {
  const x = setup(Array.from({ length: 20 }, (_, i) => i * 16000), null);
  const run = x.playback.convertAll();
  expect(x.pending).toHaveLength(6);
  x.playback.cancelConvert();
  while (x.pending.length) x.finish();
  await run;
  expect(x.request).toHaveBeenCalledTimes(6);
  expect(x.exportBlob.value).toBeNull();
  expect(x.openPanel).not.toHaveBeenCalled();
});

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

it.each([[44100, 44100], [16000, 48000], [48000, 16000], [44100, 48000]])(
  'preserves high frequencies and timing across %i and %i Hz phrases', async (first, second) => {
    const x = setup();
    const run = x.playback.playAll();
    const tone = (rate: number) => Int16Array.from({ length: rate }, (_, i) =>
      Math.round(4000 * Math.sin(2 * Math.PI * (rate === 16000 ? 1000 : 12000) * i / rate)));
    x.finish(first, tone(first));
    await vi.waitFor(() => expect(x.startsAt).toEqual([0]));
    x.finish(second, tone(second));
    await run;
    const wav = decodeWavPcm16(await x.exportBlob.value!.arrayBuffer());
    const rate = Math.max(first, second);
    expect(wav.sampleRate).toBe(rate);
    expect(wav.samples).toHaveLength(2 * rate);
    expect(x.startsAt).toEqual([0, 1]);
    expect(x.buffers.map(b => b.length)).toEqual([first, rate]);
    for (const [pos, source] of [first, second].entries()) {
      const frequency = source === 16000 ? 1000 : 12000;
      let correlation = 0;
      for (let i = 0; i < rate; i++) {
        correlation += wav.samples[pos * rate + i] * Math.sin(2 * Math.PI * frequency * i / rate);
      }
      expect(2 * correlation / rate).toBeGreaterThan(3500);
    }
  },
);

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
