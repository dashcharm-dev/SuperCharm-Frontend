import { ref } from 'vue';

export function usePreviewPlayer() {
  const previewBusy = ref(false);
  const previewError = ref('');
  let preview: HTMLAudioElement | null = null;
  let previewRun = 0;

  function stopPreview() {
    ++previewRun;
    if (preview) {
      preview.pause();
      URL.revokeObjectURL(preview.src);
      preview = null;
    }
    previewBusy.value = false;
  }

  function beginPreview() {
    stopPreview();
    return previewRun;
  }

  function isPreviewCurrent(run: number) {
    return run === previewRun;
  }

  async function playPreviewBlob(blob: Blob, run: number) {
    if (run !== previewRun) return;
    preview = new Audio(URL.createObjectURL(blob));
    preview.onended = stopPreview;
    await preview.play();
  }

  return { previewBusy, previewError, stopPreview, beginPreview, isPreviewCurrent, playPreviewBlob };
}
