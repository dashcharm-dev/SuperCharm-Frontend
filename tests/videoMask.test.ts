import { expect, it } from 'vitest';
import { maskSize, videoPosition, videoSync } from '../src/core/videoMask';

it('delays or trims the video without looping outside its time range', () => {
  expect(videoPosition(0.2, 500, 5)).toBeNull();
  expect(videoPosition(0.5, 500, 5)).toBe(0);
  expect(videoPosition(0, -750, 5)).toBe(0.75);
  expect(videoPosition(5.5, 500, 5)).toBeNull();
});

it('corrects small drift gradually and seeks after a large jump in either direction', () => {
  expect(videoSync(1, 1.01)).toEqual({ seek: null, rate: 1 });
  expect(videoSync(1, 1.08).rate).toBeLessThan(1);
  expect(videoSync(1, 0.92).rate).toBeGreaterThan(1);
  expect(videoSync(7, 0)).toEqual({ seek: 7, rate: 1 });
  expect(videoSync(0, 6).seek).toBe(0);
});

it('preserves aspect ratio and limits each mask to 960 pixels on its longer edge', () => {
  expect(maskSize(1920, 1080)).toEqual([960, 540]);
  expect(maskSize(1080, 1440)).toEqual([720, 960]);
  expect(maskSize(640, 480)).toEqual([640, 480]);
});
