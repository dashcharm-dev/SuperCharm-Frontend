import { describe, expect, it } from 'vitest';
import {
  evalTechniqueCurve,
  instrumentRowFromRaw,
  mixInstrumentRow,
  parseInstrumentSlots,
} from '../src/core/midi';
import { buildMidi } from '../server/midi.mjs';
import { interpretProject } from '../src/core/dsc';
import type { InstrumentRowPlan, PhonemizerData } from '../src/core/types';

describe('instrument row parsing', () => {
  it('parses instrument slots including fixed-pitch drum programs', () => {
    const slots = parseInstrumentSlots([
      'MidiInstrument✾defalult✾72',
      '',
      'MidiInstrument✾defalult✾154,57',
      'invalid',
      '',
    ]);
    expect(slots).toEqual([
      { slot_index: 0, program: 72, pitch_override: null },
      { slot_index: 2, program: 154, pitch_override: 57 },
    ]);
  });

  it('keeps rests for complete rows and drops rests for simplified rows', () => {
    const base = {
      每分钟拍数: 60,
      声乐曲音量: 0.5,
      乐器: ['MidiInstrument✾defalult✾10', '', '', '', ''],
      音符: [
        { 音高: 60, 时长: 1, 音节发音: { 休止符: false } },
        { 音高: 60, 时长: 2, 音节发音: { 休止符: true } },
      ],
    };
    const complete = instrumentRowFromRaw(base, 3, 1.5, 3);
    expect(complete?.row_index).toBe(3);
    expect(complete?.start_seconds).toBe(1.5);
    expect(complete?.volume).toBe(0.5);
    expect(complete?.notes).toEqual([
      { midi: 60, duration_beats: 1, rest: false, early_end_beats: 0 },
      { midi: 60, duration_beats: 2, rest: true, early_end_beats: 0 },
    ]);

    const simplified = instrumentRowFromRaw(
      {
        ...base,
        音符: [
          { 音高: 60, 时长: 1 },
          { 音高: 60, 时长: 2, 休止符: true },
          { 音高: 64, 时长: 1 },
        ],
      },
      0,
      0,
      4,
    );
    expect(simplified?.notes).toEqual([
      { midi: 60, duration_beats: 1, rest: false, early_end_beats: 0 },
      { midi: 64, duration_beats: 1, rest: false, early_end_beats: 0 },
    ]);
  });

  it('produces instrument rows in the synthesis plan while skipping vocal lanes', () => {
    const data = {
      g2p: {},
      lexicon: {},
      symbolNatural: {},
      symbolStretch: {},
      alphabet: [],
    } as PhonemizerData;
    const plan = interpretProject(
      {
        声乐曲: [
          {
            每分钟拍数: 120,
            纯音乐: true,
            乐器: ['MidiInstrument✾defalult✾72', '', '', '', ''],
            音符: [{ 音高: 60, 时长: 1, 音节发音: { 休止符: false } }],
          },
        ],
      },
      data,
    );
    expect(plan.requests).toEqual([]);
    expect(plan.totalSamples).toBe(8000);
    expect(plan.instruments).toHaveLength(1);
    expect(plan.instruments[0].slots[0]).toEqual({
      slot_index: 0,
      program: 72,
      pitch_override: null,
    });
  });

  it('evaluates technique curves with the original cosine dome', () => {
    const technique = {
      type: 'amplitude',
      start: 0,
      peak_at: 0.5,
      end: 1,
      peak: 0.8,
      sharp: 1,
      strength_increase: true,
      echo_delay_seconds: 0,
      echo_duration_seconds: 0,
      echo_start_freq: -1,
      echo_end_freq: -1,
      echo_shape: 0,
    };
    expect(evalTechniqueCurve(technique, 0)).toBe(0);
    expect(evalTechniqueCurve(technique, 0.5)).toBeCloseTo(0.8, 12);
    expect(evalTechniqueCurve(technique, 1)).toBe(0);
  });
});

