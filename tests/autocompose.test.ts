import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { autoComposeProject } from '../src/core/autocompose';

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
