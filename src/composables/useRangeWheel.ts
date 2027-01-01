import { onBeforeUnmount, onMounted } from 'vue';

function rangeInputFrom(target: EventTarget | null): HTMLInputElement | null {
  if (!(target instanceof Element)) return null;
  const input = target.closest('input[type="range"]') as HTMLInputElement | null;
  return input && !input.disabled ? input : null;
}

function applyRangeValue(input: HTMLInputElement, raw: number) {
  if (!Number.isFinite(raw)) return;
  const min = Number(input.min || 0);
  const max = input.max === '' ? 100 : Number(input.max);
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return;
  const stepValue = Number(input.step);
  const step = Number.isFinite(stepValue) && stepValue > 0 ? stepValue : 1;
  const decimals = Math.min(6, Math.max(
    (String(raw).split('.')[1] ?? '').length,
    (String(step).split('.')[1] ?? '').length,
    (String(min).split('.')[1] ?? '').length,
    (String(max).split('.')[1] ?? '').length,
  ));
  const next = Number(Math.min(max, Math.max(min, raw)).toFixed(decimals));
  if (next === Number(input.value)) return;
  input.value = String(next);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

export function useRangeWheel() {
  function onWheel(event: WheelEvent) {
    if (event.ctrlKey || event.metaKey || !event.deltaY) return;
    const input = rangeInputFrom(event.target);
    if (!input) return;
    event.preventDefault();
    const stepValue = Number(input.step);
    const step = Number.isFinite(stepValue) && stepValue > 0 ? stepValue : 1;
    const current = Number(input.value);
    if (!Number.isFinite(current)) return;
    applyRangeValue(input, current + (event.deltaY < 0 ? 1 : -1) * step);
  }

  function onMouseDown(event: MouseEvent) {
    if (event.button !== 1) return;
    const input = rangeInputFrom(event.target);
    if (!input) return;
    event.preventDefault();
    const rawDefault = input.dataset.default ?? input.getAttribute('value');
    if (rawDefault === null || rawDefault === undefined || rawDefault === '') return;
    applyRangeValue(input, Number(rawDefault));
  }

  function onAuxClick(event: MouseEvent) {
    if (event.button !== 1 || !rangeInputFrom(event.target)) return;
    event.preventDefault();
  }

  onMounted(() => {
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousedown', onMouseDown, true);
    window.addEventListener('auxclick', onAuxClick, true);
  });
  onBeforeUnmount(() => {
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('mousedown', onMouseDown, true);
    window.removeEventListener('auxclick', onAuxClick, true);
  });
}
