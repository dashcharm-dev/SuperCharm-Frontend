import { expect, it } from 'vitest';
import { scheduleBeats } from '../src/core/beatAudio';
import { normalizeAudio, mixGlobalAudio } from '../src/core/globalAudio';

const config = {
  打节拍: [{
    名称: 'A', 开始长度: 1, 周期长度: 2,
    开始: [{ 乐器名称: 'drum', 开始时间: 0, 持续时间: 5 }],
    音符数组: [{ 乐器名称: 'chord', 开始时间: 0, 持续时间: 2 }],
  }],
};
const row = { 音符: [{ 时长: 2 }], 每分钟拍数: 60, 打节拍配置名称: 'A' };
const paragraph = { ...row, 自动谱曲: { 自然段开始: true } };

it('continues the loop across rows without counting parallel voices twice', () => {
  const rows = [row, { ...row, 跟随上一行一起播放: true }, row];
  expect(scheduleBeats(rows, config, 64000).map(h => h.start)).toEqual([0, 16000, 48000]);
});

it('cuts tails when restarting and respects explicit transition settings', () => {
  for (const next of [paragraph, { ...row, 打节拍衔接: '重新开始' }]) {
    const hits = scheduleBeats([row, next], config, 64000);
    expect(hits.map(h => h.start)).toEqual([0, 16000, 32000, 48000]);
    expect(hits[0].end).toBe(32000);
  }
  const rows = [row, { ...paragraph, 打节拍衔接: '继续上一行' }];
  expect(scheduleBeats(rows, config, 64000).map(h => h.start)).toEqual([0, 16000, 48000]);
});

it('converts seconds to sample offsets only once', () => {
  const lane = normalizeAudio({ 原始数据: 'data:audio/wav;base64,AQ==', 平移: -0.5 });
  expect(lane).toMatchObject({ 原始数据: 'AQ==', 平移: -8000 });
  expect(normalizeAudio(lane)).toEqual(lane);
});

it('trims shifted audio at either edge and adds the scaled samples', () => {
  const sum = new Float64Array(3);
  const samples = Float32Array.of(1, 0.5, -1);
  mixGlobalAudio(sum, { samples, offset: -1, volume: 0.5 });
  mixGlobalAudio(sum, { samples, offset: 1, volume: 1 });
  expect([...sum]).toEqual([0.25, 0.5, 0.5]);
});
