import { valueEye } from '../core/autocompose';
import type { EyeAuxConfig, EyeConfig, EyeSegmentConfig } from '../core/autocompose';
import { toNumber } from './values';

export interface AutoComposeEyeModel {
  名称: string;
  注释: string;
  眼睛数组: Array<Record<string, unknown>>;
  辅助数组: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export interface EyeThumbnail {
  points: string;
  anchors: Array<{ x: number; y: number }>;
}

export function buildEyeThumbnail(eye: EyeConfig): EyeThumbnail {
  const width = 150;
  const height = 50;
  const x0 = 3;
  const x1 = width - 4;
  const y0 = 3;
  const ySpan = height - 7;
  const points: string[] = [];
  for (let x = x0; x <= x1; x += 1) {
    const normX = (x - x0) / (x1 - x0);
    let value = valueEye(eye, normX);
    if (value < -0.5) value = -0.5;
    if (value > 1) value = 1;
    const y = y0 + ySpan * (1 - value);
    points.push(`${x},${y.toFixed(2)}`);
  }
  const anchors: Array<{ x: number; y: number }> = [];
  for (const segment of eye.segments) {
    for (const t of [segment.start, segment.end]) {
      const normX = Math.max(0, Math.min(1, t));
      let value = valueEye(eye, normX);
      if (value < -0.5) value = -0.5;
      if (value > 1) value = 1;
      anchors.push({
        x: x0 + (x1 - x0) * normX,
        y: y0 + ySpan * (1 - value),
      });
    }
  }
  return { points: points.join(' '), anchors };
}

export function rawEyeToConfig(eye: AutoComposeEyeModel): EyeConfig {
  const segments: EyeSegmentConfig[] = [];
  for (const raw of eye.眼睛数组) {
    if (!raw || typeof raw !== 'object') continue;
    segments.push({
      start: toNumber(raw['开始'], 0),
      peakAt: toNumber(raw['峰的时间'], 0.5),
      end: toNumber(raw['结束'], 1),
      peak: toNumber(raw['峰值'], 0.7),
      leftSharp: toNumber(raw['左尖锐'], 1),
      rightSharp: toNumber(raw['右尖锐'], 1),
      startBase: toNumber(raw['开始基值'], 0),
      endBase: toNumber(raw['结束基值'], 0),
    });
  }
  const aux: EyeAuxConfig[] = [];
  for (const raw of eye.辅助数组) {
    if (!raw || typeof raw !== 'object') continue;
    aux.push({
      start: toNumber(raw['开始'], 0.25),
      peakAt: toNumber(raw['峰的'] ?? raw['峰的时间'], 0.5),
      end: toNumber(raw['结束'], 0.75),
      peak: toNumber(raw['峰值'], 1),
      leftSharp: toNumber(raw['左尖锐'], 1),
      rightSharp: toNumber(raw['右尖锐'], 1),
      increase: raw['增加'] !== false,
    });
  }
  return { name: eye.名称, comment: eye.注释, segments, aux };
}
