import { superCharmBackend } from './backends/supercharm';
import { registerSynthesisBackend } from './backends/registry';
import { DashichangG2PEngine } from './g2p/dashichang';
import { registerG2PEngine } from './g2p/registry';

let builtinsRegistered = false;

/**
 * Register built-in G2P engines and synthesis backends. Importing this module
 * for its side effect makes the defaults available before App.vue starts.
 * Future engines (DiffSinger, UTAU/OpenUtau adapters, etc.) can register the
 * same way without changing editor components.
 */
export function registerBuiltinPlugins(): void {
  if (builtinsRegistered) return;
  builtinsRegistered = true;
  registerG2PEngine(new DashichangG2PEngine(), { activate: true });
  registerSynthesisBackend(superCharmBackend, { activate: true });
}

registerBuiltinPlugins();