describe('MIDI construction', () => {
  it('mirrors the Dashichang TiMidity MIDI layout', () => {
    const midi = buildMidi({
      bpm: 88,
      program: 72,
      pitch_override: null,
      notes: [
        { midi: 60, duration_beats: 1, rest: false, early_end_beats: 0 },
        { midi: 70, duration_beats: 1, rest: true, early_end_beats: 0 },
        { midi: 64, duration_beats: 1, rest: false, early_end_beats: 0.25 },
      ],
    });
    expect(midi.subarray(0, 4).toString('ascii')).toBe('MThd');
    expect(midi.readUInt16BE(8)).toBe(1);
    expect(midi.readUInt16BE(10)).toBe(10);
    expect(midi.readUInt16BE(12)).toBe(88);
    expect(midi.includes(Buffer.from([0xc0, 72]))).toBe(true);
    expect(midi.includes(Buffer.from([0xff, 0x51, 0x03, 0x0a, 0x67, 0x5a]))).toBe(true);
    expect(midi.includes(Buffer.from([0x90, 60, 0x7f]))).toBe(true);
    expect(midi.includes(Buffer.from([0x90, 70, 0x7f]))).toBe(false);
    expect(midi.includes(Buffer.from([0x90, 64, 0x7f]))).toBe(true);
    expect(midi.includes(Buffer.from([0xc9, 0x1a]))).toBe(true);
    expect(midi.includes(Buffer.from([0x99, 0x3c, 0x01]))).toBe(true);
  });

  it('routes drum programs and fixed pitch overrides to channel 9', () => {
    const midi = buildMidi({
      bpm: 120,
      program: 154,
      pitch_override: 57,
      notes: [{ midi: 65.7, duration_beats: 0.5, rest: false, early_end_beats: 0 }],
    });
    expect(midi.includes(Buffer.from([0xc9, 0x1a]))).toBe(true);
    expect(midi.includes(Buffer.from([0xc9, 26]))).toBe(true);
    expect(midi.includes(Buffer.from([0x99, 57, 0x7f]))).toBe(true);
    expect(midi.includes(Buffer.from([0x99, 66, 0x7f]))).toBe(false);
  });
});

describe('instrument row mixing', () => {
  const makeRow = (overrides: Partial<InstrumentRowPlan> = {}): InstrumentRowPlan => ({
    row_index: 0,
    start_seconds: 0,
    total_seconds: 1,
    bpm: 60,
    volume: 1,
    slots: [{ slot_index: 0, program: 0, pitch_override: null }],
    notes: [{ midi: 60, duration_beats: 1, rest: false, early_end_beats: 0 }],
    techniques: [],
    ...overrides,
  });

  it('applies TiMidity boost, slot weights, amplitude and row volume', () => {
    const raw = new Int16Array(16000);
    raw.fill(10000);
    const plain = mixInstrumentRow(makeRow(), [raw]);
    expect(plain[0]).toBeCloseTo((10000 * 5.5) / 32767, 6);

    const rawSecond = new Int16Array(16000);
    rawSecond.fill(20000);
    const weighted = mixInstrumentRow(
      makeRow({
        volume: 0.5,
        slots: [
          { slot_index: 0, program: 0, pitch_override: null },
          { slot_index: 1, program: 10, pitch_override: null },
        ],
        techniques: [
          {
            type: 'timbre_switch_1',
            start: 0,
            peak_at: 0.5,
            end: 1,
            peak: 1,
            sharp: 1,
            strength_increase: null,
            echo_delay_seconds: 0,
            echo_duration_seconds: 0,
            echo_start_freq: -1,
            echo_end_freq: -1,
            echo_shape: 0,
          },
        ],
      }),
      [raw, rawSecond],
    );
    expect(weighted[0]).toBeCloseTo(((10000 * 5.5) / 32767) * 0.5, 4);
    expect(weighted[8000]).toBeCloseTo(((20000 * 5.5) / 32767) * 0.5, 4);
  });

  it('applies amplitude automation and early-end gating', () => {
    const raws = new Int16Array(16000);
    raws.fill(10000);
    const row = makeRow({
      notes: [{ midi: 60, duration_beats: 1, rest: false, early_end_beats: 0.25 }],
      techniques: [
        {
          type: 'amplitude',
          start: 0,
          peak_at: 0.5,
          end: 1,
          peak: 1,
          sharp: 1,
          strength_increase: true,
          echo_delay_seconds: 0,
          echo_duration_seconds: 0,
          echo_start_freq: -1,
          echo_end_freq: -1,
          echo_shape: 0,
        },
      ],
    });
    const mixed = mixInstrumentRow(row, [raws]);
    const base = (10000 * 5.5) / 32767;
    expect(mixed[8000]).toBeCloseTo(base * 2, 4);
    expect(mixed[13000]).toBe(0);
  });
});
