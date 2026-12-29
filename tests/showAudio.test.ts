import { expect, it, vi } from 'vitest';
import { mixShowAudio, showAudio } from '../src/core/showAudio';

function buffer(...data: number[][]) {
  const channels = data.map(samples => Float32Array.from(samples));
  return {
    sampleRate: 100, length: data[0].length, numberOfChannels: data.length,
    getChannelData: (channel: number) => channels[channel],
  } as AudioBuffer;
}
const context = {
  createBuffer: (count: number, length: number) =>
    buffer(...Array.from({ length: count }, () => Array(length).fill(0))),
};

it('aligns stereo backing with the mask, keeps the vocal duration and leaves sources intact', () => {
  const vocal = buffer(Array(11).fill(0.2));
  const result = mixShowAudio(context, vocal, buffer([1, 0], [-1, 0]));
  expect(result.length).toBe(11);
  expect(result.getChannelData(0)[7]).toBeCloseTo(0.2);
  expect(result.getChannelData(0)[8]).toBeCloseTo(0.76);
  expect(result.getChannelData(1)[8]).toBeCloseTo(-0.36);
  expect(result.getChannelData(0)[10]).toBeCloseTo(0.2);
  expect(vocal.getChannelData(0)[8]).toBeCloseTo(0.2);
});

it('uses one peak gain for both channels and reuses the finished mix on replay', async () => {
  const vocal = buffer(Array(9).fill(1));
  const fetchTrack = vi.fn().mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValue(new Response(new Uint8Array(4)));
  vi.stubGlobal('fetch', fetchTrack);
  const ctx = { ...context, decodeAudioData: async () => buffer([1], [0]) };
  try {
    await expect(showAudio(ctx, vocal)).rejects.toThrow('Instrumental.wav');
    const mix = await showAudio(ctx, vocal);
    expect(mix.getChannelData(0)[8]).toBeCloseTo(0.96);
    expect(mix.getChannelData(1)[8]).toBeCloseTo(0.96 / 1.56);
    expect(await showAudio(ctx, vocal)).toBe(mix);
    expect(fetchTrack).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
  }
});
