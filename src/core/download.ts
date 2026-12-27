export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function saveLegacyTextFile(fileName: string, content: string) {
  downloadBlob(
    new Blob([`\uFEFF${content}`], { type: 'text/plain;charset=utf-8' }),
    fileName,
  );
}
