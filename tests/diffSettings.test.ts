import { expect, it, vi } from 'vitest';
import { useLocalSingers, type LocalSingerDeps } from '../src/composables/useLocalSingers';

it('batches changed inference controls without restarting the model worker', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
  const post = vi.fn().mockResolvedValue({});
  vi.stubGlobal('fetch', post);
  try {
    const singers = useLocalSingers({ clearExport: vi.fn() } as unknown as LocalSingerDeps);
    singers.diffSettings.value.provider = 'directml';
    singers.diffSettings.value.roles = { pitch: 'auto' };
    singers.updateDiffSetting('pitch_steps', 5);
    singers.updateDiffSetting('stabilize_vowels', true);
    await vi.advanceTimersByTimeAsync(250);
    expect(post).toHaveBeenCalledTimes(1);
    expect(JSON.parse(post.mock.calls[0][1].body)).toEqual({ pitch_steps: 5, stabilize_vowels: true });
    singers.updateDiffSetting('threads', 3);
    await vi.advanceTimersByTimeAsync(250);
    expect(JSON.parse(post.mock.calls[1][1].body)).toEqual({ threads: 3 });
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
