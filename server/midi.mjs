import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIV = 88;
const TRACK_COUNT = 10;
let tempSequence = 0;

function firstExisting(candidates) {
  return candidates.find((candidate) => candidate && fs.existsSync(candidate)) ?? '';
}

export function resolveMidiConfig(overrides = {}) {
  const exeCandidates = [
    overrides.timidity,
    process.env.SUPERCHARM_TIMIDITY,
    process.env.ALLSING_TIMIDITY,
    path.join(REPO_ROOT, 'assets', 'timidity.exe'),
    path.join(REPO_ROOT, '..', 'AllSing-Shared', 'Legacy', 'AllSing-Local', 'dist', 'timidity.exe'),
    path.join(REPO_ROOT, '..', 'AllSing-Local', 'dist', 'timidity.exe'),
    'E:\\code\\AllSing-Local\\dist\\timidity.exe',
    'E:\\code\\AllSing-Local\\third_party\\timidity-build\\timidity.exe',
  ];
  const sf2Candidates = [
    overrides.sf2,
    process.env.SUPERCHARM_SF2,
    process.env.ALLSING_SF2,
    path.join(REPO_ROOT, 'assets', 'MidiTimber.sf2'),
    path.join(REPO_ROOT, '..', 'AllSing-Shared', 'Legacy', 'AllSing-Local', 'dist', 'MidiTimber.sf2'),
    path.join(REPO_ROOT, '..', 'AllSing-Local', 'dist', 'MidiTimber.sf2'),
    'E:\\code\\AllSing-Local\\dist\\MidiTimber.sf2',
    'E:\\code\\AllSing-Local\\origin\\TemporaryFiles\\乐器库\\资源\\MidiTimber.sf2',
  ];
  return {
    exe: firstExisting(exeCandidates),
    sf2: firstExisting(sf2Candidates),
  };
}

function putVlq(out, value) {
  let n = Math.max(0, Math.floor(value));
  const bytes = [n & 0x7f];
  n >>= 7;
  while (n > 0) {
    bytes.push((n & 0x7f) | 0x80);
    n >>= 7;
  }
  for (let i = bytes.length - 1; i >= 0; i -= 1) out.push(bytes[i]);
}

