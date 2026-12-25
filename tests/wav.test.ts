import { describe, expect, it } from 'vitest';
import { decodeWavPcm16, encodeWavPcm16, mixPcm16 } from '../src/core/wav';

describe('wav', () => {
  it('round-trips 16-bit mono PCM samples', () => {
    const samples = Int16Array.from([0, 100, -100, 32767, -32768]);
    const wav = encodeWavPcm16(samples, 16000);
    const decoded = decodeWavPcm16(wav.buffer as ArrayBuffer);
    expect(decoded.sampleRate).toBe(16000);
    expect(decoded.channels).toBe(1);
    expect(Array.from(decoded.samples)).toEqual(Array.from(samples));
  });

  it('mixes lanes with int16 clamping', () => {
    const mixed = mixPcm16([
      Int16Array.from([100, -200, 32767]),
      Int16Array.from([50, 300, 10]),
      Int16Array.from([-20]),
    ]);
    expect(Array.from(mixed)).toEqual([130, 100, 32767]);
  });
});
