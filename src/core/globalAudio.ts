type Data = Record<string, unknown>;
export const AUDIO_RATE = 16000;

// Older frontend builds stored a data URL with a seconds offset. Desktop
// projects use raw base64 and a signed offset in 16 kHz samples.
export function normalizeAudio(data: Data) {
  const encoded = typeof data.原始数据 === 'string' ? data.原始数据 : '';
  const prefixed = /^data:[^,]*;base64,/i.test(encoded);
  const offset = Number(data.平移) || 0;
  return {
    ...data,
    文件名: data.文件名 ?? null,
    原始数据: prefixed ? encoded.slice(encoded.indexOf(',')+1) : encoded,
    平移: Math.round(prefixed ? offset * AUDIO_RATE : offset),
    音量: typeof data.音量 === 'number' ? data.音量 : 1,
    被人声滤波干湿比: typeof data.被人声滤波干湿比 === 'number' ? data.被人声滤波干湿比 : 1,
  };
}

export function audioUrl(data: Data) {
  const audio = normalizeAudio(data);
  if (!audio.原始数据) return '';
  const ext = String(audio.文件名).split('.').pop()?.toLowerCase() ?? '';
  const types: Record<string,string> = {
    m4a:'mp4', mp3:'mpeg', flac:'flac', ogg:'ogg', opus:'ogg', webm:'webm', aac:'aac',
  };
  return 'data:audio/' + (types[ext] ?? 'wav') + ';base64,' + audio.原始数据;
}

export interface GlobalLane {
  samples: Float32Array;
  offset: number;
  volume: number;
}

export async function decodeGlobalAudio(data: Data): Promise<GlobalLane | undefined> {
  const audio = normalizeAudio(data);
  if (!audio.原始数据) return;
  const bytes = Uint8Array.from(atob(audio.原始数据), c => c.charCodeAt(0));
  const decoder = new OfflineAudioContext(1,1,AUDIO_RATE);
  const decoded = await decoder.decodeAudioData(bytes.buffer);
  const samples = new Float32Array(decoded.length);
  for (let i=0; i<decoded.numberOfChannels; i++) {
    const channel = decoded.getChannelData(i);
    for (let j=0; j<samples.length; j++) samples[j] += channel[j]/decoded.numberOfChannels;
  }
  return {samples, offset: audio.平移, volume: audio.音量};
}

export function mixGlobalAudio(sum: Float64Array, lane: GlobalLane) {
  const { samples, offset, volume } = lane;
  const end = Math.min(sum.length, samples.length + offset);
  for (let i=Math.max(0,offset); i<end; i++) sum[i] += samples[i-offset]*volume;
}
