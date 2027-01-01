import type { RowLanePlan } from './types';

// A prefix is immutable once every lane starting before its end has rendered.
export function playbackOrder(lanes: RowLanePlan[], count: number) {
  const starts = Array<number>(count).fill(Infinity);
  for (const lane of lanes) {
    const i = lane.request_index;
    if (i >= 0 && i < count) starts[i] = Math.min(starts[i], lane.start_sample);
  }
  return starts.map((start, index) => ({ start, index })).sort((a, b) => a.start - b.start);
}

export class PhrasePlayer {
  private nodes = new Set<AudioBufferSourceNode>();
  private endTime = 0;
  private frames = 0;
  private rate = 16000;
  private finished = false;

  constructor(private context: AudioContext, private onEnd: () => void) {}

  get position() {
    return Math.max(0, this.frames / this.rate - Math.max(0, this.endTime - this.context.currentTime));
  }

  append(samples: Int16Array, rate: number, last: boolean) {
    this.finished = last;
    // A later phrase can raise the mix rate. Queued buffers keep their own rate.
    if (rate !== this.rate) {
      this.frames = Math.round(this.frames * rate / this.rate);
      this.rate = rate;
    }
    if (samples.length > this.frames) {
      const buffer = this.context.createBuffer(1, samples.length - this.frames, rate);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < channel.length; i++) channel[i] = samples[this.frames + i] / 32768;
      const node = this.context.createBufferSource();
      node.buffer = buffer;
      node.connect(this.context.destination);
      this.nodes.add(node);
      node.onended = () => {
        node.disconnect();
        this.nodes.delete(node);
        if (this.finished && !this.nodes.size) this.onEnd();
      };
      const start = Math.max(this.context.currentTime, this.endTime);
      node.start(start);
      this.endTime = start + buffer.duration;
      this.frames = samples.length;
    }
    if (last && !this.nodes.size) this.onEnd();
  }

  stop() {
    for (const node of this.nodes) {
      node.onended = null;
      node.stop();
      node.disconnect();
    }
    this.nodes.clear();
  }
}
