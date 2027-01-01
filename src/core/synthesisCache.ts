// Account for PCM buffers and serialized request keys, using two bytes per
// character as a conservative estimate. Object overhead is bounded by count.
export class SynthesisCache<T> {
  private readonly entries = new Map<string, { value: T; size: number }>();
  private readonly pending = new Map<string, Promise<T>>();
  private bytes = 0;

  constructor(
    private readonly limit: number,
    private readonly budget: number,
    private readonly byteLength: (value: T) => number,
  ) {}

  async getOrCreate(key: string, render: () => Promise<T>): Promise<T> {
    const hit = this.entries.get(key);
    if (hit) {
      this.entries.delete(key);
      this.entries.set(key, hit);
      return hit.value;
    }
    const existing = this.pending.get(key);
    if (existing) return existing;
    const job = render();
    this.pending.set(key, job);
    try {
      const value = await job;
      const size = key.length * 2 + this.byteLength(value);
      if (size > this.budget || this.limit < 1) return value;
      while (this.entries.size >= this.limit || this.bytes + size > this.budget) {
        const oldest = this.entries.entries().next().value;
        if (!oldest) break;
        this.bytes -= oldest[1].size;
        this.entries.delete(oldest[0]);
      }
      this.entries.set(key, { value, size });
      this.bytes += size;
      return value;
    } finally {
      this.pending.delete(key);
    }
  }
}
