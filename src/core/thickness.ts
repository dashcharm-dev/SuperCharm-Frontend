import { thicknessValues } from './harmonicControls';
// Legacy key lengths and counts are big-endian. Floating-point data is little-endian.
class Reader {
  private pos = 0;
  constructor(readonly view: DataView) {}
  get left() { return this.view.byteLength - this.pos; }
  count(limit: number) {
    const n = this.view.getUint32(this.pos);
    this.pos += 4;
    if (n > limit) throw new RangeError('Invalid thickness data length');
    return n;
  }
  number() {
    const v = this.view.getFloat64(this.pos, true);
    this.pos += 8;
    if (!Number.isFinite(v)) throw new RangeError('Invalid spectrum');
    return v;
  }
  text() {
    return Array.from({ length: this.count(500000) }, () =>
      String.fromCharCode(this.count(65535))).join('');
  }
  take(size: number) {
    if (size > this.left) throw new RangeError('Truncated thickness data');
    const sub = new DataView(this.view.buffer, this.view.byteOffset + this.pos, size);
    this.pos += size;
    return new Reader(sub);
  }
}

function unpack(data: unknown) {
  if (typeof data !== 'string' || data.length > 8000000) throw new Error('Invalid spectrum');
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  const file = new Reader(new DataView(bytes.buffer));
  const fields = new Map<string, Reader>();
  while (file.left) {
    const key = file.text();
    fields.set(key, file.take(file.count(file.left)));
  }
  return fields;
}

function controls(fields: Map<string, Reader>) {
  const mode = fields.get('厚度方式')?.text();
  const amount = fields.get('全频段厚度')?.number();
  if (!['全频段厚度同一','不同频段厚度不同'].includes(mode ?? '') || amount === undefined) throw new Error('Missing thickness settings');
  const curve = JSON.parse(fields.get('不同频段厚度')?.text() ?? '{}');
  if (!curve || !Array.isArray(curve.控制点数组)) throw new Error('Invalid thickness curve');
  return {厚度方式:mode, 全频段厚度:amount, 不同频段厚度:curve};
}

export function readControls(data: unknown) {
  try { return controls(unpack(data)); } catch { return undefined; }
}

function int32(value: number) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value);
  return bytes;
}
function stringField(value: string) {
  const buffer = new DataView(new ArrayBuffer(4 * (1 + value.length)));
  buffer.setUint32(0, value.length);
  for (let i = 0; i < value.length; i++) buffer.setUint32(4*(i+1), value.charCodeAt(i));
  return new Uint8Array(buffer.buffer);
}

// Retain every opaque field, including the original spectrum and NaN handles.
export function replaceControls(data: unknown, settings: Record<string, unknown>) {
  const chunks: Uint8Array[] = [];
  for (const [key, {view}] of unpack(data)) {
    let bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    if (key === '厚度方式') bytes = stringField(String(settings.厚度方式));
    if (key === '全频段厚度') {
      bytes = new Uint8Array(8);
      new DataView(bytes.buffer).setFloat64(0, Number(settings.全频段厚度), true);
    }
    if (key === '不同频段厚度') bytes = stringField(JSON.stringify(settings.不同频段厚度));
    chunks.push(stringField(key), int32(bytes.length), bytes);
  }
  return encodeChunks(chunks);
}

function encodeChunks(chunks: Uint8Array[]) {
  let text = '';
  for (const bytes of chunks) {
    for (let i=0; i<bytes.length; i+=8192) text += String.fromCharCode(...bytes.subarray(i,i+8192));
  }
  return btoa(text);
}

export function createThicknessData(spectrum: ArrayBuffer) {
  const fields: [string, Uint8Array][] = [
    ['厚度方式', stringField('全频段厚度同一')],
    ['全频段厚度', new Uint8Array(8)],
    ['不同频段厚度', stringField('{"最小值y": -1, "最大值y": 1, "最小值x": 0, "最大值x": 50, "只能为正": false, "控制点数组":[]}')],
    ['没有滤波的声带音', new Uint8Array(spectrum)],
  ];
  return encodeChunks(fields.flatMap(([key, bytes])=>[stringField(key),int32(bytes.length),bytes]));
}

export function readThickness(data: unknown) {
  try {
    const fields = unpack(data);
    const thickness = thicknessValues(controls(fields));
    const voice = fields.get('没有滤波的声带音');
    if (!voice || voice.text() !== '没有滤波的声带音_贝塞尔') return;
    voice.text();
    voice.number();
    const sample_rate = voice.count(192000);
    const reference_hz = voice.number();
    const frame_size = voice.count(20000);
    voice.take(frame_size * 8);
    const bins = Array.from({length: voice.count(frame_size / 2)}, () =>
      [voice.number(), voice.number()]);
    const knots: number[][] = [];
    const peaks = Array.from({length: voice.count(256)}, () => {
      const hz = voice.number(), magnitude = voice.number();
      const count = voice.count(4096);
      // Single-point bands have undefined handles. The engine supplies their envelope.
      if (count < 3) voice.take(count * 48);
      else for (let i=0; i<count; i++) knots.push(Array.from({length:6},()=>voice.number()));
      return [hz, magnitude, count];
    });
    if (voice.left || sample_rate !== 16000 || peaks.length < 4 || !bins.length) return;
    return { sample_rate, thickness, spectrum: {reference_hz, frame_size, bins, peaks, ...(knots.length ? { knots } : {})} };
  } catch {
    return;
  }
}
