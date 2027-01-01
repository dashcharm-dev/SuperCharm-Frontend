import { PhrasePlayer, playbackOrder } from '../core/phrasePlayer';
import { timingPayload, storeTimings } from '../core/diffTiming';
import type { LocalSinger } from './useLocalSingers';
import type { BackendPlan } from '../core/backends/types';
import type { InstrumentRowPlan } from '../core/types';
import type { GlobalLane } from '../core/globalAudio';
import type { RowView } from '../core/rows';
import { applyAmplitudeEnvelope, applyEcho, softLimitSample } from '../core/exportChain';
import { asDict } from '../core/values';
import { autoComposeProject } from '../core/autocompose';
import { buildMidiFile } from '../core/midiExport';
import { buildRowViews } from '../core/rows';
import { buildSimplifiedProject } from '../core/simpleExport';
import { buildUfdata } from '../core/ufdata';
import { crossfadeVoice, echoLength, localDynamics } from '../core/localEffects';
import { upsample, upsampleSinger } from '../core/upsample';
import { AUDIO_RATE, decodeGlobalAudio, mixGlobalAudio } from '../core/globalAudio';
import { decodeWavPcm16, encodeWavPcm16, type DecodedWav } from '../core/wav';
import { SynthesisCache } from '../core/synthesisCache';
import { downloadBlob, saveLegacyTextFile } from '../core/download';
import { getActiveG2PEngine } from '../core/g2p/registry';
import { getActiveSynthesisBackend, getSynthesisBackend } from '../core/backends/registry';
import { mixInstrumentRow } from '../core/midi';
import { nextTick, watch, type Ref } from 'vue';
import { normalizeBeatData } from '../core/beatData';
import { parseDscText } from '../core/dsc';
import { importTips } from '../core/importTips';
import { requestBackendSynthesis, requestHealth, requestMidiSynthesis } from '../bridge/api';
import { samplePitch } from '../core/pitchCurve';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PlaybackDeps = Record<string, any>;

