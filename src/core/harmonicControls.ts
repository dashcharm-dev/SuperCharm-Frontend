type Dict = Record<string, unknown>;
function num(v: unknown, fallback=0) { return typeof v === 'number' && Number.isFinite(v) ? v : fallback; }
function isDict(v: unknown): v is Dict { return !!v && typeof v === 'object' && !Array.isArray(v); }
function truthy(v: unknown) {return v === true;}

function evalFilterPoint(point: Dict, x: number): number {
  const start = num(point['m开始x']);
  const peak = num(point['m峰的x']);
  const end = num(point['m结束x']);
  if (x <= start || x >= end) return 0;
  let t: number;
  let sharp: number;
  if (x <= peak) {
    const span = peak - start;
    t = Math.abs(span) < 1e-12 ? 0 : (-Math.PI * (peak - x)) / span;
    sharp = num(point['m左尖锐'], 1.0);
  } else {
    const span = end - peak;
    t = Math.abs(span) < 1e-12 ? 0 : (Math.PI * (x - peak)) / span;
    sharp = num(point['m右尖锐'], 1.0);
  }
  let value = ((1 + Math.cos(t)) * 0.5);
  value = Math.pow(Math.max(0, value), sharp);
  value *= num(point['m峰值']);
  if (!truthy(point['m增加'])) value = -value;
  return value;
}

export function evalFilter(filterJson: Dict, x: number): number {
  let total = 0;
  const points = filterJson['控制点数组'];
  if (!Array.isArray(points)) return total;
  for (const point of points) {
    if (!isDict(point)) continue;
    if (num(point['m开始x']) <= x && x <= num(point['m结束x'])) {
      total += evalFilterPoint(point, x);
    }
  }
  return total;
}


export function harmonicValues(curve: unknown, min = -1) {
  return Array.from({length:50}, (_, i) =>
    isDict(curve) ? Math.max(min, Math.min(1, evalFilter(curve, i+1))) : 0);
}

export function thicknessValues(data: Dict) {
  if (data.厚度方式 === '不同频段厚度不同') return harmonicValues(data.不同频段厚度);
  return Array<number>(50).fill(Math.min(1, Math.max(-1, num(data.全频段厚度))));
}
