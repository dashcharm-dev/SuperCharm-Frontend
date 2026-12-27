import type { RowTechniqueView } from './rows';

export function displayTextWidth(text: string): number {
  let width = 0;
  for (const ch of text) {
    width += (ch.codePointAt(0) ?? 0) > 255 ? 16 : 11;
  }
  return Math.max(11, width);
}

export function polylinePath(points: [number, number][]): string {
  return points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
}

export const TECHNIQUE_RGB: Record<string, string> = {
  amplitude: '0 128 0',
  frequency: '0 0 255',
  articulation_amp: '136 59 12',
  articulation_freq: '149 38 126',
  trill: '50 50 255',
  bubble: '100 0 100',
  echo: '200 150 0',
  overdrive: '0 100 0',
};
export const TIMBRE_SWITCH_RGB = ['170 0 170', '255 0 0', '200 100 0', '90 170 0'];

export function rgbAlpha(rgb: string, alpha: number): string {
  return `rgba(${rgb.replace(/ /g, ',')}, ${alpha})`;
}

export function techniqueDome(event: RowTechniqueView, beat: number): number {
  if (beat <= event.start || beat >= event.end) return 0;
  let angle: number;
  if (beat <= event.peakAt) {
    const span = event.peakAt - event.start;
    angle = Math.abs(span) < 1e-12 ? 0 : (-Math.PI * (event.peakAt - beat)) / span;
  } else {
    const span = event.end - event.peakAt;
    angle = Math.abs(span) < 1e-12 ? 0 : (Math.PI * (beat - event.peakAt)) / span;
  }
  const value = Math.pow(Math.max(0, (1 + Math.cos(angle)) * 0.5), event.sharp);
  return value * event.peak;
}

export function techniqueY(value: number, height: number): number {
  return height / 2 - ((height - 10) * value) / 2;
}

export function techniqueColor(event: RowTechniqueView): string {
  if (event.type.startsWith('timbre_switch_')) {
    const index = Number(event.type.slice('timbre_switch_'.length));
    return TIMBRE_SWITCH_RGB[index - 1] ?? '120 120 120';
  }
  return TECHNIQUE_RGB[event.type] ?? '100 100 100';
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function techniqueValueFromY(y: number, height: number): number {
  return ((height / 2) - y) / ((height - 10) / 2);
}