export function usePlayback(deps: PlaybackDeps) {
  const { activeRowIndex, activeRowPlaying, applyProjectDocument, autoExpand, backendDetail, backendStatus, beatMode, busy, convertedRows, converting, currentTime, diffSettings, effectiveRowSingerId, ensureProjectDocument, exportBlob, exportName, exportUrl, fileNameForProject, isPlaying, localSlots, mode, openPanel, pushProjectHistory, refreshProjectPlan, renderBeats, rowConverting, rowUsesLocalSinger, showDownloadMenu, soloRowIndex, songTitle, statusText, stopPreview, synthInfo, t, techniqueView, waveformVersion } = deps;
  const activeRow = deps.activeRow as Ref<RowView | null>;
  const plan = deps.plan as Ref<BackendPlan | null>;
  const rows = deps.rows as Ref<RowView[]>;
  const instrumentSoloSamples = deps.instrumentSoloSamples as Map<number, Float64Array>;
  const projectDocument = deps.projectDocument as Ref<Record<string, unknown> | null>;
  const mixedSamplesCache = deps.mixedSamplesCache as Ref<{ samples: Int16Array; sampleRate: number } | null>;
  let monitorHandle: number | null = null;
  let synthRun = 0;
  let audioContext: AudioContext | null = null;
  let decodedBuffer: AudioBuffer | null = null;
  let sourceNode: AudioBufferSourceNode | null = null;
  let player: PhrasePlayer | null = null;
  let preview: { samples: Int16Array; rate: number } | null = null;
  let playbackContextStart = 0;
  const voiceCache = new SynthesisCache<DecodedWav>(512, 96 * 1024 * 1024, wav => wav.samples.byteLength);
  const midiCache = new SynthesisCache<Int16Array>(512, 32 * 1024 * 1024, pcm => pcm.byteLength);

function stopMonitor() {
  if (monitorHandle !== null) {
    cancelAnimationFrame(monitorHandle);
    monitorHandle = null;
  }
}

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

function autoExpandIfNeeded(time: number) {
  if (!autoExpand.value || !isPlaying.value) return;
  let first = -1;
  let last = -1;
  for (let i = 0; i < rows.value.length; i += 1) {
    const row = rows.value[i];
    if (row.notes.length === 0) continue;
    if (time >= row.startSeconds && time < row.endSeconds) {
      if (first === -1) first = i;
      last = i;
    }
  }
  if (first === -1) return;
  if (activeRowIndex.value < first || activeRowIndex.value > last) {
    activeRowIndex.value = first;
  }
}

function startMonitor() {
  stopMonitor();
  const step = () => {
    if (audioContext) {
      const elapsed = player?.position ?? (audioContext.currentTime - playbackContextStart);
      const duration = plan.value?.totalSeconds ?? Number.POSITIVE_INFINITY;
      currentTime.value = Math.max(0, Math.min(duration, elapsed));
      if (soloRowIndex.value === null) autoExpandIfNeeded(currentTime.value);
    }
    if (isPlaying.value) monitorHandle = requestAnimationFrame(step);
  };
  monitorHandle = requestAnimationFrame(step);
}

function stopSource() {
  player?.stop();
  player = null;
  if (!sourceNode) return;
  const node = sourceNode;
  sourceNode = null;
  node.onended = null;
  try {
    node.stop();
  } catch {
    // already stopped
  }
  node.disconnect();
}

function stopPlayback() {
  stopPreview();
  stopMonitor();
  stopSource();
  isPlaying.value = false;
  soloRowIndex.value = null;
  currentTime.value = 0;
}

function clearExport() {
  cancelSynthesis();
  stopPlayback();
  convertedRows.value = {};
  rowConverting.value = null;
  instrumentSoloSamples.clear();
  mixedSamplesCache.value = null;
  waveformVersion.value += 1;
  decodedBuffer = null;
  if (exportUrl.value) URL.revokeObjectURL(exportUrl.value);
  exportUrl.value = null;
  exportBlob.value = null;
  synthInfo.value = '';
}

function markAllRowsConverted() {
  const next: Record<number, boolean> = {};
  for (const row of rows.value) next[row.index] = true;
  convertedRows.value = next;
}

function markRowConverted(index: number) {
  convertedRows.value = { ...convertedRows.value, [index]: true };
}

async function convertAll() {
  if (busy.value || converting.value || rowConverting.value !== null) return;
  if (!plan.value) {
    openPanel(t('toolbar.convertAll'), t('panel.playHint'));
    return;
  }
  const run = ++synthRun;
  converting.value = true;
  statusText.value = t('status.synthesizing');
  try {
    await ensureSynthesized();
    if (run !== synthRun) return;
    markAllRowsConverted();
    statusText.value = synthInfo.value;
  } catch (error) {
    if (run !== synthRun) return;
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    if (run === synthRun) converting.value = false;
  }
}

async function convertRow(row: RowView) {
  if (rowConverting.value !== null || converting.value || busy.value) return;
  if (!plan.value) {
    openPanel(t('editor.convertRow'), t('panel.playHint'));
    return;
  }
  const run = ++synthRun;
  rowConverting.value = row.index;
  statusText.value = t('status.synthesizing');
  try {
    const partial = await ensureSynthesized(row);
    if (run !== synthRun) return;
    markRowConverted(row.index);
    statusText.value = partial ? t('status.synthesized') : synthInfo.value;
  } catch (error) {
    if (run !== synthRun) return;
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    if (run === synthRun) rowConverting.value = null;
  }
}

function cancelConvert() {
  if (!converting.value) return;
  if (player) stopPlayback();
  preview = null;
  synthRun++;
  converting.value = false;
  statusText.value = '';
}

function cancelSynthesis() {
  if (converting.value) {
    cancelConvert();
    return;
  }
  if (rowConverting.value !== null) {
    synthRun++;
    rowConverting.value = null;
    statusText.value = '';
    return;
  }
  if (!busy.value) return;
  if (player) stopPlayback();
  preview = null;
  synthRun++;
  busy.value = false;
  statusText.value = '';
}

async function onPickFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    statusText.value = `${t('status.parsing')} ${file.name} ...`;
    const project = parseDscText(await file.text());
    const g2pEngine = getActiveG2PEngine();
    if (!g2pEngine.isReady()) await g2pEngine.init();
    applyProjectDocument(project, { fileName: file.name, resetHistory: true });
    const result = plan.value;
    if (!result) throw new Error(t('panel.playHint'));
    exportName.value = `${file.name.replace(/\.dsc$/i, '')}.wav`;
    statusText.value = `${t('status.loaded')} ${file.name}: ${result.requests.length} ${t('status.lane')} / ${result.stats.notes} ${t('status.note')} / ${result.totalSeconds.toFixed(2)} ${t('status.second')}`;
    if (result.warnings.length > 0) {
      const tips = importTips(result.warnings, projectDocument.value ?? project, rowUsesLocalSinger);
      const messages = [];
      if (tips.missing.size) messages.push(t('panel.missingTone').replace('{count}', String(tips.missing.size)));
      if (tips.incomplete.size) messages.push(t('panel.incompleteTone').replace('{count}', String(tips.incomplete.size)));
      messages.push(...tips.other);
      if (messages.length) openPanel(t('panel.importTips'), messages.join('\n'), tips.canAdd ? tips.missing : undefined);
    }
  } catch (error) {
    statusText.value = '';
    openPanel(t('panel.openFailed'), error instanceof Error ? error.message : String(error));
  }
}

function rowError(index: number, source: string, cause: unknown) {
  const label = t('panel.synthesisRow').replace('{row}', String(index + 1));
  const detail = cause instanceof Error ? cause.message : String(cause);
  return new Error(`${label} · ${source}\n${detail}`, { cause });
}

