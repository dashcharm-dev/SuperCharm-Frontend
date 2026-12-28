import { expect, it, vi } from 'vitest';
import { SynthesisCache } from '../src/core/synthesisCache';

it('evicts least recently used audio by bytes including keys, skipping oversized entries', async () => {
  const cache = new SynthesisCache<Uint8Array>(10, 12, v => v.byteLength);
  const render = vi.fn(async () => new Uint8Array(4));
  for (const key of ['a', 'b', 'a', 'c']) await cache.getOrCreate(key, render);
  await cache.getOrCreate('huge', async () => new Uint8Array(20));
  await cache.getOrCreate('a', render);
  expect(render).toHaveBeenCalledTimes(3);
  await cache.getOrCreate('b', render);
  expect(render).toHaveBeenCalledTimes(4);
});

it('shares pending renders, retries failures and respects the entry cap', async () => {
  const cache = new SynthesisCache<number>(1, 100, () => 1);
  const render = vi.fn(async () => 4).mockRejectedValueOnce(new Error('offline'));
  const pair = [cache.getOrCreate('a', render), cache.getOrCreate('a', render)];
  expect((await Promise.allSettled(pair)).map(x => x.status)).toEqual(['rejected', 'rejected']);
  expect(render).toHaveBeenCalledTimes(1);
  for (const key of ['a', 'a', 'b', 'a']) expect(await cache.getOrCreate(key, render)).toBe(4);
  expect(render).toHaveBeenCalledTimes(4);
});
