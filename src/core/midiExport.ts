type Dict = Record<string, unknown>;

interface ExportedNote {
  slot: string;
  midiIdx: number;
  duration: number;
  strength: number;
  offset: number;
}

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function collectNoteSequence(project: Dict): {
  tempo: number;
  notes: ExportedNote[];
  text: string;
} {
  const rows = (Array.isArray(project['声乐曲']) ? project['声乐曲'] : []).filter(isDict);
  const notes: ExportedNote[] = [];
  let cumBeats = 0;
  const firstRow = rows[0];
  const firstBpm = firstRow ? num(firstRow['调号'], 0x3c) : 0x3c;
  const firstTempo = firstRow ? num(firstRow['每分钟拍数'], 88) : 88;
  let textValue = `midi_string_1_0'${firstTempo}`;
  const addNote = (note: ExportedNote) => {
    notes.push(note);
    textValue += `'${note.slot};${note.midiIdx};${note.duration};${note.strength};${note.offset}`;
  };
  for (const row of rows) {
    const keySignature = num(row['调号'], 0x3c);
    const bpm = num(row['每分钟拍数'], 88);
    const rap = row['说唱'] === true;
    const instruments = Array.isArray(row['乐器']) ? row['乐器'] : [];
    const slot = row['纯音乐'] === true ? text(instruments[0]) : '0';
    const rawNotes = (Array.isArray(row['音符']) ? row['音符'] : []).filter(isDict);
    for (const note of rawNotes) {
      const syllable = isDict(note['音节发音']) ? note['音节发音'] : {};
      const isTied = note['连音'] === true;
      const isRest = syllable['休止符'] === true || note['休止符'] === true;
      const hasLeftJoin = !isTied && isRest;
      let midiIdx = hasLeftJoin ? -1 : Math.round(num(note['音高'], 60));
      let duration = num(note['时长'], 0.5);
      if (midiIdx !== -1) {
        midiIdx += keySignature - firstBpm;
        midiIdx += firstBpm - 0x3c;
      }
      duration *= firstTempo / bpm;
      if (!rap) addNote({ slot, midiIdx, duration, strength: 1, offset: cumBeats });
      cumBeats += duration;
    }
  }
  return { tempo: firstTempo, notes, text: textValue };
}

export function buildMidiString(project: Dict): string {
  return collectNoteSequence(project).text;
}

function putVlq(out: number[], value: number) {
  let v = Math.max(0, Math.round(value));
  const bytes = [v & 0x7f];
  v >>>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(...bytes);
}

function parseProgram(slot: string): number {
  const star = slot.lastIndexOf('✾');
  if (star < 0) return 0;
  const match = /^\s*(-?\d+)/.exec(slot.slice(star + 1));
  return match ? Number(match[1]) & 0x7f : 0;
}

export function buildMidiFile(project: Dict): Uint8Array {
  const sequence = collectNoteSequence(project);
  const DIV = 480;
  const tempoUs = Math.round(60000000 / Math.max(1, sequence.tempo));
  const slotList = [...new Set(sequence.notes.map((note) => note.slot))];
  const eventsByTrack: Array<Array<{ tick: number; order: number; data: number[] }>> = slotList.map(
    () => [],
  );
  const slotTrack = new Map<string, number>();
  slotList.forEach((slot, index) => slotTrack.set(slot, index));
  for (const note of sequence.notes) {
    if (note.midiIdx < 0) continue;
    const trackIndex = slotTrack.get(note.slot) ?? 0;
    const channel = trackIndex % 16;
    const midi = Math.max(0, Math.min(127, Math.round(note.midiIdx)));
    const startTick = Math.round(note.offset * DIV);
    const endTick = Math.max(startTick + 1, Math.round((note.offset + note.duration) * DIV));
    const events = eventsByTrack[trackIndex];
    events.push({ tick: startTick, order: 1, data: [0x90 | channel, midi, 0x7f] });
    events.push({ tick: endTick, order: 2, data: [0x80 | channel, midi, 0] });
  }
  if (slotList.length === 0) {
    slotList.push('0');
    eventsByTrack.push([]);
    slotTrack.set('0', 0);
  }
  const tracks: number[][] = [];
  const conductor: number[] = [];
  const tempoBytes = [tempoUs & 0xff, (tempoUs >> 8) & 0xff, (tempoUs >> 16) & 0xff];
  putVlq(conductor, 0);
  conductor.push(0xff, 0x51, 0x03, ...tempoBytes);
  putVlq(conductor, 0);
  conductor.push(0xff, 0x58, 0x04, 4, 2, 24, 8);
  tracks.push(conductor);
  slotList.forEach((slot, trackIndex) => {
    const body: number[] = [];
    const channel = trackIndex % 16;
    const program = parseProgram(slot);
    putVlq(body, 0);
    body.push(0xc0 | channel, program);
    const events = eventsByTrack[trackIndex].slice().sort((a, b) =>
      a.tick !== b.tick ? a.tick - b.tick : a.order - b.order,
    );
    let previousTick = 0;
    for (const event of events) {
      putVlq(body, event.tick - previousTick);
      previousTick = event.tick;
      body.push(...event.data);
    }
    putVlq(body, 0);
    body.push(0xff, 0x2f, 0x00);
    tracks.push(body);
  });
  const out: number[] = [];
  out.push(...Array.from('MThd', (ch) => ch.charCodeAt(0)), 0, 0, 0, 6, 0, 1, 0, tracks.length, 0x01, 0xe0);
  for (const body of tracks) {
    out.push(
      ...Array.from('MTrk', (ch) => ch.charCodeAt(0)),
      (body.length >>> 24) & 0xff,
      (body.length >>> 16) & 0xff,
      (body.length >>> 8) & 0xff,
      body.length & 0xff,
      ...body,
    );
  }
  return Uint8Array.from(out);
}