async function synthesizeInstruments(
  instrumentRows: InstrumentRowPlan[],
  valid = () => true,
  onSlotReady?: () => void,
): Promise<Array<{ row: InstrumentRowPlan; samples: Float64Array }>> {
  if (instrumentRows.length === 0) return [];
  const rawByRow = instrumentRows.map(() => new Array<Int16Array | null>(5).fill(null));
  const tasks: Array<{
    rowPos: number;
    row: InstrumentRowPlan;
    slot: InstrumentRowPlan['slots'][number];
  }> = [];
  instrumentRows.forEach((row, rowPos) => {
    for (const slot of row.slots) tasks.push({ rowPos, row, slot });
  });
  let cursor = 0;
  const worker = async () => {
    while (cursor < tasks.length && valid()) {
      const task = tasks[cursor++];
      const request = {
        format: 'supercharm-midi-request-v1' as const,
        bpm: task.row.bpm,
        program: task.slot.program,
        pitch_override: task.slot.pitch_override,
        notes: task.row.notes.map((note) => ({
          midi: note.midi,
          duration_beats: note.duration_beats,
          rest: note.rest,
          early_end_beats: note.early_end_beats,
        })),
      };
      const key = JSON.stringify(request);
      try {
        rawByRow[task.rowPos][task.slot.slot_index] = await midiCache.getOrCreate(key, () => requestMidiSynthesis(request));
      } catch (error) {
        throw rowError(task.row.row_index, 'MIDI', error);
      }
      onSlotReady?.();
    }
  };
  await Promise.all(Array.from({ length: Math.min(2, tasks.length) }, () => worker()));
  if (!valid()) return [];
  return instrumentRows.map((row, rowPos) => ({
    row,
    samples: mixInstrumentRow(row, rawByRow[rowPos]),
  }));
}

function rawRowAt(index: number): Record<string, unknown> | null {
  const list = projectDocument.value?.声乐曲;
  const raw = Array.isArray(list) ? list[index] : null;
  return raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : null;
}

function createMix(
  sampleRate: number,
  instruments: Array<{ row: InstrumentRowPlan; samples: Float64Array }>,
  currentPlan: BackendPlan,
  rowsByIndex: Map<number, RowView>,
  imported?: GlobalLane,
  beat?: Float64Array,
  solo = false,
) {
  let length = solo ? 0 : Math.round(currentPlan.totalSamples * sampleRate / AUDIO_RATE);
  for (const instrument of instruments) {
    const start = solo ? 0 : Math.round(instrument.row.start_seconds * sampleRate);
    length = Math.max(length, start + instrument.samples.length);
  }
  if (imported && !beat && !currentPlan.requests.length && !currentPlan.instruments?.length) {
    length = Math.max(1, imported.samples.length + imported.offset);
  }
  let sum = new Float64Array(length);
  if (imported) mixGlobalAudio(sum, imported);
  if (beat) {
    for (let i = 0; i < Math.min(beat.length, sum.length); i++) sum[i] += beat[i];
  }
  for (const instrument of instruments) {
    const start = solo ? 0 : Math.round(instrument.row.start_seconds * sampleRate);
    for (let index = 0; index < instrument.samples.length; index += 1) {
      const target = start + index;
      if (target >= length) break;
      sum[target] += instrument.samples[index];
    }
  }

  function add(lane: BackendPlan['rowLanes'][number], wav: DecodedWav) {
    const channels = Math.max(1, wav.channels);
    const frameCount = Math.floor(wav.samples.length / channels);
    const row = rowUsesLocalSinger(rawRowAt(lane.row_index))
      ? rowsByIndex.get(lane.row_index)
      : undefined;
    const rowSamples = new Float64Array(row ? echoLength(frameCount, wav.sampleRate, lane.techniques) : frameCount);
    for (let index = 0; index < frameCount; index += 1) {
      rowSamples[index] = (wav.samples[index * channels] / 32767) * lane.volume;
    }
    if (row) localDynamics(rowSamples, wav.sampleRate, row);
    const withAmplitude = applyAmplitudeEnvelope(rowSamples, lane.techniques, wav.sampleRate);
    const withEcho = upsample(applyEcho(withAmplitude, lane.techniques, wav.sampleRate), wav.sampleRate, sampleRate);
    const start = solo ? 0 : Math.round(lane.start_seconds * sampleRate);
    if (start + withEcho.length > length) {
      length = start + withEcho.length;
      const extended = new Float64Array(length);
      extended.set(sum);
      sum = extended;
    }
    for (let index = 0; index < withEcho.length; index += 1) {
      const target = start + index;
      if (target >= length) break;
      sum[target] += withEcho[index];
    }
  }

  let mixed = new Int16Array(length);
  let cursor = 0;
  function seal(until = Infinity) {
    if (mixed.length < length) {
      const extended = new Int16Array(length);
      extended.set(mixed);
      mixed = extended;
    }
    const end = Math.min(length, until);
    while (cursor < end) {
      const sample = softLimitSample(sum[cursor]);
      mixed[cursor++] = Math.max(-32768, Math.min(32767, Math.trunc(sample * 32767)));
    }
    return mixed.subarray(0, cursor);
  }
  return { add, seal };
}

