import { harmonicValues, thicknessValues } from './harmonicControls';
export interface Band {
  开始采样点索引: number;
  结束采样点索引: number;
  开始频率: number;
  结束频率: number;
  当前倍数: number;
  倍频有效: boolean[];
}

export function makeBand(start: number, end: number, hz: number): Band {
  return { 开始采样点索引: start, 结束采样点索引: end, 开始频率: hz, 结束频率: hz,
    当前倍数: 1, 倍频有效: Array.from({length: 50}, () => true) };
}

// Hann-windowed radix-2 FFT. Return magnitudes for positive frequencies.
export function spectrum(pcm: Float32Array, center: number, size = 1024) {
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let i = 0, j = 0; i < size; i++) {
    re[j] = (pcm[center + i - size / 2] ?? 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / size));
    let bit = size >> 1;
    while (j & bit) { j ^= bit; bit >>= 1; }
    j ^= bit;
  }
  for (let width = 2; width <= size; width *= 2) {
    for (let k = 0; k < width / 2; k++) {
      const c = Math.cos(-2 * Math.PI * k / width);
      const s = Math.sin(-2 * Math.PI * k / width);
      for (let i = k; i < size; i += width) {
        const j = i + width / 2;
        const a = re[j] * c - im[j] * s;
        const b = re[j] * s + im[j] * c;
        re[j] = re[i] - a;
        im[j] = im[i] - b;
        re[i] += a;
        im[i] += b;
      }
    }
  }
  return re.slice(0, size / 2).map((v, i) => 4 * Math.hypot(v, im[i]) / size);
}


export function isBand(value: unknown): value is Band {
  return isDraftBand(value) && value.当前倍数 > 0;
}

export function isDraftBand(value: unknown): value is Band {
  if (!value || typeof value !== 'object') return false;
  const b = value as Band;
  return Array.isArray(b.倍频有效) && b.倍频有效.length === 50 &&
    b.倍频有效.every(flag => typeof flag === 'boolean') &&
    Number.isInteger(b.开始采样点索引) && b.开始采样点索引 >= 0 &&
    Number.isInteger(b.结束采样点索引) && b.结束采样点索引 > b.开始采样点索引 &&
    Number.isInteger(b.当前倍数) && (b.当前倍数 === -1 || (b.当前倍数 >= 1 && b.当前倍数 <= 50)) &&
    Number.isFinite(b.开始频率) && b.开始频率 > 0 &&
    Number.isFinite(b.结束频率) && b.结束频率 > 0;
}

export function captureInput(data: Record<string, unknown>) {
  const bands = Array.isArray(data.N倍频数组) && data.N倍频数组.every(isBand) ? data.N倍频数组 : [];
  return {
    sample_rate: Number(data.采样频率) || 16000,
    thickness: thicknessValues(data),
    shaping: harmonicValues(data.整形, 0),
    encoded: String(data.原始数据 || ''),
    regions: bands.map(b => ({
      start: b.开始采样点索引, end: b.结束采样点索引,
      start_hz: b.开始频率, end_hz: b.结束频率, multiplier: b.当前倍数,
      enabled: b.倍频有效.map(Boolean),
    })),
  };
}

export type CaptureInput = ReturnType<typeof captureInput>;
let last: { key: string; rate: number; samples: Promise<number[]> } | undefined;

export async function decodeCapture(source: CaptureInput) {
  const { encoded, sample_rate, regions } = source;
  if (!encoded || !regions.length) throw new Error('Recorded timbre requires audio and harmonic markers.');
  if (!last || last.key !== encoded || last.rate !== sample_rate) {
    const bytes = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0));
    const decoder = new OfflineAudioContext(1, 1, sample_rate);
    const samples = decoder.decodeAudioData(bytes.buffer).then(audio => Array.from(audio.getChannelData(0)));
    last = { key: encoded, rate: sample_rate, samples };
  }
  const pcm = await last.samples;
  // Send only the span the user marked. Never transmit project metadata or the source file.
  const from = Math.min(...regions.map(r=>r.start));
  const end = Math.max(...regions.map(r=>r.end));
  if (from < 0 || end >= pcm.length) throw new Error('Recorded timbre marker outside audio.');
  return { sample_rate, thickness: source.thickness, shaping: source.shaping, samples: pcm.slice(from,end+1),
    regions: regions.map(r => ({ ...r, start:r.start-from, end:r.end-from })) };
}
