import type { PhoneTiming } from './diffTiming';

export interface DecodedWav {
  timings?: Record<string, PhoneTiming>;
  sampleRate: number;
  channels: number;
  samples: Int16Array;
}

export function encodeWavPcm16(samples: Int16Array, sampleRate: number): Uint8Array {
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);
  for (let i = 0; i < samples.length; i += 1) {
    view.setInt16(44 + i * 2, samples[i], true);
  }
  return new Uint8Array(buffer);
}

export function decodeWavPcm16(buffer: ArrayBuffer): DecodedWav {
  const view = new DataView(buffer);
  const readAscii = (offset: number, length: number): string => {
    let text = '';
    for (let i = 0; i < length; i += 1) text += String.fromCharCode(view.getUint8(offset + i));
    return text;
  };
  if (buffer.byteLength < 12 || readAscii(0, 4) !== 'RIFF' || readAscii(8, 4) !== 'WAVE') {
    throw new Error('not a RIFF/WAVE file');
  }
  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  let audioFormat = 0;
  let dataOffset = -1;
  let dataSize = 0;
  let timings: DecodedWav['timings'];
  let offset = 12;
  while (offset + 8 <= buffer.byteLength) {
    const id = readAscii(offset, 4);
    const size = view.getUint32(offset + 4, true);
    if (id === 'fmt ' && offset + 8 + 16 <= buffer.byteLength) {
      audioFormat = view.getUint16(offset + 8, true);
      channels = view.getUint16(offset + 10, true);
      sampleRate = view.getUint32(offset + 12, true);
      bitsPerSample = view.getUint16(offset + 22, true);
    } else if (id === 'dsph' && offset + 8 + size <= buffer.byteLength) {
      timings = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, offset + 8, size)));
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = Math.min(size, buffer.byteLength - dataOffset);
      break;
    }
    offset += 8 + size + (size % 2);
  }
  if (audioFormat !== 1 || bitsPerSample !== 16) {
    throw new Error(`unsupported WAV format (audioFormat=${audioFormat}, bitsPerSample=${bitsPerSample})`);
  }
  if (dataOffset < 0 || channels <= 0) {
    throw new Error('WAV file is missing fmt/data chunks');
  }
  const totalFrames = Math.floor(dataSize / 2 / channels);
  const samples = new Int16Array(totalFrames);
  for (let frame = 0; frame < totalFrames; frame += 1) {
    samples[frame] = view.getInt16(dataOffset + frame * channels * 2, true);
  }
  return { sampleRate, channels, samples, timings };
}

export function mixPcm16(lanes: Int16Array[]): Int16Array {
  const length = lanes.reduce((max, lane) => Math.max(max, lane.length), 0);
  const mixed = new Int16Array(length);
  for (let i = 0; i < length; i += 1) {
    let sum = 0;
    for (const lane of lanes) {
      if (i < lane.length) sum += lane[i];
    }
    mixed[i] = Math.max(-32768, Math.min(32767, sum));
  }
  return mixed;
}
