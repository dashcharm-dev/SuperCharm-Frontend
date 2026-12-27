import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const local = (name) => fileURLToPath(new URL(name, import.meta.url));
const python = process.env.SINGER_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const flags = ['-B', '-X', 'utf8'];

export function loadSingers(host = '127.0.0.1', { kinds } = {}) {
  const file = local('../config.yaml');
  if (!existsSync(file) || !['127.0.0.1', 'localhost', '::1'].includes(host)) return [];
  const index = spawnSync(python, [...flags, local('voicebanks.py'), file],
    { windowsHide: true, encoding: 'utf8', timeout: 60000 });
  if (index.stderr || index.error) console.warn(index.stderr || index.error);
  if (index.status !== 0) return [];
  const allowed = kinds ? new Set(kinds.map(kind => kind.toLowerCase())) : null;
  const banks = JSON.parse(index.stdout)
    .filter(({ summary }) => !allowed || allowed.has(String(summary.kind).toLowerCase()));
  console.log('Local singers:', banks.length);
  // One model at a time, even when the editor requests every row concurrently.
  let queue = Promise.resolve();
  let worker;
  return banks.map(({ summary, root, deps }, id) => ({
    summary: { ...summary, id },
    portraitPath: summary.portrait ? path.join(root, summary.portrait) : null,
    synthesize(request) {
      const job = queue.then(() => {
        if (worker?.id !== id || worker.child.killed || worker.child.exitCode !== null) {
          worker?.stop();
          worker = startWorker(id, root, deps);
        }
        return worker.run(request);
      });
      queue = job.catch(() => {});
      return job;
    },
    reset() {
      if (worker?.id === id) {
        worker.stop();
        worker = undefined;
      }
    },
  }));
}

function startWorker(id, root, deps) {
  const child = spawn(python, [...flags, local('render.py'), '--worker', root, deps],
    { windowsHide: true });
  let idle;
  let pending;
  let stderr = '';
  child.stderr.setEncoding('utf8').on('data', text => {
    process.stderr.write(text);
    stderr = (stderr + text).slice(-2048);
  });
  function stop(error) {
    clearTimeout(idle);
    if (!child.killed) child.kill();
    if (pending) {
      clearTimeout(pending.timeout);
      pending.reject(error ?? new Error(stderr || 'Local synthesis worker stopped'));
      pending = undefined;
    }
  }
  child.on('error', stop);
  child.stdin.on('error', stop);
  child.on('close', () => stop());

  child.stdout.on('data', chunk => {
    if (!pending) return;
    const p = pending;
    // The signed four-byte header can itself span two pipe reads.
    if (p.size === undefined) {
      const header = Buffer.concat([p.header, chunk]);
      if (header.length < 4) {
        p.header = header;
        return;
      }
      p.size = header.readInt32LE();
      chunk = header.subarray(4);
    }
    p.chunks.push(chunk);
    p.bytes += chunk.length;
    if (p.bytes < Math.abs(p.size)) return;
    clearTimeout(p.timeout);
    pending = undefined;
    const data = Buffer.concat(p.chunks);
    if (p.size < 0) p.reject(new Error(data.toString('utf8')));
    else p.resolve({ wav: data });
    idle = setTimeout(stop, 60000);
  });

  function run(request) {
    clearTimeout(idle);
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => stop(new Error('Local synthesis timed out')), 300000);
      pending = { resolve, reject, timeout, bytes: 0, header: Buffer.alloc(0), chunks: [] };
      child.stdin.write(JSON.stringify(request) + '\n');
    });
  }
  return { id, child, run, stop };
}