async function ensureSynthesized(onlyRow?: RowView) {
  const run = synthRun;
  try {
    return await renderPlan(onlyRow);
  } finally {
    if (run === synthRun && preview) {
      preview = null;
      if (!exportBlob.value && player) stopPlayback();
    }
  }
}

async function renderPlan(onlyRow?: RowView) {
  const currentPlan = plan.value;
  if (!currentPlan) throw new Error(t('panel.playHint'));
  const partial = mode.value.includes('vocal') || (onlyRow?.pureMusic && mode.value === 'instrument')
    ? onlyRow : undefined;
  if (!partial && exportBlob.value && exportUrl.value) return;
  const backend =
    getSynthesisBackend(currentPlan.backendId) ?? getActiveSynthesisBackend();
  const selectedMode = mode.value;
  const run = synthRun;
  const withImport = selectedMode.includes('import');
  const importOnly = selectedMode === 'import_global_audio';
  const withVoice = selectedMode.includes('vocal');
  const requests = withVoice ? currentPlan.requests : [];
  // Each row follows the singer chosen for it; without a row-level choice it
  // falls back to the global singer (SuperCharm when none is selected).
  const lanesByRequest = new Map<number, BackendPlan['rowLanes']>();
  for (const lane of currentPlan.rowLanes) {
    const group = lanesByRequest.get(lane.request_index);
    if (group) group.push(lane);
    else lanesByRequest.set(lane.request_index, [lane]);
  }
  const rowsByIndex = new Map(rows.value.map(row => [row.index, row]));
  const laneTargets = requests.map((request, index) => {
    const lane = lanesByRequest.get(index)?.[0];
    const raw = lane ? rawRowAt(lane.row_index) : null;
    return { lane, raw, targetId: effectiveRowSingerId(raw) };
  });
  const local = laneTargets.some(target => target.targetId !== null);
  const order = playbackOrder(currentPlan.rowLanes, requests.length).filter(({ index }) =>
    !partial || (!partial.pureMusic && laneTargets[index].lane?.row_index === partial.index));
  const unsupportedIndex = order.find(({ index }) =>
    laneTargets[index].targetId === null && asDict(requests[index]).unsupportedThickness !== undefined)?.index ?? -1;
  if (unsupportedIndex >= 0) {
    const reason = t('tool.unsupportedThickness') + ' · ' + asDict(requests[unsupportedIndex]).unsupportedThickness;
    throw rowError(laneTargets[unsupportedIndex].lane?.row_index ?? unsupportedIndex, backend.name, reason);
  }
  let failed = false;
  const valid = () => !failed && run === synthRun && selectedMode === mode.value && currentPlan === plan.value;
  let timingsChanged = false;
  function cachedVoice(key: string, render: () => Promise<Blob>) {
    return voiceCache.getOrCreate(key, () => render().then(blob => blob.arrayBuffer()).then(decodeWavPcm16));
  }
  const renderVoice = async (index: number) => {
    const request = requests[index];
    const { notes, pitch_notes, total_seconds } = asDict(request);
    const { lane, raw, targetId } = laneTargets[index];
    const row = lane && rowsByIndex.get(lane.row_index);
    if (targetId === null) {
      const key = JSON.stringify(['backend', backend.id, request]);
      try {
        return await cachedVoice(key, () => backend.synthesizeRequest(request));
      } catch (error) {
        throw rowError(lane?.row_index ?? index, backend.name, error);
      }
    }
    const base = { notes, pitch_notes, total_seconds,
      midi_curve_200hz: row && samplePitch(row, Number(total_seconds)),
      diff_settings: diffSettings.value };
    const singer = (deps.localSingers?.value as LocalSinger[] | undefined)?.find(s => s.id === targetId);
    async function renderBank(id: number) {
      const payload = raw && id === targetId && singer?.kind === 'diffsinger'
        ? { ...base, ...timingPayload(raw, notes, singer) } : base;
      const key = JSON.stringify(['local', id, payload]);
      try {
        return await cachedVoice(key, () => requestBackendSynthesis('singer-' + id, payload));
      } catch (error) {
        const bank = (deps.localSingers?.value as LocalSinger[] | undefined)?.find(s => s.id === id);
        throw rowError(lane?.row_index ?? index, bank?.name ?? 'singer-' + id, error);
      }
    }
    const slots = raw && localSlots.value.get(raw);
    const sourceVoice = await renderBank(targetId);
    if (valid() && raw && singer?.kind === 'diffsinger' && sourceVoice.timings && effectiveRowSingerId(raw) === targetId) {
      if (storeTimings(raw, notes, singer, sourceVoice.timings, deps.rowSingers.value.has(raw))) timingsChanged = true;
    }
    const alternatives = new Map<number, typeof sourceVoice>();
    let voice = sourceVoice;
    let cloned = false;
    for (const event of lane?.techniques ?? []) {
      const match = /^timbre_switch_([1-4])$/.exec(event.type);
      const slot = match && slots?.[Number(match[1])];
      if (!slot || Number(slot) === targetId || run !== synthRun) continue;
      const id = Number(slot);
      const other = alternatives.get(id) ?? await renderBank(id);
      alternatives.set(id, other);
      const rate = Math.max(voice.sampleRate, other.sampleRate);
      if (voice.sampleRate < rate) {
        voice = upsampleSinger(voice, rate);
        cloned = true;
      }
      if (!cloned) {
        voice = { ...sourceVoice, samples: sourceVoice.samples.slice() };
        cloned = true;
      }
      crossfadeVoice(voice.samples, upsampleSinger(other, rate).samples, rate, event);
    }
    return voice;
  };
  const progressive = local && !partial && order.length > 0;
  const instruments = importOnly || selectedMode === 'beat' ? [] : currentPlan.instruments ?? [];
  const selectedInstruments = partial ? instruments.filter(item => item.row_index === partial.index) : instruments;
  const total = selectedInstruments.reduce((n, row) => n + row.slots.length, order.length);
  let completed = 0;
  function reportProgress() {
    if (!partial && total > 1 && valid()) {
      statusText.value = `${t('status.synthesizing')} ${completed}/${total}`;
    }
  }
  function taskReady() {
    completed++;
    reportProgress();
  }
  reportProgress();
  if (progressive) preview = { samples: new Int16Array(), rate: 16000 };
  // Bound concurrent backend clients, and leave unsent phrases out of a cancelled run.
  // Local workers render the first phrase here and stream the rest in timeline order.
  async function renderInitialVoices() {
    const count = local ? Math.min(1, order.length) : order.length;
    const voices = new Array<DecodedWav>(count);
    let cursor = 0;
    async function worker() {
      while (cursor < count && valid()) {
        const pos = cursor++;
        voices[pos] = await renderVoice(order[pos].index);
        taskReady();
      }
    }
    await Promise.all(Array.from({ length: Math.min(6, count) }, worker));
    return voices;
  }
  const [voices, instrumentLanes, beat] = await Promise.all([
    renderInitialVoices(),
    synthesizeInstruments(selectedInstruments, valid, taskReady),
    beatMode.value && !partial ? renderBeats(projectDocument.value?.声乐曲,normalizeBeatData(projectDocument.value?.打节拍),currentPlan.totalSamples) : undefined,
  ]).catch(error => {
    failed = true;
    throw error;
  });
  if (!valid()) return;
  if (!partial) instrumentSoloSamples.clear();
  for (const lane of instrumentLanes) instrumentSoloSamples.set(lane.row.row_index, lane.samples);
  let imported: GlobalLane | undefined;
  async function startMix(rate: number) {
    imported = withImport && !partial ? await decodeGlobalAudio(asDict(projectDocument.value?.全局音频), rate) : undefined;
    if (!beat && !imported && !order.length && !instrumentLanes.length) throw new Error(t('panel.emptyLanes'));
    const instruments = instrumentLanes.map(lane => ({
      ...lane, samples: upsample(lane.samples, AUDIO_RATE, rate),
    }));
    return createMix(rate, instruments, currentPlan!, rowsByIndex, imported,
      beat && upsample(beat, AUDIO_RATE, rate), !!partial);
  }
  let sampleRate = voices.length ? Math.max(...voices.map(v => v.sampleRate)) : AUDIO_RATE;
  if (instrumentLanes.length || beat) sampleRate = Math.max(sampleRate, AUDIO_RATE);
  let mix = await startMix(sampleRate);
  function addVoice(index: number, voice: DecodedWav) {
    for (const lane of lanesByRequest.get(index) ?? []) {
      if (partial && lane.row_index !== partial.index) continue;
      mix.add(lane, voice);
      markRowConverted(lane.row_index);
    }
  }
  for (const [pos, item] of order.entries()) {
    if (!valid()) return;
    const voice = voices[pos] ?? await renderVoice(item.index);
    if (!voices[pos]) taskReady();
    if (!valid()) return;
    // Streaming reveals rates one phrase at a time. Rebuild from original
    // PCM when the rate increases so the export never resamples a limited mix.
    if (voice.sampleRate > sampleRate) {
      sampleRate = voice.sampleRate;
      mix = await startMix(sampleRate);
      if (!valid()) return;
      for (let i = 0; i < pos; i++) addVoice(order[i].index, voices[i]);
    }
    voices[pos] = voice;
    addVoice(item.index, voice);
    if (progressive) {
      const next = order[pos + 1];
      const samples = mix.seal(next && Math.round(next.start * sampleRate / AUDIO_RATE));
      preview = { samples, rate: sampleRate };
      player?.append(samples, sampleRate, !next);
    }
  }
  const mixed = mix.seal();
  if (timingsChanged) deps.saveTempProject();
  if (partial) return { mixed, sampleRate };
  mixedSamplesCache.value = { samples: mixed, sampleRate };
  waveformVersion.value += 1;
  const wav = encodeWavPcm16(mixed, sampleRate);
  const blob = new Blob([wav.buffer as ArrayBuffer], { type: 'audio/wav' });
  if (exportUrl.value) URL.revokeObjectURL(exportUrl.value);
  exportBlob.value = blob;
  exportUrl.value = URL.createObjectURL(blob);
  const laneCount = order.length + instrumentLanes.length + (imported ? 1 : 0) + (beat ? 1 : 0);
  synthInfo.value = `${t('status.synthesized')} ${laneCount} ${t('status.lane')} / ${mixed.length} ${t('status.sample')} / ${(mixed.length / sampleRate).toFixed(2)} ${t('status.second')}`;
  statusText.value = synthInfo.value;
  await nextTick();
}

