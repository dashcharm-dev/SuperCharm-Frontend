import type { RowView, RowTechniqueView } from './rows';

// The legacy score uses this resolution for its transition endpoints.
// Visual zoom must not change the pitches sent to a singer.
export const PITCH_GRID = 184;
export const CURVE_RATE = 200;

export function trillPhase(event: RowTechniqueView, beat: number, seconds: number) {
  const progress = (beat - event.start) / Math.max(1e-9, event.end - event.start);
  return (event.rate + .5 * event.rateGradient * progress) * seconds * 8.8 + event.phase;
}

function lastAtOrBefore(sorted: number[], position: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sorted[mid] <= position) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}

export function pitchFunction(row: RowView) {
  if (!row.notes.length) return () => 60;
  const notes = row.notes;
  const midiToFrequency = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);
  const frequencyToMidi = (frequency: number): number => 69 + 12 * Math.log2(frequency / 440);
  // Snapshot reactive note fields once per curve, not once per pixel or sample.
  const starts = notes.map(note => note.startBeats);
  const pitches = notes.map(note => Math.round(note.midi));
  const techniques = row.techniques.slice();
  const transitions = notes.slice(1).map((next, i) => ({
    start: Math.round(notes[i].endBeats * PITCH_GRID - Math.max(0, notes[i].transitionRightSeconds) * PITCH_GRID),
    end: Math.round(next.startBeats * PITCH_GRID + Math.max(0, next.transitionLeftSeconds) * PITCH_GRID),
    from: midiToFrequency(pitches[i]),
    to: midiToFrequency(pitches[i + 1]),
  }));
  // Handles can extend across several notes. Bound the search without assuming
  // that the transition endpoints themselves are sorted.
  const earliest = transitions.map(t => t.start);
  for (let i = earliest.length - 2; i >= 0; i--) earliest[i] = Math.min(earliest[i], earliest[i + 1]);
  const latest = transitions.map(t => t.end);
  for (let i = 1; i < latest.length; i++) latest[i] = Math.max(latest[i], latest[i - 1]);

  const baseMidiAt = (beat: number): number => {
    const x = beat * PITCH_GRID;
    // The original forward scan used the last matching transition on overlap.
    for (let i = lastAtOrBefore(earliest, x); i >= 0 && latest[i] >= x; i--) {
      const { start, end, from, to } = transitions[i];
      if (x < start || x > end) continue;
      const angle = ((start - x + 1) / (end - start + 2)) * Math.PI;
      const factor = (1 - Math.cos(angle)) / 2;
      return frequencyToMidi(from + (to - from) * factor);
    }
    return pitches[Math.max(0, lastAtOrBefore(starts, beat))];
  };
  const midiAt = (beat: number): number => {
    let midi = baseMidiAt(beat);
    for (const technique of techniques) {
      if (beat < technique.start || beat >= technique.end) continue;
      if (technique.type === 'frequency' || technique.type === 'articulation_freq') {
        const semis = technique.peak * 4 * (technique.increase ? 1 : -1);
        const peakRaw = technique.peakAt !== 0 ? technique.peakAt : technique.start;
        const peak = Math.max(
          technique.start + 1e-6,
          Math.min(technique.end - 1e-6, peakRaw),
        );
        const x =
          beat < peak
            ? (beat - technique.start) / (peak - technique.start)
            : (technique.end - beat) / (technique.end - peak);
        const clamped = Math.max(0, Math.min(1, x));
        const sharp = technique.sharp;
        const useCos = !(sharp > 0) || Math.abs(sharp - 1) < 1e-9;
        const shape = useCos
          ? (1 - Math.cos(Math.PI * clamped)) / 2
          : Math.pow(clamped, sharp > 0 ? sharp : 1);
        midi += semis * shape;
      } else if (technique.type === 'trill') {
        const peakRaw = technique.peakAt !== 0 ? technique.peakAt : technique.start;
        let dome = 1;
        if (technique.end > peakRaw) {
          let x: number;
          if (beat <= technique.start) x = 0;
          else if (beat <= peakRaw) {
            x =
              (beat - technique.start) /
              (peakRaw - technique.start !== 0 ? peakRaw - technique.start : 1e-9);
          } else {
            x =
              (technique.end - beat) /
              (technique.end - peakRaw !== 0 ? technique.end - peakRaw : 1e-9);
          }
          x = Math.max(0, Math.min(1, x));
          dome = Math.pow(Math.sin((Math.PI * x) / 2), 5 * technique.sharp);
        }
        const localSeconds = (beat - technique.start) * row.beatSeconds;
        const phase = trillPhase(technique, beat, localSeconds);
        const sine = Math.sin(2 * Math.PI * phase);
        const hash = Math.sin((beat - technique.start) * 12345.6789 + technique.phase * 97.1) * 43758.5453;
        const unit = (hash - Math.floor(hash)) * 2 - 1;
        const wobble = technique.sineRatio * sine + (1 - technique.sineRatio) * unit;
        const amp = 0.22 * Math.pow(Math.max(0, technique.peak), 1.75) * dome;
        const factor = 1 + amp * wobble;
        if (factor > 0) midi += 12 * Math.log2(factor);
      }
    }
    return midi;
  };
  return midiAt;
}

export function samplePitch(row: RowView, seconds: number) {
  const at = pitchFunction(row);
  return Array.from({ length: Math.ceil(seconds * CURVE_RATE) + 1 },
    (_, index) => at(index / CURVE_RATE / row.beatSeconds));
}
