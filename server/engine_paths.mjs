import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const engines = path.resolve(process.env.SUPERCHARM_ENGINES_DIR || path.join(root, '../SuperCharm-Engines'));
export const engineEntry = path.join(engines, 'server', 'engine_service.mjs');

export function engineEnvironment() {
  const config = path.join(root, 'config.yaml');
  const runtime = path.join(root, '.runtime.local');
  return {
    SINGER_CONFIG: path.resolve(process.env.SINGER_CONFIG || (existsSync(config) ? config : path.join(engines, 'config.yaml'))),
    SINGER_RUNTIME: path.resolve(process.env.SINGER_RUNTIME || (existsSync(runtime) ? runtime : path.join(engines, '.runtime.local'))),
  };
}