watch(techniqueView, (value) => {
  if (value !== 'waveform') return;
  if (!plan.value || exportBlob.value || busy.value || converting.value || rowConverting.value !== null) {
    return;
  }
  const run = ++synthRun;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  ensureSynthesized()
    .catch((error) => {
      if (run !== synthRun) return;
      statusText.value = '';
      openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
    })
    .finally(() => {
      if (run === synthRun) busy.value = false;
    });
});

function listenToRender(context: AudioContext) {
  if (!preview || player) return;
  stopSource();
  stopMonitor();
  player = new PhrasePlayer(context, stopPlayback);
  soloRowIndex.value = null;
  currentTime.value = 0;
  isPlaying.value = true;
  player.append(preview.samples, preview.rate, false);
  startMonitor();
}

async function playAll() {
  if (!plan.value) {
    openPanel(t('panel.play'), t('panel.playHint'));
    return;
  }
  const context = ensureAudioContext();
  if (busy.value || converting.value || rowConverting.value !== null) {
    if (context && preview) listenToRender(context);
    return;
  }
  const run = ++synthRun;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  try {
    const rendering = ensureSynthesized();
    const streaming = !!preview && !!context;
    if (streaming) listenToRender(context);
    await rendering;
    if (run !== synthRun) return;
    markAllRowsConverted();
    if (streaming) return;
    if (!context) throw new Error('AudioContext is not available');
    if (context.state === 'suspended') await context.resume();
    if (!decodedBuffer && exportBlob.value) {
      const data = await exportBlob.value.arrayBuffer();
      decodedBuffer = await context.decodeAudioData(data.slice(0));
    }
    if (!decodedBuffer) throw new Error(t('panel.emptyLanes'));
    stopSource();
    stopMonitor();
    const node = context.createBufferSource();
    node.buffer = decodedBuffer;
    node.connect(context.destination);
    sourceNode = node;
    node.onended = () => {
      if (sourceNode === node) stopPlayback();
    };
    playbackContextStart = context.currentTime;
    soloRowIndex.value = null;
    currentTime.value = 0;
    isPlaying.value = true;
    node.start(0);
    startMonitor();
  } catch (error) {
    if (run !== synthRun) return;
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    if (run === synthRun) busy.value = false;
  }
}

