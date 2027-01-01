import { computed, nextTick, ref, type Ref } from 'vue';
import { STAFF_HEIGHT, STAFF_SCROLL_MAX_ROW, buildRowViews, pitchRowIndex, pitchToViewY, viewYToPitch, viewYToPitchExact } from '../core/rows';
import type { RowMarkerView, RowNoteView, RowTechniqueView, RowView } from '../core/rows';
import { clampNumber, techniqueValueFromY } from '../core/scoreGeometry';
import type { StaffMarker, StaffNote, TechniqueControl, TechniqueHandle, TransitionHandleView } from '../core/scoreTypes';
import { toNumber } from '../core/values';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ScoreEditingDeps = Record<string, any>;

export function useScoreEditing(deps: ScoreEditingDeps) {
  const { activeRowIndex, beatWidth, clearExport, fineBeat, finishPendingLyrics, instrumentSoloSamples, lockEffects, markerDeleteHover, markerDragActive, markerDragOffset, markerDragPreviewVisible, markerDraggingOverStaff, markerEditor, markerEditorMarker, markerEditorPanelRef, markerHoverKey, openDiction, panOnly, pitchScrollRow, pushProjectHistory, refreshProjectPlan, saveTempProject, scoreHeadRef, staffSvgRef, staffWidth, t, techniqueControls, techniqueHandles, techniqueHeight, techniqueView, waveformVersion } = deps;
const activeRow = deps.activeRow as Ref<RowView | null>;
const rows = deps.rows as Ref<RowView[]>;
const cancelNoteDrag = deps.cancelNoteDrag as Ref<(() => void) | undefined>;
let markerEditorInitial = '';
let markerEditorAnchorCenterX = 0;
const projectDocument = deps.projectDocument as Ref<Record<string, unknown> | null>;
const mixedSamplesCache = deps.mixedSamplesCache as Ref<{ samples: Int16Array; sampleRate: number } | null>;

function rowWaveformSamples(row: RowView): { samples: Int16Array | Float64Array; rate: number; scale: number } | null {
  if (row.pureMusic) {
    const solo = instrumentSoloSamples.get(row.index);
    if (solo && solo.length > 1) return { samples: solo, rate: 16000, scale: 1 };
  }
  const mix = mixedSamplesCache.value;
  if (!mix || mix.samples.length <= 1) return null;
  const { samples, sampleRate: rate } = mix;
  const start = Math.max(0, Math.round(row.startSeconds * rate));
  const end = Math.min(samples.length, Math.round(row.endSeconds * rate));
  if (end - start <= 1) return null;
  return { samples: samples.subarray(start, end), rate, scale: 1 / 32767 };
}

const techniqueWaveformPath = computed(() => {
  const version = waveformVersion.value;
  if (version < 0 || techniqueView.value !== 'waveform') return '';
  const row = activeRow.value;
  if (!row) return '';
  const wave = rowWaveformSamples(row);
  if (!wave) return '';
  const height = techniqueHeight.value;
  const total = wave.samples.length;
  const width = Math.max(1, Math.round((total / wave.rate / row.beatSeconds) * beatWidth.value));
  const center = height / 2;
  const half = (height - 2) / 2;
  const yAt = (value: number): string =>
    (half + half * Math.max(-1, Math.min(1, value))).toFixed(2);
  const parts: string[] = [];
  for (let x = 0; x < width; x += 1) {
    const i0 = Math.floor(((total - 1) * x) / width);
    const i1 = Math.min(total - 1, Math.floor(((total - 1) * (x + 1)) / width));
    let min = 0;
    let max = 0;
    if (i0 <= i1) {
      min = wave.samples[i0] * wave.scale;
      max = min;
      for (let i = i0 + 1; i <= i1; i += 1) {
        const value = wave.samples[i] * wave.scale;
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
    parts.push(`M${x},${center}L${x},${yAt(min)}M${x},${center}L${x},${yAt(max)}`);
  }
  return parts.join('');
});

const TECH_HEIGHT_MIN = 60;
const TECH_HEIGHT_MAX = 240;
const TECH_THUMB_HEIGHT = 34;
const SCROLL_THUMB_HEIGHT = 96;
const SCROLL_TRACK_TOP = 20;

const techMiniTrackHeight = computed(() => Math.max(0, techniqueHeight.value - 40));

const techThumbTop = computed(() => {
  const frac = Math.max(
    0,
    Math.min(1, (techniqueHeight.value - TECH_HEIGHT_MIN) / (TECH_HEIGHT_MAX - TECH_HEIGHT_MIN)),
  );
  return Math.round((1 - frac) * Math.max(0, techniqueHeight.value - TECH_THUMB_HEIGHT));
});

const staffScrollThumbTop = computed(() => {
  const trackHeight = STAFF_HEIGHT - SCROLL_TRACK_TOP * 2;
  const maxThumbOffset = Math.max(1, trackHeight - SCROLL_THUMB_HEIGHT);
  const frac = Math.max(0, Math.min(1, pitchScrollRow.value / STAFF_SCROLL_MAX_ROW));
  return Math.round(SCROLL_TRACK_TOP + frac * maxThumbOffset);
});

function startStaffScrollDrag(event: PointerEvent) {
  if (event.button !== 0) return;
  const bar = (event.currentTarget as HTMLElement).closest('.staff-scrollbar') as HTMLElement | null;
  if (!bar) return;
  event.preventDefault();
  const rect = bar.getBoundingClientRect();
  const trackHeight = Math.max(1, rect.height - SCROLL_TRACK_TOP * 2);
  const maxThumbOffset = Math.max(1, trackHeight - SCROLL_THUMB_HEIGHT);
  const localY = event.clientY - rect.top;
  const thumbTop = staffScrollThumbTop.value;
  const clickingThumb = localY >= thumbTop && localY <= thumbTop + SCROLL_THUMB_HEIGHT;
  let dragOffset = SCROLL_THUMB_HEIGHT / 2;
  if (clickingThumb) {
    dragOffset = localY - thumbTop;
  } else {
    const rel = Math.max(0, Math.min(maxThumbOffset, localY - SCROLL_TRACK_TOP - dragOffset));
    pitchScrollRow.value = (rel / maxThumbOffset) * STAFF_SCROLL_MAX_ROW;
  }
  const moveTo = (clientY: number) => {
    const rel = clientY - rect.top - SCROLL_TRACK_TOP - dragOffset;
    const clamped = Math.max(0, Math.min(maxThumbOffset, rel));
    pitchScrollRow.value = (clamped / maxThumbOffset) * STAFF_SCROLL_MAX_ROW;
  };
  const onMove = (moveEvent: PointerEvent) => moveTo(moveEvent.clientY);
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    const snappedPitch = viewYToPitch(14, pitchScrollRow.value);
    pitchScrollRow.value = pitchRowIndex(snappedPitch);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function onPitchWheel(event: WheelEvent) {
  if (!event.deltaY) return;
  event.preventDefault();
  const next = pitchScrollRow.value + event.deltaY * 0.02;
  pitchScrollRow.value = Math.max(0, Math.min(STAFF_SCROLL_MAX_ROW, next));
}

function relayoutRowNoteTimes(row: RowView) {
  let cursor = 0;
  for (const note of row.notes) {
    note.startBeats = cursor;
    note.endBeats = cursor + note.durationBeats;
    note.startSeconds = row.startSeconds + cursor * row.beatSeconds;
    note.endSeconds = row.startSeconds + note.endBeats * row.beatSeconds;
    cursor += note.durationBeats;
  }
  row.totalBeats = cursor;
  row.endSeconds = row.startSeconds + cursor * row.beatSeconds;
}

function commitTransitionEdit(row: RowView) {
  if (projectDocument.value) {
    const rawRows = projectDocument.value['声乐曲'];
    const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
    const rawNotes =
      rawRow && typeof rawRow === 'object' && !Array.isArray(rawRow)
        ? (rawRow as Record<string, unknown>)['音符']
        : null;
    if (Array.isArray(rawNotes)) {
      for (const note of row.notes) {
        const rawNote = rawNotes[note.index];
        if (!rawNote || typeof rawNote !== 'object' || Array.isArray(rawNote)) continue;
        const target = rawNote as Record<string, unknown>;
        target['左侧过度时长'] = note.transitionLeftSeconds;
        target['右侧过度时长'] = note.transitionRightSeconds;
      }
      const rowDoc = buildRowViews(projectDocument.value);
      rows.value = rowDoc.rows;
      const nextIndex = rowDoc.rows.findIndex((item) => item.index === row.index);
      if (nextIndex >= 0) activeRowIndex.value = nextIndex;
      refreshProjectPlan();
    }
  }
  clearExport();
  pushProjectHistory();
  saveTempProject();
}

function startTransitionDrag(event: PointerEvent, handle: TransitionHandleView) {
  if (event.button !== 0) return;
  const row = activeRow.value;
  if (!row) return;
  const note = row.notes[handle.noteIndex];
  const svgRect = staffSvgRef.value?.getBoundingClientRect();
  if (!note || !svgRect || !svgRect.width) return;
  event.preventDefault();
  event.stopPropagation();
  const scaleX = staffWidth.value / svgRect.width;
  const startClientX = event.clientX;
  const startValue =
    handle.side === 'right' ? note.transitionRightSeconds : note.transitionLeftSeconds;
  const maxTotal = Math.max(0, note.durationBeats);
  const onMove = (moveEvent: PointerEvent) => {
    const deltaBeats = ((moveEvent.clientX - startClientX) * scaleX) / beatWidth.value;
    if (deltaBeats === 0) return;
    if (handle.side === 'right') {
      let value = startValue - deltaBeats;
      if (value < 0) value = 0;
      const left = Math.max(0, note.transitionLeftSeconds);
      if (value + left > maxTotal) value = Math.max(0, maxTotal - left);
      if (value === note.transitionRightSeconds) return;
      note.transitionRightSeconds = value;
    } else {
      let value = startValue + deltaBeats;
      if (value < 0) value = 0;
      const right = Math.max(0, note.transitionRightSeconds);
      if (value + right > maxTotal) value = Math.max(0, maxTotal - right);
      if (value === note.transitionLeftSeconds) return;
      note.transitionLeftSeconds = value;
    }
  };
  const finish = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };
  const onUp = () => {
    finish();
    commitTransitionEdit(row);
  };
  const onCancel = () => {
    finish();
    if (handle.side === 'right') note.transitionRightSeconds = startValue;
    else note.transitionLeftSeconds = startValue;
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
}

function commitNoteEdit(row: RowView) {
  if (projectDocument.value) {
    const rawRows = projectDocument.value['声乐曲'];
    const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
    const rawNotes =
      rawRow && typeof rawRow === 'object' && !Array.isArray(rawRow)
        ? (rawRow as Record<string, unknown>)['音符']
        : null;
    if (Array.isArray(rawNotes)) {
      for (const note of row.notes) {
        const rawNote = rawNotes[note.index];
        if (!rawNote || typeof rawNote !== 'object' || Array.isArray(rawNote)) continue;
        const target = rawNote as Record<string, unknown>;
        target['音高'] = note.midi;
        target['时长'] = note.durationBeats;
      }
      const rowDoc = buildRowViews(projectDocument.value);
      rows.value = rowDoc.rows;
      refreshProjectPlan();
    }
  }
  clearExport();
  pushProjectHistory();
  saveTempProject();
}

function rawNoteAt(row: RowView, noteIndex: number): Record<string, unknown> | null {
  if (!projectDocument.value) return null;
  const rawRows = projectDocument.value['声乐曲'];
  const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
  const rawNotes = rawRow && typeof rawRow === 'object' && !Array.isArray(rawRow)
    ? (rawRow as Record<string, unknown>)['音符']
    : null;
  const rawNote = Array.isArray(rawNotes) ? rawNotes[noteIndex] : null;
  return rawNote && typeof rawNote === 'object' && !Array.isArray(rawNote)
    ? (rawNote as Record<string, unknown>)
    : null;
}

function syncStretchToRaw(
  row: RowView,
  note: RowNoteView,
  ratio: number,
  articulation: {
    leftTransition: number;
    rightTransition: number;
    leftDelay: number;
    leftBuild: number;
    rightFade: number;
    rightEarly: number;
  },
) {
  const rawNote = rawNoteAt(row, note.index);
  if (rawNote) {
    rawNote['左侧过度时长'] = articulation.leftTransition * ratio;
    rawNote['右侧过度时长'] = articulation.rightTransition * ratio;
    rawNote['左侧吐字延迟开始'] = articulation.leftDelay * ratio;
    rawNote['左侧吐字建立耗时'] = articulation.leftBuild * ratio;
    rawNote['右侧吐字消失耗时'] = articulation.rightFade * ratio;
    rawNote['右侧吐字提前结束'] = articulation.rightEarly * ratio;
  }
  if (!projectDocument.value) return;
  const rawRows = projectDocument.value['声乐曲'];
  const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) return;
  const targetRow = rawRow as Record<string, unknown>;
  const rawTechniques = targetRow['技巧'];
  if (Array.isArray(rawTechniques)) {
    for (const technique of row.techniques) {
      const raw = rawTechniques[technique.rawIndex];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const rawTech = raw as Record<string, unknown>;
      rawTech['开始'] = technique.start;
      rawTech['峰的时间'] = technique.peakAt;
      rawTech['结束'] = technique.end;
    }
  }
  const rawMarkers = targetRow['标记'];
  if (Array.isArray(rawMarkers)) {
    for (const marker of row.markers) {
      const raw = rawMarkers[marker.rawIndex];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      (raw as Record<string, unknown>)['时间'] = marker.time;
    }
  }
}

let lastNoteTap: { key: string; time: number } | undefined;
function startNoteDrag(event: PointerEvent, staffNote: StaffNote, mode: 'move' | 'resize') {
  if (event.button !== 0 || !event.isPrimary || cancelNoteDrag.value || panOnly.value) return;
  finishPendingLyrics();
  const row = activeRow.value;
  if (!row) return;
  const note = row.notes.find((item) => item.id === staffNote.key);
  const svgRect = staffSvgRef.value?.getBoundingClientRect();
  if (!note || !svgRect) return;
  event.preventDefault();
  event.stopPropagation();
  const startX = event.clientX;
  const startY = event.clientY;
  const initialMidi = note.midi;
  const initialDuration = note.durationBeats;
  const scaleX = staffWidth.value / svgRect.width;
  const scaleY = STAFF_HEIGHT / svgRect.height;
  const scrollRow = pitchScrollRow.value;
  const initialY = pitchToViewY(initialMidi, scrollRow);
  const fineGrain = event.ctrlKey || event.altKey || fineBeat.value;
  const stretchMode = !event.shiftKey && !lockEffects.value;
  const grid = fineGrain ? 1 / 8 : 1 / 4;
  const rawNote = rawNoteAt(row, note.index);
  const articulationSnapshot = {
    leftTransition: note.transitionLeftSeconds,
    rightTransition: note.transitionRightSeconds,
    leftDelay: toNumber(rawNote?.['左侧吐字延迟开始'], 0),
    leftBuild: toNumber(rawNote?.['左侧吐字建立耗时'], 0.09375),
    rightFade: toNumber(rawNote?.['右侧吐字消失耗时'], 0.09375),
    rightEarly: toNumber(rawNote?.['右侧吐字提前结束'], 0),
  };
  const screenPxPerBeat = beatWidth.value / scaleX;
  const minClientX = startX - initialDuration * screenPxPerBeat + (1 / 8) * screenPxPerBeat;
  const maxClientX = startX + 2 * screenPxPerBeat;
  const cumStart = note.startBeats;
  const oldRangeEnd = cumStart + initialDuration;
  const techSnapshot = row.techniques.map((tech) => ({
    start: tech.start,
    peakAt: tech.peakAt,
    end: tech.end,
  }));
  const markerSnapshot = row.markers.map((marker) => marker.time);
  let lastDuration = initialDuration;
  const pointerId = event.pointerId;
  const target = event.currentTarget as SVGElement;
  target.setPointerCapture(pointerId);
  const onMove = (moveEvent: PointerEvent) => {
    if (moveEvent.pointerId !== pointerId) return;
    if (mode === 'move') {
      const deltaY = (moveEvent.clientY - startY) * scaleY;
      note.midi = viewYToPitch(initialY + deltaY, scrollRow);
      return;
    }
    const clampedX = Math.max(minClientX, Math.min(maxClientX, moveEvent.clientX));
    const rawDelta = ((clampedX - startX) * scaleX) / beatWidth.value;
    const nextDuration = Math.max(1 / 8, initialDuration + Math.round(rawDelta / grid) * grid);
    const deltaBeats = nextDuration - initialDuration;
    if (nextDuration === lastDuration) return;
    lastDuration = nextDuration;
    note.durationBeats = nextDuration;
    relayoutRowNoteTimes(row);
    if (!stretchMode) return;
    const ratio = initialDuration > 0 ? nextDuration / initialDuration : 1;
    note.transitionLeftSeconds = articulationSnapshot.leftTransition * ratio;
    note.transitionRightSeconds = articulationSnapshot.rightTransition * ratio;
    const remapBeat = (oldBeat: number): number => {
      if (cumStart <= oldBeat && oldBeat <= oldRangeEnd) {
        return cumStart + (oldBeat - cumStart) * ratio;
      }
      if (oldRangeEnd < oldBeat) return oldBeat + deltaBeats;
      return oldBeat;
    };
    row.techniques.forEach((technique, index) => {
      const snapshot = techSnapshot[index];
      if (!snapshot) return;
      technique.start = remapBeat(snapshot.start);
      technique.peakAt = remapBeat(snapshot.peakAt);
      technique.end = remapBeat(snapshot.end);
    });
    row.markers.forEach((marker, index) => {
      const snapshot = markerSnapshot[index];
      if (snapshot === undefined) return;
      marker.time = remapBeat(snapshot);
    });
  };
  const finish = (cancel: boolean) => {
    cancelNoteDrag.value = undefined;
    target.removeEventListener('pointermove', onMove);
    target.removeEventListener('pointerup', onEnd);
    target.removeEventListener('pointercancel', onEnd);
    target.removeEventListener('lostpointercapture', onEnd);
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
    if (cancel) {
      note.midi = initialMidi;
      note.durationBeats = initialDuration;
      note.transitionLeftSeconds = articulationSnapshot.leftTransition;
      note.transitionRightSeconds = articulationSnapshot.rightTransition;
      relayoutRowNoteTimes(row);
      row.techniques.forEach((tech, i) => Object.assign(tech, techSnapshot[i]));
      row.markers.forEach((marker, i) => { marker.time = markerSnapshot[i]; });
      return;
    }
    if (initialMidi === note.midi && lastDuration === initialDuration) return;
    if (mode === 'resize' && stretchMode) {
      const ratio = initialDuration > 0 ? lastDuration / initialDuration : 1;
      syncStretchToRaw(row, note, ratio, articulationSnapshot);
    }
    commitNoteEdit(row);
  };
  const onEnd = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    finish(e.type !== 'pointerup');
    if (mode !== 'move' || e.pointerType !== 'touch' || e.type !== 'pointerup'
      || Math.hypot(e.clientX - startX, e.clientY - startY) > 6 || note.midi !== initialMidi) {
      lastNoteTap = undefined;
      return;
    }
    if (lastNoteTap?.key === staffNote.key && e.timeStamp - lastNoteTap.time < 350) {
      lastNoteTap = undefined;
      openDiction(staffNote);
    } else lastNoteTap = { key: staffNote.key, time: e.timeStamp };
  };
  cancelNoteDrag.value = () => finish(true);
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerup', onEnd);
  target.addEventListener('pointercancel', onEnd);
  target.addEventListener('lostpointercapture', onEnd);
}

function startTechResize(event: PointerEvent) {
  event.preventDefault();
  const startY = event.clientY;
  const startHeight = techniqueHeight.value;
  const onMove = (e: PointerEvent) => {
    const next = Math.round(
      Math.max(
        TECH_HEIGHT_MIN,
        Math.min(TECH_HEIGHT_MAX, startHeight + (startY - e.clientY) * 1.2),
      ),
    );
    techniqueHeight.value = next;
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function applyTechniqueToRaw(raw: Record<string, unknown>, tech: RowTechniqueView) {
  raw['类型'] = tech.type;
  raw['开始'] = tech.start;
  raw['峰的时间'] = tech.peakAt;
  raw['结束'] = tech.end;
  raw['峰值'] = tech.peak;
  raw['峰尖锐'] = tech.sharp;
  if (tech.type === 'amplitude') {
    raw['强度增加'] = tech.increase;
  } else if (tech.type === 'frequency') {
    raw['频率增加'] = tech.increase;
  } else if (tech.type === 'trill') {
    raw['颤音速度'] = tech.rate;
    raw['颤音相位'] = tech.phase;
    raw['颤音速度渐变'] = tech.rateGradient;
    raw['颤音正弦比例'] = tech.sineRatio;
  } else if (tech.type === 'echo') {
    raw['回音延迟'] = tech.echoDelay;
    raw['回音持续'] = tech.echoDuration;
  } else if (tech.type === 'overdrive') {
    raw['过载前放大'] = tech.driveGain;
    raw['过载斩波尖锐度'] = tech.driveSharp;
  }
}

function commitTechniqueEdit(row: RowView) {
  if (projectDocument.value) {
    const rawRows = projectDocument.value['声乐曲'];
    const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
    if (rawRow && typeof rawRow === 'object' && !Array.isArray(rawRow)) {
      const targetRow = rawRow as Record<string, unknown>;
      if (!Array.isArray(targetRow['技巧'])) targetRow['技巧'] = [];
      const rawList = targetRow['技巧'] as unknown[];
      for (const tech of row.techniques) {
        let raw = rawList[tech.rawIndex];
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
          raw = {};
          tech.rawIndex = rawList.length;
          rawList.push(raw);
        }
        applyTechniqueToRaw(raw as Record<string, unknown>, tech);
      }
      const rowDoc = buildRowViews(projectDocument.value);
      rows.value = rowDoc.rows;
      refreshProjectPlan();
    }
  }
  clearExport();
  pushProjectHistory();
  saveTempProject();
}

function applyMarkerToRaw(raw: Record<string, unknown>, marker: RowMarkerView) {
  raw['时间'] = marker.time;
  raw['音高'] = marker.pitch;
  raw['图标'] = marker.icon;
  raw['不透明'] = marker.opacity;
  raw['色相'] = marker.hue;
  raw['内容'] = marker.content;
}

function commitRowMarkers(row: RowView) {
  if (projectDocument.value) {
    const rawRows = projectDocument.value['声乐曲'];
    const rawRow = Array.isArray(rawRows) ? rawRows[row.index] : null;
    if (rawRow && typeof rawRow === 'object' && !Array.isArray(rawRow)) {
      const targetRow = rawRow as Record<string, unknown>;
      const rawList = row.markers.map((marker) => {
        const raw: Record<string, unknown> = {};
        applyMarkerToRaw(raw, marker);
        return raw;
      });
      targetRow['标记'] = rawList;
      row.markers.forEach((marker, index) => {
        marker.rawIndex = index;
      });
      const rowDoc = buildRowViews(projectDocument.value);
      rows.value = rowDoc.rows;
      const nextIndex = rowDoc.rows.findIndex((item) => item.index === row.index);
      if (nextIndex >= 0) activeRowIndex.value = nextIndex;
      refreshProjectPlan();
    }
  }
  clearExport();
  pushProjectHistory();
}

function isOverStaffSvg(clientX: number, clientY: number): boolean {
  const rect = staffSvgRef.value?.getBoundingClientRect();
  if (!rect) return false;
  return (
    rect.left <= clientX && clientX <= rect.right && rect.top <= clientY && clientY <= rect.bottom
  );
}

function isOverScoreHead(clientX: number, clientY: number): boolean {
  const rect = scoreHeadRef.value?.getBoundingClientRect();
  if (!rect) return false;
  return (
    rect.left <= clientX && clientX <= rect.right && rect.top <= clientY && clientY <= rect.bottom
  );
}

function startMarkerCreateDrag(event: PointerEvent) {
  if (event.button !== 0) return;
  if (!activeRow.value) return;
  event.preventDefault();
  closeMarkerEditor();
  const startX = event.clientX;
  const startY = event.clientY;
  markerDragPreviewVisible.value = true;
  markerDragOffset.value = { dx: 0, dy: 0 };
  const onMove = (moveEvent: PointerEvent) => {
    markerDragOffset.value = {
      dx: moveEvent.clientX - startX,
      dy: moveEvent.clientY - startY,
    };
    markerDraggingOverStaff.value = isOverStaffSvg(moveEvent.clientX, moveEvent.clientY);
  };
  const finish = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };
  const onUp = (upEvent: PointerEvent) => {
    finish();
    const over = isOverStaffSvg(upEvent.clientX, upEvent.clientY);
    markerDragPreviewVisible.value = false;
    markerDragOffset.value = { dx: 0, dy: 0 };
    markerDraggingOverStaff.value = false;
    if (!over) return;
    const row = activeRow.value;
    const rect = staffSvgRef.value?.getBoundingClientRect();
    if (!row || !rect || !rect.width || !rect.height) return;
    const scaleX = staffWidth.value / rect.width;
    const scaleY = STAFF_HEIGHT / rect.height;
    const maxBeats = Math.max(0.125, row.totalBeats);
    const localX = (upEvent.clientX - rect.left) * scaleX;
    const localY = (upEvent.clientY - rect.top) * scaleY;
    const time = clampNumber(localX / beatWidth.value, 0.125, maxBeats - 0.125);
    const pitch = viewYToPitchExact(localY, pitchScrollRow.value);
    row.markers.push({
      rawIndex: -1,
      time,
      pitch,
      icon: '铅笔',
      opacity: 1,
      hue: 0,
      content: '',
    });
    commitRowMarkers(row);
  };
  const onCancel = () => {
    finish();
    markerDragPreviewVisible.value = false;
    markerDragOffset.value = { dx: 0, dy: 0 };
    markerDraggingOverStaff.value = false;
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
}

function startMarkerDrag(event: PointerEvent, staffMarker: StaffMarker) {
  if (event.button !== 0 || staffMarker.offscreen) return;
  const row = activeRow.value;
  if (!row) return;
  const marker = row.markers[staffMarker.markerIndex];
  const rect = staffSvgRef.value?.getBoundingClientRect();
  if (!marker || !rect || !rect.width || !rect.height) return;
  event.preventDefault();
  event.stopPropagation();
  closeMarkerEditor();
  const scaleX = staffWidth.value / rect.width;
  const scaleY = STAFF_HEIGHT / rect.height;
  const startClientX = event.clientX;
  const startClientY = event.clientY;
  const startTime = marker.time;
  const scrollRow = pitchScrollRow.value;
  const startY = pitchToViewY(marker.pitch, scrollRow);
  const maxBeats = Math.max(0.125, row.totalBeats);
  const visibleA = viewYToPitchExact(STAFF_HEIGHT - 8, scrollRow);
  const visibleB = viewYToPitchExact(8, scrollRow);
  const minPitch = Math.min(visibleA, visibleB);
  const maxPitch = Math.max(visibleA, visibleB);
  markerDragActive.value = { rowIndex: row.index, markerIndex: staffMarker.markerIndex };
  markerDragPreviewVisible.value = true;
  markerHoverKey.value = null;
  const onMove = (moveEvent: PointerEvent) => {
    if (isOverScoreHead(moveEvent.clientX, moveEvent.clientY)) {
      markerDeleteHover.value = true;
      return;
    }
    markerDeleteHover.value = false;
    const time = clampNumber(
      startTime + ((moveEvent.clientX - startClientX) * scaleX) / beatWidth.value,
      0.125,
      maxBeats - 0.125,
    );
    let pitch = viewYToPitchExact(
      startY + (moveEvent.clientY - startClientY) * scaleY,
      scrollRow,
    );
    if (pitch < minPitch) pitch = minPitch;
    if (pitch > maxPitch) pitch = maxPitch;
    if (time === marker.time && pitch === marker.pitch) return;
    marker.time = time;
    marker.pitch = pitch;
  };
  const finish = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };
  const resetDrag = () => {
    markerDeleteHover.value = false;
    markerDragActive.value = null;
    markerDragPreviewVisible.value = false;
    markerDraggingOverStaff.value = false;
    markerDragOffset.value = { dx: 0, dy: 0 };
  };
  const onUp = (upEvent: PointerEvent) => {
    finish();
    if (isOverScoreHead(upEvent.clientX, upEvent.clientY)) {
      row.markers.splice(staffMarker.markerIndex, 1);
    }
    resetDrag();
    commitRowMarkers(row);
  };
  const onCancel = () => {
    finish();
    resetDrag();
    commitRowMarkers(row);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
}

function closeMarkerEditor() {
  if (!markerEditor.value) return;
  document.body.removeEventListener('click', onMarkerEditorDocumentClick, true);
  document.removeEventListener('keyup', onMarkerEditorDocumentKeyup, true);
  const editor = markerEditor.value;
  markerEditor.value = null;
  markerHoverKey.value = null;
  const row = rows.value.find((item) => item.index === editor.rowIndex);
  const marker = row?.markers[editor.markerIndex];
  let changed = false;
  if (row && marker) {
    const current = JSON.stringify({
      icon: marker.icon,
      opacity: marker.opacity,
      hue: marker.hue,
      content: marker.content,
    });
    changed = current !== markerEditorInitial;
  }
  markerEditorInitial = '';
  if (changed && row) {
    commitRowMarkers(row);
    saveTempProject();
  }
}

function onMarkerEditorDocumentClick(event: MouseEvent) {
  const panel = markerEditorPanelRef.value;
  if (!panel) return;
  if (panel.contains(event.target as Node)) return;
  closeMarkerEditor();
}

function onMarkerEditorDocumentKeyup(event: KeyboardEvent) {
  if (event.key === 'Enter') closeMarkerEditor();
}

function openMarkerEditor(event: MouseEvent, staffMarker: StaffMarker) {
  if (staffMarker.offscreen) return;
  event.preventDefault();
  event.stopPropagation();
  const row = activeRow.value;
  if (!row) return;
  const marker = row.markers[staffMarker.markerIndex];
  if (!marker) return;
  closeMarkerEditor();
  markerEditorInitial = JSON.stringify({
    icon: marker.icon,
    opacity: marker.opacity,
    hue: marker.hue,
    content: marker.content,
  });
  const target = event.currentTarget as Element | null;
  const targetRect = target?.getBoundingClientRect();
  const staffRect = staffSvgRef.value?.getBoundingClientRect();
  let centerX = targetRect
    ? (targetRect.left + targetRect.right) / 2
    : staffRect
      ? staffRect.left + (staffMarker.x * staffRect.width) / staffWidth.value
      : 0;
  let top = targetRect
    ? targetRect.bottom
    : staffRect
      ? staffRect.top + (staffMarker.y * staffRect.height) / STAFF_HEIGHT
      : 0;
  centerX += window.scrollX;
  top += window.scrollY;
  markerEditorAnchorCenterX = centerX;
  markerEditor.value = {
    rowIndex: row.index,
    markerIndex: staffMarker.markerIndex,
    left: Math.max(0, centerX),
    top,
  };
  document.body.addEventListener('click', onMarkerEditorDocumentClick, true);
  document.addEventListener('keyup', onMarkerEditorDocumentKeyup, true);
  void nextTick(() => {
    const width = markerEditorPanelRef.value?.getBoundingClientRect().width ?? 0;
    if (markerEditor.value) {
      markerEditor.value.left = Math.max(0, markerEditorAnchorCenterX - width / 2);
    }
  });
}

function onMarkerHover(marker: StaffMarker, hovering: boolean) {
  if (marker.offscreen) return;
  markerHoverKey.value = hovering ? marker.key : null;
}

function setMarkerIcon(name: string) {
  const marker = markerEditorMarker.value;
  if (marker) marker.icon = name;
}

function onMarkerContentFocus(event: FocusEvent) {
  const input = event.target as HTMLInputElement | null;
  const marker = markerEditorMarker.value;
  if (input && marker && !marker.content) input.select();
}

function onMarkerOpacityInput(event: Event) {
  const marker = markerEditorMarker.value;
  const input = event.target as HTMLInputElement | null;
  if (marker && input) marker.opacity = Number(input.value);
}

function onMarkerHueInput(event: Event) {
  const marker = markerEditorMarker.value;
  const input = event.target as HTMLInputElement | null;
  if (marker && input) marker.hue = Number(input.value);
}

const markerToolButtonStyle = computed(() => {
  const dragging = markerDragPreviewVisible.value;
  return {
    cursor: dragging ? (markerDraggingOverStaff.value ? 'crosshair' : 'grabbing') : 'grab',
    transform: dragging
      ? `translate(${markerDragOffset.value.dx}px, ${markerDragOffset.value.dy}px)`
      : 'none',
  };
});

const markerToolButtonTitle = computed(() =>
  markerDragPreviewVisible.value ? t('editor.markerDragTitle') : t('editor.mark'),
);

let cancelTechniqueDrag: (() => void) | undefined;
const techniqueDropX = ref<number | null>(null);

function trackTechniquePointer(
  event: PointerEvent,
  move: (e: PointerEvent) => void,
  complete: (e: PointerEvent) => void,
  rollback: () => void,
) {
  const target = event.currentTarget as Element;
  const id = event.pointerId;
  const onMove = (e: PointerEvent) => {
    if (e.pointerId === id) move(e);
  };
  const finish = (e?: PointerEvent) => {
    if (e && e.pointerId !== id) return;
    cancelTechniqueDrag = undefined;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', finish);
    window.removeEventListener('lostpointercapture', finish);
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
    if (e?.type === 'pointerup') complete(e);
    else rollback();
  };
  target.setPointerCapture(id);
  cancelTechniqueDrag = () => finish();
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
  window.addEventListener('lostpointercapture', finish);
}

// The visible controls are only 6–8 px across. Pick the closest one on
// touch so overlapping hit areas don't hide neighbouring parameters.
function pickTechniquePoint(event: PointerEvent) {
  if (event.pointerType !== 'touch' || panOnly.value || !event.isPrimary) return;
  const rect = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  let nearest = 16;
  let begin: (() => void) | undefined;
  for (const handle of techniqueHandles.value) {
    const distance = Math.hypot(x - handle.cx, y - handle.cy);
    if (distance < nearest) {
      nearest = distance;
      begin = () => startTechniqueHandleDrag(event, handle);
    }
  }
  for (const control of techniqueControls.value) {
    const distance = Math.hypot(x - control.x, y - control.y);
    if (distance < nearest) {
      nearest = distance;
      begin = () => startTechniqueControlDrag(event, control);
    }
  }
  begin?.();
}

function startTechniqueHandleDrag(event: PointerEvent, handle: TechniqueHandle) {
  if (event.button !== 0 || !event.isPrimary || panOnly.value || cancelTechniqueDrag) return;
  finishPendingLyrics();
  const row = activeRow.value;
  if (!row) return;
  const tech = row.techniques[handle.eventIndex];
  if (!tech) return;
  const snapshot = { ...tech };
  const target = event.currentTarget as Element | null;
  const svg = target?.closest('svg') as SVGSVGElement | null;
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  event.preventDefault();
  event.stopPropagation();
  const scaleX = staffWidth.value / rect.width;
  const height = techniqueHeight.value;
  const scaleY = height / rect.height;
  const maxBeat = staffWidth.value / beatWidth.value;
  const startClientX = event.clientX;
  const startClientY = event.clientY;
  const initial = {
    start: tech.start,
    end: tech.end,
    peakAt: tech.peakAt,
    peak: tech.peak,
    increase: tech.increase,
  };
  const side = handle.kind === 'neg' ? -1 : 1;
  let signedPeak =
    tech.type === 'amplitude' || tech.type === 'frequency'
      ? (initial.increase ? 1 : -1) * initial.peak
      : side * initial.peak;
  let lastY = startClientY;
  const onMove = (moveEvent: PointerEvent) => {
    if (handle.kind === 'start') {
      const dxBeats = ((moveEvent.clientX - startClientX) * scaleX) / beatWidth.value;
      tech.start = clampNumber(initial.start + dxBeats, 0, initial.peakAt);
      return;
    }
    if (handle.kind === 'end') {
      const dxBeats = ((moveEvent.clientX - startClientX) * scaleX) / beatWidth.value;
      tech.end = clampNumber(initial.end + dxBeats, initial.peakAt, maxBeat);
      return;
    }
    if (!moveEvent.shiftKey) {
      const dxBeats = ((moveEvent.clientX - startClientX) * scaleX) / beatWidth.value;
      tech.peakAt = clampNumber(initial.peakAt + dxBeats, tech.start, tech.end);
    }
    if (moveEvent.altKey) return;
    const currentY = (moveEvent.clientY - rect.top) * scaleY;
    const lastLocalY = (lastY - rect.top) * scaleY;
    const invDelta =
      techniqueValueFromY(currentY, height) - techniqueValueFromY(lastLocalY, height);
    if (!invDelta) return;
    lastY = moveEvent.clientY;
    if (tech.type === 'amplitude' || tech.type === 'frequency') {
      signedPeak = clampNumber(signedPeak + invDelta, -1, 1);
      tech.peak = Math.abs(signedPeak);
      if (signedPeak !== 0) tech.increase = signedPeak > 0;
    } else if (tech.type === 'trill' || tech.type === 'bubble') {
      signedPeak = clampNumber(signedPeak + invDelta, -1, 1);
      tech.peak = Math.abs(signedPeak);
    } else if (tech.type === 'overdrive') {
      const delta = side > 0 ? -invDelta : invDelta;
      tech.peak = clampNumber(Math.abs(tech.peak + delta), 0, 1);
    } else {
      tech.peak = clampNumber(tech.peak + invDelta, 0, 1);
    }
  };
  trackTechniquePointer(event, onMove, () => {
    const keys = Object.keys(snapshot) as (keyof RowTechniqueView)[];
    if (keys.some(key => tech[key] !== snapshot[key])) commitTechniqueEdit(row);
  }, () => Object.assign(tech, snapshot));
}

function startTechniqueControlDrag(event: PointerEvent, control: TechniqueControl) {
  if (event.button !== 0 || !event.isPrimary || panOnly.value || cancelTechniqueDrag) return;
  finishPendingLyrics();
  const row = activeRow.value;
  if (!row) return;
  const tech = row.techniques[control.eventIndex];
  if (!tech) return;
  const snapshot = { ...tech };
  const target = event.currentTarget as Element | null;
  const svg = target?.closest('svg') as SVGSVGElement | null;
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  event.preventDefault();
  event.stopPropagation();
  const scaleX = staffWidth.value / rect.width;
  const height = techniqueHeight.value;
  const scaleY = height / rect.height;
  const maxBeat = staffWidth.value / beatWidth.value;
  const startX = event.clientX;
  const startY = event.clientY;
  const initial = {
    start: tech.start,
    end: tech.end,
    peakAt: tech.peakAt,
    sharp: tech.sharp,
    increase: tech.increase,
    rate: tech.rate,
    phase: tech.phase,
    sineRatio: tech.sineRatio,
    rateGradient: tech.rateGradient,
    echoDelay: tech.echoDelay,
    echoDuration: tech.echoDuration,
    driveGain: tech.driveGain,
    driveSharp: tech.driveSharp,
  };
  const onMove = (moveEvent: PointerEvent) => {
    const dx = (moveEvent.clientX - startX) * scaleX;
    const dy = (moveEvent.clientY - startY) * scaleY;
    const index = control.controlIndex;
    if (index === 0) {
      let delta = dx / beatWidth.value;
      delta = clampNumber(delta, -initial.start, maxBeat - initial.end);
      tech.start = initial.start + delta;
      tech.peakAt = initial.peakAt + delta;
      tech.end = initial.end + delta;
      return;
    }
    if (index === 1) {
      let delta = dy / 20;
      if (
        ((tech.type === 'amplitude' || tech.type === 'frequency') && !initial.increase)
      ) {
        delta = -delta;
      }
      tech.sharp = clampNumber(initial.sharp + delta, 0.1, 10);
      return;
    }
    if (tech.type === 'trill') {
      if (index === 2) {
        tech.rate = clampNumber(initial.rate - (dx / height) * 0.3, 0.1, 10);
      } else if (index === 3) {
        tech.sineRatio = clampNumber(initial.sineRatio + (dx + dy) / height, 0, 1);
      } else if (index === 4) {
        tech.phase = initial.phase - dx / beatWidth.value;
      } else if (index === 5) {
        tech.rateGradient = clampNumber(initial.rateGradient + dx / height, -1, 1);
      }
    } else if (tech.type === 'echo') {
      if (index === 2) {
        const delay = clampNumber(initial.echoDelay + (dx + dy) / height, 1 / 32, 2);
        if (Math.round(tech.echoDuration / delay) >= 2) tech.echoDelay = delay;
      } else if (index === 3) {
        const duration = clampNumber(initial.echoDuration + (dx + dy) / height, 0.25, 8);
        if (Math.round(duration / tech.echoDelay) >= 2) tech.echoDuration = duration;
      }
    } else if (tech.type === 'overdrive') {
      if (index === 2) {
        tech.driveGain = clampNumber(initial.driveGain + (6 * dy) / height, 1, 3);
      } else if (index === 3) {
        tech.driveSharp = clampNumber(initial.driveSharp + (dx + dy) / height, 0, 1);
      }
    }
  };
  trackTechniquePointer(event, onMove, () => {
    const keys = Object.keys(snapshot) as (keyof RowTechniqueView)[];
    if (keys.some(key => tech[key] !== snapshot[key])) commitTechniqueEdit(row);
  }, () => Object.assign(tech, snapshot));
}

function startTechniqueCreateDrag(event: PointerEvent, type: string) {
  if (event.button !== 0 || !event.isPrimary || panOnly.value || cancelTechniqueDrag) return;
  finishPendingLyrics();
  const row = activeRow.value;
  if (!row) return;
  const svg = document.querySelector('.technique-svg') as SVGSVGElement | null;
  if (!svg) return;
  event.preventDefault();
  document.body.style.cursor = 'grabbing';
  const reset = () => {
    techniqueDropX.value = null;
    document.body.style.cursor = '';
  };
  const onMove = (moveEvent: PointerEvent) => {
    const rect = svg.getBoundingClientRect();
    const inside =
      moveEvent.clientX >= rect.left &&
      moveEvent.clientX <= rect.right &&
      moveEvent.clientY >= rect.top &&
      moveEvent.clientY <= rect.bottom;
    techniqueDropX.value = inside ? moveEvent.clientX - rect.left : null;
    document.body.style.cursor = inside ? 'crosshair' : 'grabbing';
  };
  const onUp = (upEvent: PointerEvent) => {
    reset();
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (
      upEvent.clientX < rect.left ||
      upEvent.clientX > rect.right ||
      upEvent.clientY < rect.top ||
      upEvent.clientY > rect.bottom
    ) {
      return;
    }
    const maxBeat = staffWidth.value / beatWidth.value;
    const beat = clampNumber(
      ((upEvent.clientX - rect.left) / rect.width) * maxBeat,
      0.125,
      maxBeat - 0.125,
    );
    const peak = type === 'amplitude' ? 0.8 : type === 'trill' || type === 'bubble' ? 0.4 : 1;
    const tech: RowTechniqueView = {
      rawIndex: -1,
      type,
      start: Math.max(0, beat - 0.25),
      peakAt: beat,
      end: Math.min(maxBeat, beat + 0.25),
      peak,
      sharp: 1,
      increase: true,
      rate: 1,
      phase: 0,
      sineRatio: 1,
      rateGradient: 0,
      echoDelay: 0.6,
      echoDuration: 3,
      driveGain: 1,
      driveSharp: 0.75,
    };
    if (techniqueView.value !== type) techniqueView.value = 'techniques';
    row.techniques.push(tech);
    commitTechniqueEdit(row);
  };
  trackTechniquePointer(event, onMove, onUp, reset);
}


  return { SCROLL_THUMB_HEIGHT, SCROLL_TRACK_TOP, TECH_HEIGHT_MAX, TECH_HEIGHT_MIN, TECH_THUMB_HEIGHT, applyMarkerToRaw, applyTechniqueToRaw, cancelTechniqueDrag, closeMarkerEditor, commitNoteEdit, commitRowMarkers, commitTechniqueEdit, commitTransitionEdit, isOverScoreHead, isOverStaffSvg, lastNoteTap, markerToolButtonStyle, markerToolButtonTitle, onMarkerContentFocus, onMarkerEditorDocumentClick, onMarkerEditorDocumentKeyup, onMarkerHover, onMarkerHueInput, onMarkerOpacityInput, onPitchWheel, openMarkerEditor, pickTechniquePoint, rawNoteAt, relayoutRowNoteTimes, rowWaveformSamples, setMarkerIcon, staffScrollThumbTop, startMarkerCreateDrag, startMarkerDrag, startNoteDrag, startStaffScrollDrag, startTechResize, startTechniqueControlDrag, startTechniqueCreateDrag, startTechniqueHandleDrag, startTransitionDrag, syncStretchToRaw, techMiniTrackHeight, techThumbTop, techniqueDropX, techniqueWaveformPath, trackTechniquePointer };
}
