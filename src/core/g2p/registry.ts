import type { G2PEngine } from './types';

const engines = new Map<string, G2PEngine>();
let activeEngineId: string | null = null;
const listeners = new Set<(engine: G2PEngine) => void>();

export interface RegisterG2POptions {
  activate?: boolean;
}

export function registerG2PEngine(engine: G2PEngine, options: RegisterG2POptions = {}): G2PEngine {
  engines.set(engine.id, engine);
  if (options.activate || activeEngineId === null) {
    activeEngineId = engine.id;
    for (const listener of listeners) listener(engine);
  }
  return engine;
}

export function getG2PEngine(id: string): G2PEngine | null {
  return engines.get(id) ?? null;
}

export function listG2PEngines(): readonly G2PEngine[] {
  return Array.from(engines.values());
}

export function getActiveG2PEngine(): G2PEngine {
  if (activeEngineId === null) throw new Error('no G2P engine registered');
  const engine = engines.get(activeEngineId);
  if (!engine) throw new Error(`active G2P engine not found: ${activeEngineId}`);
  return engine;
}

export function getActiveG2PEngineId(): string | null {
  return activeEngineId;
}

export function setActiveG2PEngine(id: string): boolean {
  const engine = engines.get(id);
  if (!engine) return false;
  activeEngineId = id;
  for (const listener of listeners) listener(engine);
  return true;
}

export function onActiveG2PEngineChange(listener: (engine: G2PEngine) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
