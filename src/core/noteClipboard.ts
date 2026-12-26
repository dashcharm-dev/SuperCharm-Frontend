export interface CopiedScoreNote {
  midi: number;
  durationBeats: number;
  leftTransition: number;
  rightTransition: number;
}

export interface CopyableScoreNote {
  midi: number;
  durationBeats: number;
  transitionLeftSeconds: number;
  transitionRightSeconds: number;
}

const STORAGE_KEY = 'supercharm.clipboard.notes.v1';

export function serializeCopiedScoreNotes(notes: CopyableScoreNote[]): string {
  const payload = {
    type: 'notes',
    notes: notes.map((note) => ({
      midi: note.midi,
      durationBeats: note.durationBeats,
      leftTransition: note.transitionLeftSeconds,
      rightTransition: note.transitionRightSeconds,
    })),
  };
  return JSON.stringify(payload);
}

export function parseCopiedScoreNotes(text: string): CopiedScoreNote[] | null {
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const record = parsed as Record<string, unknown>;
    if (record.type !== 'notes' || !Array.isArray(record.notes)) return null;
    const notes: CopiedScoreNote[] = [];
    for (const item of record.notes) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
      const note = item as Record<string, unknown>;
      if (
        typeof note.midi !== 'number' ||
        typeof note.durationBeats !== 'number' ||
        typeof note.leftTransition !== 'number' ||
        typeof note.rightTransition !== 'number'
      ) {
        return null;
      }
      notes.push({
        midi: note.midi,
        durationBeats: note.durationBeats,
        leftTransition: note.leftTransition,
        rightTransition: note.rightTransition,
      });
    }
    return notes;
  } catch {
    return null;
  }
}

export async function writeScoreNotesClipboard(notes: CopyableScoreNote[]): Promise<void> {
  const text = serializeCopiedScoreNotes(notes);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, text);
  } catch {
    // storage may be unavailable; clipboard is attempted below
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    }
  } catch {
    // fall back to the localStorage copy above
  }
}

export async function readScoreNotesClipboard(): Promise<CopiedScoreNote[] | null> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
      const text = await navigator.clipboard.readText();
      const parsed = text ? parseCopiedScoreNotes(text) : null;
      if (parsed) return parsed;
    }
  } catch {
    // clipboard permission may be denied; fall back to localStorage
  }
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return parseCopiedScoreNotes(stored);
    }
  } catch {
    // ignore storage failures
  }
  return null;
}