async function playRow(row: RowView) {
  if (!plan.value) {
    openPanel(t('panel.play'), t('panel.playHint'));
    return;
  }
  if (busy.value || converting.value || rowConverting.value !== null) return;
  stopPlayback();
  const context = ensureAudioContext();
  const run = ++synthRun;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  try {
    const partial = await ensureSynthesized(row);
    if (run !== synthRun) return;
    markRowConverted(row.index);
    const rowStatus = partial ? t('status.synthesized') : synthInfo.value;
    if (!context) throw new Error('AudioContext is not available');
    if (context.state === 'suspended') await context.resume();
    if (row.pureMusic) {
      const solo = instrumentSoloSamples.get(row.index);
      if (solo && solo.length > 0) {
        stopSource();
        stopMonitor();
        const buffer = context.createBuffer(1, solo.length, 16000);
        const channel = buffer.getChannelData(0);
        for (let i = 0; i < solo.length; i += 1) channel[i] = softLimitSample(solo[i]);
        const node = context.createBufferSource();
        node.buffer = buffer;
        node.connect(context.destination);
        sourceNode = node;
        node.onended = () => {
          if (sourceNode === node) stopPlayback();
        };
        playbackContextStart = context.currentTime - row.startSeconds;
        soloRowIndex.value = row.index;
        currentTime.value = row.startSeconds;
        isPlaying.value = true;
        statusText.value = rowStatus;
        node.start(0);
        startMonitor();
        return;
      }
    }
    let rowBuffer = decodedBuffer;
    if (partial) {
      rowBuffer = context.createBuffer(1, partial.mixed.length, partial.sampleRate);
      const data = rowBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = partial.mixed[i] / 32768;
    } else if (!decodedBuffer && exportBlob.value) {
      const data = await exportBlob.value.arrayBuffer();
      rowBuffer = decodedBuffer = await context.decodeAudioData(data.slice(0));
    }
    if (!rowBuffer) throw new Error(t('panel.emptyLanes'));
    stopSource();
    stopMonitor();
    const total = rowBuffer.duration;
    let offset = partial ? 0 : row.startSeconds;
    let duration = Math.max(0, row.endSeconds - row.startSeconds);
    if (!(duration > 0) || offset >= total) {
      offset = 0;
      duration = total;
    } else {
      duration = Math.min(duration, total - offset);
    }
    const node = context.createBufferSource();
    node.buffer = rowBuffer;
    node.connect(context.destination);
    sourceNode = node;
    node.onended = () => {
      if (sourceNode === node) stopPlayback();
    };
    playbackContextStart = context.currentTime - (partial ? row.startSeconds : offset);
    soloRowIndex.value = row.index;
    currentTime.value = partial ? row.startSeconds : offset;
    isPlaying.value = true;
    statusText.value = rowStatus;
    node.start(0, offset, duration);
    startMonitor();
  } catch (error) {
    if (run !== synthRun) return;
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    if (run === synthRun) busy.value = false;
  }
}

