import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { autoComposeProject, composeDraft, saveComposeDraft, composeTargets, getEyePresets, beatModes, middleModes, endingModes } from '../src/core/autocompose';

function loadFixture(name: string) {
  const raw = readFileSync(resolve(process.cwd(), 'tests/fixtures/autocompose', name));
  return JSON.parse(gunzipSync(raw).toString('utf8')) as Record<string, unknown>;
}

const cases = [
  'poem-wind',
  'poem-sea',
  'poem-varied',
  'genuine-try',
  'genuine-doraemon',
  'genuine-liaoshang',
  'real-maifang',
  'real-dapingceng',
  'real-meinv',
  'genuine-station1',
  'genuine-station2',
  'genuine-station12',
  'synthetic-slide',
  'synthetic-beat',
  'synthetic-mid',
  'synthetic-edge',
  'synthetic-diction',
  'synthetic-pause',
];

describe('auto-compose alignment with the original desktop version', () => {
  for (const name of cases) {
    it(`matches the original .dsc output for ${name}`, () => {
      const input = loadFixture(`${name}.input.json.gz`);
      const expected = loadFixture(`${name}.expected.json.gz`);
      const result = autoComposeProject(input, 0);
      expect(result.warnings).toEqual([]);
      expect(result.success).toBe(true);
      expect(input).toEqual(expected);
    });
  }
});


describe('composition editor', () => {
  it('preserves source positions, unknown settings and non-vocal tracks', () => {
    const row = {
      自动谱曲: JSON.stringify({ custom: 3 }),
      音符: [
        { 音节发音: { 休止符: true } },
        { 音节发音: { 音符显示: '甲' } },
        { 连音: true },
        { 音节发音: { 音符显示: '乙' }, 自动谱曲: '{"custom":4}' },
      ],
    };
    const project = { 声乐曲: [{ 纯音乐: true }, row] };
    const lines = composeDraft(project);
    expect(lines).toHaveLength(1);
    expect(lines[0].text).toBe('甲乙');
    lines[0].auto.自然段开始 = true;
    lines[0].auto.滑音方式 = endingModes[0];
    lines[0].notes[1].auto.节拍方式 = beatModes[0];
    expect(row.音符[3].自动谱曲).toBe('{"custom":4}');
    saveComposeDraft(project, lines);
    expect(project.声乐曲[0]).toEqual({ 纯音乐: true });
    expect(row.自动谱曲).toMatchObject({ custom: 3, 自然段开始: true, 滑音方式: endingModes[0] });
    expect(row.音符[0]).not.toHaveProperty('自动谱曲');
    expect(row.音符[2]).not.toHaveProperty('自动谱曲');
    expect(row.音符[3].自动谱曲).toMatchObject({ custom: 4, 节拍方式: beatModes[0] });
  });

  it('uses the same peak and gap positions as the composition engine', () => {
    const eyes = getEyePresets({});
    const notes = Array.from({ length: 20 }, () => ({}));
    expect(composeTargets(eyes[0], notes).pauses).toEqual([]);
    expect(composeTargets(eyes[1], notes).pauses).toHaveLength(eyes[1].segments.length - 1);
    expect(composeTargets(eyes[0], notes).peaks[0]).toBeGreaterThan(0);
    expect(middleModes).toContain('当前音符时值1拍，颤音');
  });
});
