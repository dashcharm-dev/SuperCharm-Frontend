import { computed } from 'vue';
import type { Ref } from 'vue';
import { t } from '../i18n';
import type { ArrangePanelState, ArrangeSlotModel, ArrangeTrackModel } from '../core/arrangement';
import { cloneValue } from '../core/values';

export function useArrangePanel(arrangePanel: Ref<ArrangePanelState>) {
  let arrangeCopiedTrack: ArrangeTrackModel | null = null;
  const arrangeSelectedTrack = computed(() => arrangePanel.value.tracks[arrangePanel.value.selected] ?? null);

  function arrangeAddTrack() {
    arrangePanel.value.tracks.push({
      musicSheetType: 'user_edit',
      echoInstrument: '0',
      echoVolume: 1,
      name: t('common.untitled'),
      note: t('tool.arrangeNotePlaceholder'),
      color: 'blue',
      typeName: '',
      align: 'left',
      userDefine: {
        slots: [{ instrumentId: '0', red: 255, green: 0, blue: 0 }],
        volume: 1,
        alignPoint: 0,
        notes: [],
      },
    });
    arrangePanel.value.selected = arrangePanel.value.tracks.length - 1;
  }

  function arrangeDeleteTrack() {
    const tracks = arrangePanel.value.tracks;
    if (tracks.length === 0) return;
    tracks.splice(arrangePanel.value.selected, 1);
    arrangePanel.value.selected = Math.max(0, Math.min(arrangePanel.value.selected, tracks.length - 1));
  }

  function arrangeCopyTrack() {
    const track = arrangeSelectedTrack.value;
    if (track) arrangeCopiedTrack = cloneValue(track);
  }

  function arrangePasteTrack() {
    if (!arrangeCopiedTrack) return;
    arrangePanel.value.tracks.push(cloneValue(arrangeCopiedTrack));
    arrangePanel.value.selected = arrangePanel.value.tracks.length - 1;
  }

  function arrangeInsertTrack() {
    arrangeAddTrack();
  }

  function arrangeAddSlot() {
    arrangeSelectedTrack.value?.userDefine.slots.push({
      instrumentId: '0',
      red: 0,
      green: 128,
      blue: 255,
    });
  }

  function arrangeRemoveSlot() {
    const slots = arrangeSelectedTrack.value?.userDefine.slots;
    if (slots && slots.length > 1) slots.pop();
  }

  function arrangeAddNote() {
    const track = arrangeSelectedTrack.value;
    if (!track) return;
    track.userDefine.notes.push({
      instrumentIndex: 0,
      pitch: 60,
      startTimeKey: 0,
      duration: 0.5,
      strength: 1,
    });
  }

  function setSlotColor(slot: ArrangeSlotModel | null | undefined, event: Event) {
    const input = event.target as HTMLInputElement | null;
    if (!slot || !input) return;
    const match = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(input.value);
    const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(input.value);
    const channels = match
      ? [Number(match[1]), Number(match[2]), Number(match[3])]
      : hex
        ? [parseInt(hex[1], 16), parseInt(hex[2], 16), parseInt(hex[3], 16)]
        : [255, 0, 0];
    slot.red = channels[0];
    slot.green = channels[1];
    slot.blue = channels[2];
  }

  function arrangeRemoveNote(index: number) {
    arrangeSelectedTrack.value?.userDefine.notes.splice(index, 1);
  }

  return {
    arrangeSelectedTrack,
    arrangeAddTrack,
    arrangeDeleteTrack,
    arrangeCopyTrack,
    arrangePasteTrack,
    arrangeInsertTrack,
    arrangeAddSlot,
    arrangeRemoveSlot,
    arrangeAddNote,
    setSlotColor,
    arrangeRemoveNote,
  };
}
