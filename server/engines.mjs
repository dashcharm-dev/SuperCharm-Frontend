import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { engineEntry } from './engine_paths.mjs';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const SERVICE_SCRIPT = fileURLToPath(new URL('engine_service.mjs', import.meta.url));

export const DEFAULT_ENGINES = [
  { port: 8692, engine: 'diffsinger' },
  { port: 8691, engine: 'classic' },
];

function healthy(host, port, timeout = 600) {
  return new Promise((resolve) => {
    const request = http.get({ host, port, path: '/health', timeout }, (response) => {
      response.resume();
      resolve(response.statusCode === 200);
    });
    request.on('timeout', () => request.destroy());
    request.on('error', () => resolve(false));
  });
}

function waitFor(host, port, child, timeout) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    let exited = false;
    child.once('error', error => {
      exited = true;
      clearInterval(timer);
      reject(error);
    });
    child.once('exit', (code) => {
      exited = true;
      clearInterval(timer);
      reject(new Error(`engine exited with code ${code}`));
    });
    const timer = setInterval(async () => {
      if (exited) return;
      if (await healthy(host, port)) {
        clearInterval(timer);
        resolve();
      } else if (Date.now() - started > timeout) {
        clearInterval(timer);
        reject(new Error('engine start timed out'));
      }
    }, 250);
  });
}

/** Start local engine services that are not already listening; returns a stop handle. */
export async function ensureEngines({
  host = '127.0.0.1',
  engines = DEFAULT_ENGINES,
  timeout = 20000,
} = {}) {
  const children = [];
  await Promise.all(engines.map(async ({ port, engine }) => {
    if (process.env[engine.toUpperCase() + '_URL'] || !existsSync(engineEntry)) return;
    if (await healthy(host, port)) return;
    const child = spawn(process.execPath, [SERVICE_SCRIPT, '--port', String(port), '--engine', engine, '--host', host], {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    const prefix = `[${engine}:${port}] `;
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding('utf8');
      let buffer = '';
      stream.on('data', (chunk) => {
        buffer += chunk;
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';
        for (const line of lines) if (line) console.log(prefix + line);
      });
    }
    children.push(child);
    try {
      await waitFor(host, port, child, timeout);
    } catch (error) {
      console.warn(`${prefix}failed to start: ${error instanceof Error ? error.message : String(error)}`);
    }
  }));
  return {
    stop() {
      for (const child of children) {
        if (!child.killed) child.kill();
      }
    },
  };
}
