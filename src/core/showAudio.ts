import { SHOW_OFFSET_MS } from './videoMask';

// The source instrumental is louder than the synthesized vocals. Keep the
// stereo image and apply a single peak correction across both channels.
const backingGain = 0.56;

export function mixShowAudio(context: Pick<BaseAudioContext, 'createBuffer'>, vocal: AudioBuffer, backing: AudioBuffer) {
  const rate = vocal.sampleRate;
  if (rate !== backing.sampleRate) throw new Error('伴奏与人声采样率不一致');
  const offset = Math.round(SHOW_OFFSET_MS * rate / 1000);
  const mix = context.createBuffer(2, vocal.length, rate);
  let peak = 0;
  for (let channel = 0; channel < 2; channel++) {
    const voice = vocal.getChannelData(channel % vocal.numberOfChannels);
    const music = backing.getChannelData(channel % backing.numberOfChannels);
    const output = mix.getChannelData(channel);
    output.set(voice);
    const end = Math.min(output.length, music.length + offset);
    for (let i = Math.max(0, offset); i < end; i++) output[i] += music[i - offset] * backingGain;
    for (let i = 0; i < output.length; i++) peak = Math.max(peak, Math.abs(output[i]));
  }
  if (peak > 0.96) {
    const gain = 0.96 / peak;
    for (let channel = 0; channel < 2; channel++) {
      const output = mix.getChannelData(channel);
      for (let i = 0; i < output.length; i++) output[i] *= gain;
    }
  }
  return mix;
}

const mixes = new WeakMap<AudioBuffer, Promise<AudioBuffer>>();

export function showAudio(context: Pick<AudioContext, 'createBuffer' | 'decodeAudioData'>, vocal: AudioBuffer) {
  const cached = mixes.get(vocal);
  if (cached) return cached;
  const job = fetch('/show/instrumental.wav')
    .then(async response => {
      if (!response.ok) throw new Error('未找到 Bad Apple!! - Instrumental.wav');
      const backing = await context.decodeAudioData(await response.arrayBuffer());
      return mixShowAudio(context, vocal, backing);
    })
    .catch(error => {
      mixes.delete(vocal);
      throw error;
    });
  mixes.set(vocal, job);
  return job;
}
