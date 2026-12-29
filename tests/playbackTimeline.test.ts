import { expect, it } from 'vitest';
import { createPlaybackTimeline } from '../src/core/playbackTimeline';

const spans = [[1, 4], [3, 5], [1, 2], [2, 2], [7, 6], [8, 9], [9, 10]];
const rows = spans.map(([startSeconds, endSeconds]) => ({ startSeconds, endSeconds }));

it('preserves row order through overlapping vocals, silent gaps and adjacent cuts', () => {
  const at = createPlaybackTimeline(rows);
  expect(at(0)).toEqual([]);
  expect(at(1)).toEqual([0, 2]);
  expect(at(1.99)).toBe(at(1));
  expect(at(2)).toEqual([0]);
  expect(at(3)).toEqual([0, 1]);
  expect(at(4)).toEqual([1]);
  expect(at(5)).toEqual([]);
  expect(at(7)).toBe(at(5));
  expect(at(9)).toEqual([6]);
});

it('matches a full scan for arbitrary forward and backward seeks', () => {
  const at = createPlaybackTimeline(rows);
  for (let i = 0; i < 200; i++) {
    const time = ((i * 47) % 120) / 10;
    expect(at(time)).toEqual(spans.flatMap(([from, to], pos) => from <= time && time < to ? [pos] : []));
  }
});