function toggleActiveRowPlay() {
  if (!activeRow.value) return;
  if (activeRowPlaying.value) {
    stopPlayback();
    return;
  }
  void playRow(activeRow.value);
}

function downloadWav() {
  if (!exportUrl.value) return;
  const link = document.createElement('a');
  link.href = exportUrl.value;
  link.download = exportName.value;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function projectBaseName(project: Record<string, unknown>): string {
  return fileNameForProject(project).replace(/\.dsc$/i, '');
}

function downloadMidi() {
  const project = ensureProjectDocument();
  project['歌曲名称'] = songTitle.value.trim();
  const bytes = buildMidiFile(project);
  downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/midi' }), t('download.midiFileName'));
  showDownloadMenu.value = false;
}

function downloadSimplifiedProject() {
  const project = ensureProjectDocument();
  project['歌曲名称'] = songTitle.value.trim();
  const simplified = buildSimplifiedProject(project);
  saveLegacyTextFile(
    `${projectBaseName(project)}${t('download.simplifiedSuffix')}.dsc`,
    JSON.stringify(simplified, null, 1),
  );
  showDownloadMenu.value = false;
}

function downloadUfdata() {
  const project = ensureProjectDocument();
  project['歌曲名称'] = songTitle.value.trim();
  saveLegacyTextFile(`${projectBaseName(project)}.ufdata`, buildUfdata(project));
  showDownloadMenu.value = false;
}

function downloadSongFilterImage() {
  const project = ensureProjectDocument();
  const rawRows = Array.isArray(project['声乐曲']) ? project['声乐曲'] : [];
  if (rawRows.length === 1) {
    const only = rawRows[0];
    if (only && typeof only === 'object' && Array.isArray((only as Record<string, unknown>)['音符'])) {
      if (((only as Record<string, unknown>)['音符'] as unknown[]).length === 0) return;
    }
  }
  const totalFrames = plan.value?.totalSamples ?? 0;
  const width = Math.max(1, Math.ceil(totalFrames / 64));
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = 'rgb(255,255,255)';
  context.fillRect(0, 0, width, height);
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, `${t('download.filterFileName')}.png`);
  }, 'image/png');
  showDownloadMenu.value = false;
}

async function downloadAutoInstrument() {
  if (!plan.value) {
    openPanel(t('panel.play'), t('panel.playHint'));
    return;
  }
  const instruments = plan.value.instruments ?? [];
  if (instruments.length === 0) return;
  if (busy.value || converting.value || rowConverting.value !== null) return;
  const run = ++synthRun;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  try {
    const lanes = await synthesizeInstruments(instruments);
    let length = 0;
    for (const lane of lanes) {
      length = Math.max(length, Math.round(lane.row.start_seconds * 16000) + lane.samples.length);
    }
    const mix = new Float64Array(length);
    for (const lane of lanes) {
      const start = Math.round(lane.row.start_seconds * 16000);
      for (let index = 0; index < lane.samples.length; index += 1) {
        mix[start + index] += lane.samples[index];
      }
    }
    const pcm = new Int16Array(length);
    for (let index = 0; index < length; index += 1) {
      const value = Math.max(-1, Math.min(1, softLimitSample(mix[index])));
      pcm[index] = Math.max(-32768, Math.min(32767, Math.trunc(value * 32767)));
    }
    const wav = encodeWavPcm16(pcm, 16000);
    if (run !== synthRun) return;
    const project = ensureProjectDocument();
    project['歌曲名称'] = songTitle.value.trim();
    downloadBlob(
      new Blob([wav.buffer as ArrayBuffer], { type: 'audio/wav' }),
      `${projectBaseName(project)}${t('download.autoInstrumentSuffix')}`,
    );
  } catch (error) {
    if (run === synthRun) {
      statusText.value = '';
      openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
    }
  } finally {
    if (run === synthRun) busy.value = false;
  }
  showDownloadMenu.value = false;
}

