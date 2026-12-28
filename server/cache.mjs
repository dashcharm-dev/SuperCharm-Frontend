import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export class SynthesisCache {
  constructor({ maxBytes = 128 * 1024 * 1024, maxEntries = 256, directory = null, maxDiskBytes = 512 * 1024 * 1024 } = {}) {
    this.maxBytes = maxBytes;
    this.maxEntries = maxEntries;
    this.directory = directory;
    this.maxDiskBytes = maxDiskBytes;
    this.bytes = 0;
    this.entries = new Map();
    this.pending = new Map();
    this.writes = 0;
  }

  static key(...parts) {
    const hash = createHash('sha256');
    for (const part of parts) {
      hash.update(typeof part === 'string' ? part : JSON.stringify(part));
      hash.update('\0');
    }
    return hash.digest('hex');
  }

  diskPath(key) {
    return path.join(this.directory, `${key}.bin`);
  }

  async getOrCreate(key, render) {
    const pending = this.pending.get(key);
    if (pending) return pending;
    const hit = this.get(key);
    if (hit) return hit;
    const job = Promise.resolve().then(render);
    this.pending.set(key, job);
    try {
      const audio = await job;
      if (this.pending.get(key) === job) this.set(key, audio);
      return audio;
    } finally {
      if (this.pending.get(key) === job) this.pending.delete(key);
    }
  }

  get(key) {
    const entry = this.entries.get(key);
    if (entry) {
      this.entries.delete(key);
      this.entries.set(key, entry);
      return entry.value;
    }
    if (!this.directory) return undefined;
    try {
      const value = fs.readFileSync(this.diskPath(key));
      this.remember(key, value);
      return value;
    } catch {
      return undefined;
    }
  }

  set(key, value) {
    this.remember(key, value);
    if (!this.directory) return;
    try {
      fs.mkdirSync(this.directory, { recursive: true });
      const target = this.diskPath(key);
      if (!fs.existsSync(target)) {
        const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
        fs.writeFileSync(temp, value);
        try {
          fs.renameSync(temp, target);
        } catch {
          fs.rmSync(temp, { force: true });
        }
      }
      this.writes += 1;
      if (this.writes % 16 === 0) this.pruneDisk();
    } catch {
      // Disk cache is best-effort; the memory cache still serves hits.
    }
  }

  remember(key, value) {
    const size = value?.length ?? 0;
    if (!size || size > this.maxBytes) return;
    const existing = this.entries.get(key);
    if (existing) {
      this.bytes -= existing.size;
      this.entries.delete(key);
    }
    this.entries.set(key, { value, size });
    this.bytes += size;
    while (this.entries.size > this.maxEntries || this.bytes > this.maxBytes) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      const entry = this.entries.get(oldest);
      this.entries.delete(oldest);
      if (entry) this.bytes -= entry.size;
    }
  }

  pruneDisk() {
    try {
      const files = fs.readdirSync(this.directory)
        .filter(name => name.endsWith('.bin'))
        .map(name => {
          const file = path.join(this.directory, name);
          const stat = fs.statSync(file);
          return { file, size: stat.size, time: stat.mtimeMs };
        });
      let total = files.reduce((sum, item) => sum + item.size, 0);
      if (total <= this.maxDiskBytes) return;
      files.sort((a, b) => a.time - b.time);
      const target = this.maxDiskBytes * 0.8;
      for (const item of files) {
        if (total <= target) break;
        fs.rmSync(item.file, { force: true });
        total -= item.size;
      }
    } catch {
      // Best-effort cleanup; the next write retries.
    }
  }

  clear() {
    this.pending.clear();
    this.entries.clear();
    this.bytes = 0;
  }
}
