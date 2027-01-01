import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('keeps the latest snapshot across storage tiers without deleting on every small edit', async () => {
  let local: string | null = null;
  const setItem = vi.fn((_: string, text: string) => {
    if (text.length > 10) throw new DOMException('full', 'QuotaExceededError');
    local = text;
  });
  vi.stubGlobal('localStorage', {
    getItem: () => local, setItem, removeItem: () => { local = null; },
  });
  const put = vi.fn((value: string) => ({ result: value }));
  const remove = vi.fn(() => ({ result: undefined }));
  const transaction = () => {
    const tx = { objectStore: () => ({ put, delete: remove }), oncomplete: () => {} };
    queueMicrotask(() => tx.oncomplete());
    return tx;
  };
  const opening = { result: { transaction }, onsuccess: () => {} };
  vi.stubGlobal('indexedDB', { open: () => opening });
  const { saveTemporary, clearTemporary, readTemporary } = await import('../src/core/tempProject');
  const old = saveTemporary('first external');
  const latest = saveTemporary('second external');
  opening.onsuccess();
  await Promise.all([old, latest]);
  expect(put).toHaveBeenCalledTimes(1);
  expect(put.mock.calls[0][0]).toBe('second external');
  expect(local).toBe('indexedDB');
  await saveTemporary('small');
  await saveTemporary('edit');
  await saveTemporary('edit');
  expect(await readTemporary()).toBe('edit');
  expect(remove).toHaveBeenCalledTimes(1);
  expect(setItem).toHaveBeenCalledTimes(5);
  const pending = saveTemporary('third external');
  clearTemporary();
  await pending;
  expect(await readTemporary()).toBeNull();
  expect(put).toHaveBeenCalledTimes(1);
});
