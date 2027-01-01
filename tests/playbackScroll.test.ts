import { expect, it } from 'vitest';
import { playbackScrollDelta } from '../src/core/playbackScroll';

const viewport = { top: 110, bottom: 600 };
const line = (top: number) => ({ top, bottom: top + 24 });

it('keeps a visible group stationary', () => {
  expect(playbackScrollDelta([line(110), line(576)], 0, viewport)).toBe(0);
});

it('brings a new harmony above subtitles even when the lead is visible', () => {
  const delta = playbackScrollDelta([line(220), line(650)], 0, viewport);
  expect(220 - delta).toBeGreaterThanOrEqual(viewport.top);
  expect(674 - delta).toBeLessThanOrEqual(viewport.bottom);
});

it('keeps the largest group containing the selected part on a crowded page', () => {
  const delta = playbackScrollDelta([line(20), line(460), line(720), line(880)], 1, viewport);
  expect(460 - delta).toBeGreaterThanOrEqual(viewport.top);
  expect(904 - delta).toBeLessThanOrEqual(viewport.bottom);
});

it('aligns the start of a score taller than the viewport', () => {
  expect(playbackScrollDelta([{ top: 710, bottom: 1730 }], 0, viewport)).toBe(600);
});
