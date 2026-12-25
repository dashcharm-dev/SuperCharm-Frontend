import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createPhonemizerData } from '../src/core/phonemizer';
import { interpretProject, parseDscText } from '../src/core/dsc';
import type { G2pTable, PhonemizerData } from '../src/core/types';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadData(): PhonemizerData {
  const g2p = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/data/mandarin-g2p.json'), 'utf8'),
  ) as G2pTable;
  const lexicon = JSON.parse(
    zlib
      .gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data/mandarin-lexicon.json.gz')))
      .toString('utf8'),
  ) as Record<string, unknown>;
  return createPhonemizerData(g2p, lexicon);
}

interface GoldenPlan {
  total_samples: number;
  requests: unknown[];
  warnings: string[];
}

describe('dsc standard-request conversion', () => {
  it('matches the Python dsc_interpreter golden plan', () => {
    const data = loadData();
    const projectText = fs.readFileSync(
      path.join(ROOT, 'tests/fixtures/sample-project.json'),
      'utf8',
    );
    const golden = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'tests/fixtures/sample-plan.json'), 'utf8'),
    ) as GoldenPlan;
    const plan = interpretProject(parseDscText(projectText), data);
    expect(plan.totalSamples).toBe(golden.total_samples);
    expect(plan.totalSeconds).toBeCloseTo(golden.total_samples / 16000, 12);
    expect(plan.warnings).toEqual(golden.warnings);
    expect(plan.requests).toEqual(golden.requests);
  });

  it('converts technique times from beats to absolute seconds and keeps row-start clear local', () => {
    const data = loadData();
    const projectText = fs.readFileSync(
      path.join(ROOT, 'tests/fixtures/sample-project.json'),
      'utf8',
    );
    const plan = interpretProject(parseDscText(projectText), data);
    const request = plan.requests[0];
    expect(request.notes[0].put_clear_in_previous_note).toBe(false);
    expect(request.notes[1].put_clear_in_previous_note).toBe(true);
    expect(request.techniques[0]).toMatchObject({
      type: 'trill',
      start: 0.05,
      end: 0.3,
      peak_at: 0.15,
    });
  });

  it('rejects projects without 声乐曲', () => {
    const data = loadData();
    expect(() => interpretProject({}, data)).toThrow('missing 声乐曲 array');
  });

  it('strips a UTF-8 BOM when parsing .dsc text', () => {
    const parsed = parseDscText('\uFEFF{"歌曲名称":"x"}');
    expect(parsed['歌曲名称']).toBe('x');
  });
});