function downloadProject() {
  const project = ensureProjectDocument();
  project['歌曲名称'] = songTitle.value.trim();
  const withExt = fileNameForProject(project);
  const blob = new Blob([`\uFEFF${JSON.stringify(project, null, 1)}`], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = withExt;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function runAutoCompose() {
  if (!projectDocument.value) return;
  if (busy.value || converting.value) return;
  stopPlayback();
  const outcome = autoComposeProject(projectDocument.value);
  const rowDoc = buildRowViews(projectDocument.value);
  rows.value = rowDoc.rows;
  const editIndex = Number(projectDocument.value['正在编辑的行的索引']);
  if (Number.isInteger(editIndex) && editIndex >= 0 && editIndex < rows.value.length) {
    activeRowIndex.value = editIndex;
  } else if (activeRowIndex.value >= rows.value.length) {
    activeRowIndex.value = Math.max(0, rows.value.length - 1);
  }
  refreshProjectPlan();
  clearExport();
  pushProjectHistory();
  statusText.value = outcome.success
    ? t('status.autoComposeDone')
    : t('status.autoComposeFailed');
}

async function exportWav() {
  if (!plan.value) {
    openPanel(t('panel.export'), t('panel.exportHint'));
    return;
  }
  if (busy.value || converting.value || rowConverting.value !== null) return;
  const run = ++synthRun;
  busy.value = true;
  statusText.value = t('status.synthesizing');
  try {
    await ensureSynthesized();
    if (run !== synthRun) return;
    downloadWav();
  } catch (error) {
    if (run !== synthRun) return;
    statusText.value = '';
    openPanel(t('panel.synthesizeFailed'), error instanceof Error ? error.message : String(error));
  } finally {
    if (run === synthRun) busy.value = false;
  }
}

async function checkBackend() {
  backendStatus.value = 'checking';
  const result = await requestHealth();
  backendStatus.value = result.ok ? 'online' : 'offline';
  backendDetail.value = result.detail;
}

let enlargedSlider: HTMLInputElement | null = null;
let sliderStep = 1;
let lastTap: PointerEvent | undefined;
let lastTouchGrow = -Infinity;

function resetSlider() {
  enlargedSlider?.style.removeProperty('width');
  enlargedSlider = null;
  sliderStep = 1;
}

function onSliderTap(event: PointerEvent) {
  if (event.pointerType !== 'touch') return;
  if (lastTap && lastTap.target === event.target && event.timeStamp - lastTap.timeStamp < 350 &&
      Math.hypot(event.clientX - lastTap.clientX, event.clientY - lastTap.clientY) < 20) {
    lastTouchGrow = event.timeStamp;
    lastTap = undefined;
    enlargeSlider(event);
  } else {
    lastTap = event;
  }
}

function enlargeSlider(event: MouseEvent) {
  if (event.type === 'dblclick' && event.timeStamp - lastTouchGrow < 500) return;
  const slider = event.target;
  if (!(slider instanceof HTMLInputElement) || !slider.matches('.retro-range:enabled')) return;
  if (slider !== enlargedSlider) resetSlider();
  enlargedSlider = slider;
  sliderStep = Math.min(6, sliderStep + 1);
  slider.style.width = 96 * sliderStep + 'px';
}

function isEnlargedSlider(target: EventTarget | null) {
  return target === enlargedSlider;
}

watch(activeRowIndex, resetSlider);

  return { autoExpandIfNeeded, cancelConvert, cancelSynthesis, checkBackend, clearExport, convertAll, convertRow, downloadAutoInstrument, downloadMidi, downloadProject, downloadSimplifiedProject, downloadSongFilterImage, downloadUfdata, downloadWav, enlargedSlider, ensureAudioContext, ensureSynthesized, exportWav, enlargeSlider, isEnlargedSlider, markAllRowsConverted, markRowConverted, onPickFile, onSliderTap, playAll, playRow, projectBaseName, rawRowAt, resetSlider, runAutoCompose, sliderStep, startMonitor, stopMonitor, stopPlayback, stopSource, synthesizeInstruments, toggleActiveRowPlay };
}
