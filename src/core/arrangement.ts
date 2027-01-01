import { t } from '../i18n';
import { asDict, toNumber } from './values';

export interface ArrangeSlotModel {
  instrumentId: string;
  red: number;
  green: number;
  blue: number;
}

export interface ArrangeNoteModel {
  instrumentIndex: number;
  pitch: number;
  startTimeKey: number;
  duration: number;
  strength: number;
}

export interface ArrangeTrackModel {
  musicSheetType: string;
  echoInstrument: string;
  echoVolume: number;
  name: string;
  note: string;
  color: string;
  typeName: string;
  align: string;
  userDefine: {
    slots: ArrangeSlotModel[];
    volume: number;
    alignPoint: number;
    notes: ArrangeNoteModel[];
  };
}

export interface ArrangePanelState {
  tracks: ArrangeTrackModel[];
  selected: number;
}

export function parseArrangement(raw: unknown): ArrangeTrackModel[] {
  const source = asDict(raw);
  const count = Math.max(0, Math.floor(toNumber(source['musica_array_length'], 0)));
  const tracks: ArrangeTrackModel[] = [];
  for (let index = 0; index < count; index += 1) {
    const prefix = `musica_${index}`;
    const slotCount = Math.max(
      1,
      Math.floor(toNumber(source[`${prefix}_user_define_instrument_count`], 1)),
    );
    const slots: ArrangeSlotModel[] = [];
    for (let slotIndex = 0; slotIndex < slotCount; slotIndex += 1) {
      slots.push({
        instrumentId: String(source[`${prefix}_user_define_instrument_${slotIndex}`] ?? '0'),
        red: Math.floor(toNumber(source[`${prefix}_user_define_instrument_red_${slotIndex}`], 255)),
        green: Math.floor(toNumber(source[`${prefix}_user_define_instrument_green_${slotIndex}`], 0)),
        blue: Math.floor(toNumber(source[`${prefix}_user_define_instrument_blue_${slotIndex}`], 0)),
      });
    }
    const noteCount = Math.max(
      0,
      Math.floor(toNumber(source[`${prefix}_user_define_music_sheet_length`], 0)),
    );
    const notes: ArrangeNoteModel[] = [];
    for (let noteIndex = 0; noteIndex < noteCount; noteIndex += 1) {
      const notePrefix = `${prefix}_user_define_music_sheet_${noteIndex}`;
      notes.push({
        instrumentIndex: Math.floor(toNumber(source[`${notePrefix}_instrument_index`], 0)),
        pitch: Math.floor(toNumber(source[`${notePrefix}_pitch`], 60)),
        startTimeKey: toNumber(source[`${notePrefix}_start`], 0),
        duration: toNumber(source[`${notePrefix}_duration`], 0.5),
        strength: toNumber(source[`${notePrefix}_strength`], 1),
      });
    }
    tracks.push({
      musicSheetType: String(source[`${prefix}_music_sheet_type`] || 'user_edit'),
      echoInstrument: String(source[`${prefix}_echo_instrument`] ?? '0'),
      echoVolume: toNumber(source[`${prefix}_echo_volume`], 1),
      name: String(source[`${prefix}_name`] || t('common.untitled')),
      note: String(source[`${prefix}_note`] || t('tool.arrangeNotePlaceholder')),
      color: String(source[`${prefix}_color`] || 'blue'),
      typeName: String(source[`${prefix}_type`] || ''),
      align: String(source[`${prefix}_align`] || 'left'),
      userDefine: {
        slots,
        volume: toNumber(source[`${prefix}_user_define_volume`], 1),
        alignPoint: toNumber(source[`${prefix}_user_define_align_point`], 0),
        notes,
      },
    });
  }
  return tracks;
}

export function serializeArrangement(tracks: ArrangeTrackModel[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  out['musica_array_length'] = tracks.length;
  tracks.forEach((track, index) => {
    const prefix = `musica_${index}`;
    out[`${prefix}_music_sheet_type`] = track.musicSheetType;
    out[`${prefix}_user_define_volume`] = track.userDefine.volume;
    out[`${prefix}_user_define_align_point`] = track.userDefine.alignPoint;
    out[`${prefix}_user_define_instrument_count`] = track.userDefine.slots.length;
    track.userDefine.slots.forEach((slot, slotIndex) => {
      out[`${prefix}_user_define_instrument_${slotIndex}`] = slot.instrumentId;
      out[`${prefix}_user_define_instrument_red_${slotIndex}`] = slot.red;
      out[`${prefix}_user_define_instrument_green_${slotIndex}`] = slot.green;
      out[`${prefix}_user_define_instrument_blue_${slotIndex}`] = slot.blue;
    });
    out[`${prefix}_user_define_music_sheet_length`] = track.userDefine.notes.length;
    track.userDefine.notes.forEach((note, noteIndex) => {
      const notePrefix = `${prefix}_user_define_music_sheet_${noteIndex}`;
      out[`${notePrefix}_instrument_index`] = note.instrumentIndex;
      out[`${notePrefix}_pitch`] = note.pitch;
      out[`${notePrefix}_start`] = note.startTimeKey;
      out[`${notePrefix}_duration`] = note.duration;
      out[`${notePrefix}_strength`] = note.strength;
    });
    out[`${prefix}_echo_instrument`] = track.echoInstrument;
    out[`${prefix}_echo_volume`] = track.echoVolume;
    out[`${prefix}_name`] = track.name;
    out[`${prefix}_note`] = track.note;
    out[`${prefix}_color`] = track.color;
    out[`${prefix}_type`] = track.typeName;
    out[`${prefix}_align`] = track.align;
  });
  return out;
}
