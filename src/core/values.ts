export function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function asDict(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function toNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function readFieldInput(event: Event, kind: 'text' | 'number' | 'bool'): unknown {
  const input = event.target as HTMLInputElement | HTMLSelectElement | null;
  if (!input) return '';
  if (kind === 'bool') return (input as HTMLInputElement).checked;
  if (kind === 'number') return Number((input as HTMLInputElement).value);
  return input.value;
}

export function setField(target: object | null | undefined, key: string, value: unknown): void {
  if (!target) return;
  (target as Record<string, unknown>)[key] = value;
}
