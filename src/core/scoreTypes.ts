export interface RulerTick {
  key: string;
  x: number;
  y1: number;
  y2: number;
  major: boolean;
  label?: number;
}

export interface StaffLine {
  pitch: number;
  y: number;
  stroke: string;
}

export interface TechniqueCurve {
  key: string;
  d: string;
  fill: string;
  stroke: string;
}

export interface TechniqueHandle {
  key: string;
  cx: number;
  cy: number;
  eventIndex: number;
  kind: 'start' | 'end' | 'peak' | 'neg';
}

export interface TechniqueControl {
  key: string;
  x: number;
  y: number;
  color: string;
  cols: number;
  rows: number;
  eventIndex: number;
  controlIndex: number;
  cursor: string;
}

export interface StaffNote {
  key: string;
  x: number;
  y: number;
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  endX: number;
  restAfter: boolean;
  display: string;
}

export interface StaffMarker {
  key: string;
  markerIndex: number;
  x: number;
  y: number;
  href: string;
  opacity: number;
  cursor: string;
  offscreen: boolean;
  filter: string;
  title: string;
}

export interface TransitionHandleView {
  key: string;
  noteIndex: number;
  side: 'left' | 'right';
  x: number;
  y: number;
}

export interface MarkerEditorState {
  rowIndex: number;
  markerIndex: number;
  left: number;
  top: number;
}

export interface PianoKey {
  pitch: number;
  name: string;
  solfege: number;
  dots: number;
  dotsBelow: boolean;
  hasBlackBelow: boolean;
  row: number;
}