function finiteNumber(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clampInt(value, min, max) {
  return Math.max(min, Math.min(max, Math.trunc(value)));
}

export function buildMidi(request) {
  const bpmRaw = finiteNumber(request.bpm, 120);
  const bpm = Math.max(1, Math.round(bpmRaw > 0 ? bpmRaw : 120));
  const beatToSec = 60 / (bpmRaw > 0 ? bpmRaw : 120);
  const tempo = Math.floor(60000000 / bpm);
  const program = finiteNumber(request.program, 0);
  const pitchOverrideRaw = request.pitch_override;
  const pitchOverride =
    typeof pitchOverrideRaw === 'number' && Number.isFinite(pitchOverrideRaw)
      ? Math.round(pitchOverrideRaw)
      : -1;
  const notes = Array.isArray(request.notes) ? request.notes : [];

  const tracks = Array.from({ length: TRACK_COUNT }, () => []);
  let sequence = 0;
  const add = (track, tick, data) => {
    if (track < 0 || track >= TRACK_COUNT) return;
    tracks[track].push({ tick: Math.max(0, Math.round(tick)), sequence: sequence++, data });
  };

  add(0, 0, [0xff, 0x51, 0x03, (tempo >> 16) & 0xff, (tempo >> 8) & 0xff, tempo & 0xff]);
  add(9, 0, [0xc9, 0x1a]);
  const isDrum = program >= 128;
  const channel = isDrum ? 9 : 0;
  if (isDrum) {
    const drumProgram = (Math.round(program) - 128) & 0x7f;
    if (drumProgram !== 0x1a) add(9, 0, [0xc9, drumProgram]);
  } else if (program >= 0 && program < 0x80) {
    add(0, 0, [0xc0, Math.round(program) & 0x7f]);
  }

  let cursor = 0;
  const usedChannels = new Array(TRACK_COUNT).fill(false);
  for (const note of notes) {
    const durationBeats = Math.max(0, finiteNumber(note.duration_beats, 0));
    const durationSec = durationBeats * beatToSec;
    const delta = Math.floor((durationSec / beatToSec) * DIV + 0.5);
    if (note.rest !== true) {
      const midi =
        pitchOverride >= 0 ? pitchOverride : clampInt(finiteNumber(note.midi, 60), 0, 127);
      if (midi >= 0 && midi <= 127) {
        const earlyBeats = Math.max(0, finiteNumber(note.early_end_beats, 0));
        let offDelta = delta;
        if (earlyBeats > 0) {
          const earlySec = earlyBeats * beatToSec;
          offDelta = Math.floor(
            (Math.max(0, durationSec - earlySec) / beatToSec) * DIV + 0.5,
          );
        }
        add(channel, cursor, [0x90 | channel, midi, 0x7f]);
        add(channel, cursor + offDelta, [0x80 | channel, midi, 0x00]);
        usedChannels[channel] = true;
      }
    }
    cursor += delta;
  }
  for (let ch = 0; ch < TRACK_COUNT; ch += 1) {
    if (usedChannels[ch]) continue;
    add(ch, 0, [0x90 | ch, 0x3c, 0x01]);
    add(ch, 1, [0x80 | ch, 0x3c, 0x00]);
  }

  const out = [];
  out.push(
    ...Array.from('MThd', (ch) => ch.charCodeAt(0)),
    0,
    0,
    0,
    6,
    0,
    1,
    0,
    TRACK_COUNT,
    (DIV >> 8) & 0xff,
    DIV & 0xff,
  );
  for (let trackIndex = 0; trackIndex < TRACK_COUNT; trackIndex += 1) {
    const events = tracks[trackIndex].slice().sort((a, b) =>
      a.tick !== b.tick ? a.tick - b.tick : a.sequence - b.sequence,
    );
    const body = [];
    let previousTick = 0;
    for (const event of events) {
      putVlq(body, event.tick - previousTick);
      previousTick = event.tick;
      body.push(...event.data);
    }
    putVlq(body, 0);
    body.push(0xff, 0x2f, 0x00);
    out.push(
      ...Array.from('MTrk', (ch) => ch.charCodeAt(0)),
      (body.length >>> 24) & 0xff,
      (body.length >>> 16) & 0xff,
      (body.length >>> 8) & 0xff,
      body.length & 0xff,
      ...body,
    );
  }
  return Buffer.from(out);
}

export function runTiMidity(midiBuffer, config = resolveMidiConfig()) {
  return new Promise((resolve, reject) => {
    if (!config.exe) {
      reject(new Error('TiMidity++ executable not found (set SUPERCHARM_TIMIDITY)'));
      return;
    }
    if (!config.sf2) {
      reject(new Error('MidiTimber.sf2 not found (set SUPERCHARM_SF2)'));
      return;
    }
    const base = path.join(os.tmpdir(), `allsing_tm_${process.pid}_${++tempSequence}`);
    const midPath = `${base}.mid`;
    const cfgPath = `${base}.cfg`;
    const rawPath = `${base}.raw`;
    const cleanup = () => {
      for (const file of [midPath, cfgPath, rawPath]) {
        try {
          fs.rmSync(file, { force: true });
        } catch {
          // ignore cleanup failures
        }
      }
    };
    try {
      fs.writeFileSync(midPath, midiBuffer);
      fs.writeFileSync(cfgPath, `soundfont "${config.sf2}"\n`);
    } catch (error) {
      cleanup();
      reject(error);
      return;
    }
    const args = [
      '-c',
      cfgPath,
      '--verbose=-10',
      '-OrM1',
      '-o',
      rawPath,
      '-s',
      '16000',
      midPath,
    ];
    const child = spawn(config.exe, args, { windowsHide: true });
    let settled = false;
    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      if (error) reject(error);
      else resolve(result);
    };
    const timer = setTimeout(() => {
      child.kill();
      finish(new Error('TiMidity++ timed out after 60s'));
    }, 60000);
    child.on('error', (error) => finish(error));
    child.on('close', (code) => {
      if (code !== 0) {
        finish(new Error(`TiMidity++ exited with code ${code}`));
        return;
      }
      try {
        const raw = fs.readFileSync(rawPath);
        if (raw.length < 2) {
          finish(new Error('TiMidity++ produced no PCM output'));
          return;
        }
        finish(null, raw.subarray(0, raw.length - (raw.length % 2)));
      } catch (error) {
        finish(error);
      }
    });
  });
}

export async function synthesizeMidiRequest(request) {
  const midi = buildMidi(request);
  const raw = await runTiMidity(midi);
  return raw;
}
