import type { SynthesisBackend } from './types';

const backends = new Map<string, SynthesisBackend>();
let activeBackendId: string | null = null;
const listeners = new Set<(backend: SynthesisBackend) => void>();

export interface RegisterBackendOptions {
  activate?: boolean;
}

export function registerSynthesisBackend(
  backend: SynthesisBackend,
  options: RegisterBackendOptions = {},
): SynthesisBackend {
  backends.set(backend.id, backend);
  if (options.activate || activeBackendId === null) {
    activeBackendId = backend.id;
    for (const listener of listeners) listener(backend);
  }
  return backend;
}

export function getSynthesisBackend(id: string): SynthesisBackend | null {
  return backends.get(id) ?? null;
}

export function listSynthesisBackends(): readonly SynthesisBackend[] {
  return Array.from(backends.values());
}

export function getActiveSynthesisBackend(): SynthesisBackend {
  if (activeBackendId === null) throw new Error('no synthesis backend registered');
  const backend = backends.get(activeBackendId);
  if (!backend) throw new Error(`active synthesis backend not found: ${activeBackendId}`);
  return backend;
}

export function getActiveSynthesisBackendId(): string | null {
  return activeBackendId;
}

export function setActiveSynthesisBackend(id: string): boolean {
  const backend = backends.get(id);
  if (!backend) return false;
  activeBackendId = id;
  for (const listener of listeners) listener(backend);
  return true;
}

export function onActiveSynthesisBackendChange(
  listener: (backend: SynthesisBackend) => void,
): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
