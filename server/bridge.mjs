import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { synthesizeMidiRequest } from './midi.mjs';
import { SynthesisCache } from './cache.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_BODY_BYTES = 64 * 1024 * 1024;
const EXE_NAME = process.platform === 'win32' ? 'SuperCharm.exe' : 'SuperCharm';
const BACKEND_ROUTE = /^\/api\/backends\/([^/]+)\/(health|synthesize)$/;
const BRIDGE_CACHES = new WeakMap();
const CATALOG_REQUESTS = new WeakMap();

class QueueFull extends Error {}

// Per bridge, not per tab. Transfer a released slot directly to the oldest
// waiter so a burst of new arrivals cannot bypass it.
function renderQueue(limit) {
  let active = 0;
  let queuedBytes = 0;
  const waiting = [];
  return async (size, start) => {
    if (active < limit) {
      active++;
    } else {
      if (waiting.length >= 32 || queuedBytes + size > MAX_BODY_BYTES) {
        throw new QueueFull('Synthesis queue is full. Please retry shortly.');
      }
      queuedBytes += size;
      await new Promise(resolve => waiting.push(resolve));
      queuedBytes -= size;
    }
    try {
      return await start();
    } finally {
      if (waiting.length) waiting.shift()();
      else active--;
    }
  };
}

function bridgeCache(config) {
  let cache = BRIDGE_CACHES.get(config);
  if (!cache) {
    const directory = config.cacheDir ?? null;
    cache = {
      wav: new SynthesisCache({ directory }),
      midi: new SynthesisCache({ maxEntries: 512, directory }),
      runNative: renderQueue(8),
      runMidi: renderQueue(2),
    };
    BRIDGE_CACHES.set(config, cache);
  }
  return cache;
}

export function resolveBackendConfig(overrides = {}) {
  const host = overrides.host ?? process.env.SUPERCHARM_HOST ?? '127.0.0.1';
  const port = Number(overrides.port ?? process.env.SUPERCHARM_PORT ?? 8693);
  const exe = overrides.exe ?? process.env.SUPERCHARM_EXE ?? defaultExe();
  const engines = {
    diffsinger: overrides.diffsingerUrl ?? process.env.DIFFSINGER_URL ?? 'http://127.0.0.1:8692',
    classic: overrides.classicUrl ?? process.env.CLASSIC_URL ?? 'http://127.0.0.1:8691',
  };
  const cacheDir = overrides.cacheDir ?? process.env.SYNTHESIS_CACHE_DIR ?? path.join(REPO_ROOT, '.runtime.local', 'synthesis-cache');
  return { host, port, exe, engines, cacheDir };
}

function engineBase(config, service) {
  const base = config.engines?.[service] ?? 'http://127.0.0.1:' + (service === 'classic' ? 8691 : 8692);
  return String(base).replace(/\/+$/, '');
}

function checkEngine(response, service) {
  const protocol = response.headers.get('SuperCharm-Protocol');
  const engine = response.headers.get('SuperCharm-Engine');
  // Older services predate protocol headers.
  if (protocol !== null && protocol !== '1') throw new Error('Unsupported engine protocol: ' + protocol);
  if (engine !== null && engine !== service) throw new Error('Unexpected engine: ' + engine);
}

async function loadEngineCatalog(config) {
  if (!config.engines) return [];
  const engineEntries = Object.entries(config.engines);
  const groups = await Promise.all(engineEntries.map(async ([service, base]) => {
    const root = String(base).replace(/\/+$/, '');
    try {
      const response = await fetch(root + '/singers', { signal: AbortSignal.timeout(2000) });
      if (!response.ok) return [];
      checkEngine(response, service);
      const engineVersion = response.headers.get('SuperCharm-Version');
      const list = await response.json();
      return Array.isArray(list) ? list.map(item => ({ ...item, engineVersion, service, base: root, remoteId: item.id })) : [];
    } catch {
      return [];
    }
  }));
  let nextId = 0;
  return groups.flat().map(bank => ({ ...bank, id: nextId++ }));
}

function defaultExe() {
  const candidates = [
    path.join(REPO_ROOT, '..', 'SuperCharm', 'build-release', 'bin', EXE_NAME),
    path.join(REPO_ROOT, '..', 'SuperCharm', 'build-release', EXE_NAME),
    path.join(REPO_ROOT, '..', 'SuperCharm', 'cmake-build-cuda', 'bin', EXE_NAME),
    path.join(REPO_ROOT, '..', 'SuperCharm', 'build', 'bin', EXE_NAME),
    path.join(REPO_ROOT, '..', 'SuperCharm', 'build-gpu', 'bin', EXE_NAME),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0];
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('request body is too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody(req, res) {
  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    sendJson(res, 413, { error: error instanceof Error ? error.message : String(error) });
    return { ok: false };
  }
  try {
    return { ok: true, value: JSON.parse(body.toString('utf8')), size: body.length };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    sendJson(res, 400, { error: `request body must be JSON: ${detail}` });
    return { ok: false };
  }
}

function getDaemonHealth({ host, port }) {
  return new Promise((resolve, reject) => {
    const request = http.get({ host, port, path: '/v1/health', timeout: 1500 }, (response) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => {
        resolve({
          statusCode: response.statusCode ?? 502,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      });
    });
    request.on('timeout', () => request.destroy(new Error('backend health check timed out')));
    request.on('error', reject);
  });
}

function runClient({ exe, host, port }, requestJson) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(exe)) {
      reject(new Error(`SuperCharm client executable not found: ${exe} (set SUPERCHARM_EXE)`));
      return;
    }
    const args = ['--client', '--host', String(host), '--port', String(port), '--output', '-'];
    const child = spawn(exe, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    const stdout = [];
    const stderr = [];
    child.stdout.on('data', (chunk) => stdout.push(chunk));
    child.stderr.on('data', (chunk) => stderr.push(chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve({ wav: Buffer.concat(stdout) });
        return;
      }
      const detail = Buffer.concat(stderr).toString('utf8').trim();
      reject(
        new Error(`SuperCharm client exited with code ${code}${detail ? `: ${detail}` : ''}`),
      );
    });
    // An early client exit can close stdin before the full score is written.
    child.stdin.on('error', reject);
    child.stdin.end(requestJson);
  });
}

function createSuperCharmAdapter(config) {
  return {
    descriptor: {
      id: 'supercharm',
      name: 'SuperCharm',
      kind: 'singing-synthesis',
      capabilities: {
        languages: ['chinese', 'english', 'japanese', 'cantonese'],
        supportsSinging: true,
        supportsInstrumentRows: true,
        supportsPhonemeControl: true,
        supportsPitchCurve: true,
        supportsMultiSpeaker: false,
        voicebankFormats: ['supercharm-voicebank'],
        requestFormat: 'supercharm-synthesis-request-v1',
      },
    },
    health: () => getDaemonHealth(config),
    synthesize: (request) => runClient(config, JSON.stringify(request)),
  };
}

/**
 * Build the local bridge backend table. Adapters expose:
 *   descriptor: { id, name, kind, capabilities }
 *   health(): Promise<{ statusCode, body }>
 *   synthesize(requestJson): Promise<{ wav: Buffer }>
 * Tests or future builds can pass `config.backends` (Map or object keyed by id)
 * to add DiffSinger / UTAU-style adapters without changing the HTTP layer.
 */
export function createBackendRegistry(config = resolveBackendConfig()) {
  const adapters = new Map();
  const overrides = config.backends;
  if (overrides instanceof Map) {
    for (const [id, adapter] of overrides) adapters.set(id, adapter);
  } else if (overrides && typeof overrides === 'object') {
    for (const [id, adapter] of Object.entries(overrides)) adapters.set(id, adapter);
  }
  if (!adapters.has('supercharm')) {
    adapters.set('supercharm', createSuperCharmAdapter(config));
  }
  return adapters;
}

function respondHealth(res, health) {
  res.writeHead(health.statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(health.body);
}

async function handleHealth(res, adapter) {
  try {
    respondHealth(res, await adapter.health());
  } catch (error) {
    sendJson(res, 502, { error: error instanceof Error ? error.message : String(error) });
  }
}

function sendWav(res, wav) {
  res.writeHead(200, {
    'Content-Type': 'audio/wav',
    'Content-Length': wav.length,
    'Cache-Control': 'no-store',
  });
  res.end(wav);
}

async function handleSynthesize(req, res, adapter, config) {
  const parsed = await readJsonBody(req, res);
  if (!parsed.ok) return;
  const { wav: cache, runNative } = bridgeCache(config);
  const cacheKey = SynthesisCache.key('adapter', adapter.descriptor.id, parsed.value);
  try {
    const render = async () => (await adapter.synthesize(parsed.value)).wav;
    const wav = await cache.getOrCreate(cacheKey, () => adapter.descriptor.id === 'supercharm'
      ? runNative(parsed.size, render) : render());
    sendWav(res, wav);
  } catch (error) {
    sendJson(res, error instanceof QueueFull ? 503 : 502, { error: error instanceof Error ? error.message : String(error) });
  }
}

async function handleMidiSynthesize(req, res, config) {
  const parsed = await readJsonBody(req, res);
  if (!parsed.ok) return;
  const { midi: cache, runMidi } = bridgeCache(config);
  const cacheKey = SynthesisCache.key('midi', parsed.value);
  let raw;
  try {
    raw = await cache.getOrCreate(cacheKey, () => runMidi(parsed.size, () => synthesizeMidiRequest(parsed.value)));
  } catch (error) {
    sendJson(res, error instanceof QueueFull ? 503 : 502, { error: error instanceof Error ? error.message : String(error) });
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'application/octet-stream',
    'Content-Length': raw.length,
    'X-Sample-Rate': '16000',
    'X-Format': 's16le-mono',
    'Cache-Control': 'no-store',
  });
  res.end(raw);
}

export async function handleBridge(req, res, config) {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  if (!url.pathname.startsWith('/api/')) return false;
  const resolvedConfig = config ?? resolveBackendConfig();
  const registry = createBackendRegistry(resolvedConfig);

  // Never expose a local catalog through an unrelated Host or a cross-site POST.
  const host = req.headers?.host ?? '';
  const localHost = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
  const sameOrigin = !req.headers?.origin || req.headers.origin === 'http://' + host;
  async function localCatalog() {
    if (!localHost || !sameOrigin) return [];
    if (Array.isArray(resolvedConfig.singers)) {
      return resolvedConfig.singers.map((bank, index) => ({
        ...bank.summary,
        id: bank.summary.id ?? index,
        service: 'legacy',
        base: null,
        remoteId: null,
        legacy: bank,
        portraitPath: bank.portraitPath ?? null,
      }));
    }
    // Share overlapping portrait/catalog loads without retaining stale singer IDs.
    const pending = CATALOG_REQUESTS.get(resolvedConfig);
    if (pending) return pending;
    const job = loadEngineCatalog(resolvedConfig);
    CATALOG_REQUESTS.set(resolvedConfig, job);
    try {
      return await job;
    } finally {
      CATALOG_REQUESTS.delete(resolvedConfig);
    }
  }
  if (url.pathname === '/api/singers') {
    if (req.method !== 'GET') sendJson(res, 405, { error: 'GET only' });
    else {
      const localBanks = await localCatalog();
      sendJson(res, 200, localBanks.map((bank) => {
        const summary = { ...bank };
        delete summary.service;
        delete summary.base;
        delete summary.remoteId;
        delete summary.legacy;
        delete summary.portraitPath;
        return summary;
      }));
    }
    return true;
  }

  const portraitMatch = /^\/api\/singers\/(\d+)\/portrait$/.exec(url.pathname);
  if (portraitMatch) {
    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'GET only' });
      return true;
    }
    const bank = (await localCatalog())[Number(portraitMatch[1])];
    if (!bank) {
      sendJson(res, 404, { error: 'no portrait' });
      return true;
    }
    if (bank.legacy) {
      if (!bank.portraitPath || !fs.existsSync(bank.portraitPath)) {
        sendJson(res, 404, { error: 'no portrait' });
        return true;
      }
      const types = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.bmp': 'image/bmp', '.gif': 'image/gif' };
      const type = types[path.extname(bank.portraitPath).toLowerCase()] ?? 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
      fs.createReadStream(bank.portraitPath).pipe(res);
      return true;
    }
    try {
      const upstream = await fetch(`${bank.base}/singers/${bank.remoteId}/portrait`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!upstream.ok) {
        sendJson(res, 404, { error: 'no portrait' });
        return true;
      }
      const body = Buffer.from(await upstream.arrayBuffer());
      res.writeHead(200, {
        'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
        'Content-Length': body.length,
        'Cache-Control': 'no-cache',
      });
      res.end(body);
    } catch (error) {
      sendJson(res, 502, { error: error instanceof Error ? error.message : String(error) });
    }
    return true;
  }

  const discovery = /^\/api\/engines\/(classic|diffsinger)\/(health|capabilities)$/.exec(url.pathname);
  if (discovery) {
    if (!localHost || !sameOrigin) sendJson(res, 403, { error: 'local requests only' });
    else if (req.method !== 'GET') sendJson(res, 405, { error: 'GET only' });
    else {
      const [, service, endpoint] = discovery;
      try {
        const response = await fetch(engineBase(resolvedConfig, service) + '/' + endpoint,
          { signal: AbortSignal.timeout(2000) });
        checkEngine(response, service);
        if (!response.ok) sendJson(res, response.status, { error: 'Engine discovery failed' });
        else sendJson(res, 200, await response.json());
      } catch (error) {
        sendJson(res, 502, { error: error instanceof Error ? error.message : String(error) });
      }
    }
    return true;
  }

  if (url.pathname === '/api/config/onnx') {
    if (!localHost || !sameOrigin) {
      sendJson(res, 403, { error: 'local requests only' });
      return true;
    }
    try {
      let body;
      if (req.method === 'POST') {
        const parsed = await readJsonBody(req, res);
        if (!parsed.ok) return true;
        body = JSON.stringify(parsed.value);
      } else if (req.method !== 'GET') {
        sendJson(res, 405, { error: 'use GET or POST for /api/config/onnx' });
        return true;
      }
      const upstream = await fetch(engineBase(resolvedConfig, 'diffsinger') + '/config/onnx', {
        method: req.method,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body,
        signal: AbortSignal.timeout(20000),
      });
      checkEngine(upstream, 'diffsinger');
      const text = await upstream.text();
      if (req.method === 'POST' && upstream.ok) BRIDGE_CACHES.get(resolvedConfig)?.wav.clear();
      res.writeHead(upstream.status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(text);
    } catch (error) {
      sendJson(res, 502, { error: error instanceof Error ? error.message : String(error) });
    }
    return true;
  }

  if (url.pathname === '/api/backends') {
    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'use GET for /api/backends' });
      return true;
    }
    sendJson(
      res,
      200,
      Array.from(registry.values()).map((adapter) => adapter.descriptor),
    );
    return true;
  }

  const backendMatch = BACKEND_ROUTE.exec(url.pathname);
  if (backendMatch) {
    let backendId;
    try {
      backendId = decodeURIComponent(backendMatch[1]);
    } catch {
      sendJson(res, 400, { error: 'invalid backend id' });
      return true;
    }
    const local = /^singer-(\d+)$/.exec(backendId);
    if (local) {
      const bank = (await localCatalog())[Number(local[1])];
      if (!bank) {
        sendJson(res, 404, { error: `unknown backend: ${backendId}` });
        return true;
      }
      if (backendMatch[2] === 'health') {
        if (req.method !== 'GET') {
          sendJson(res, 405, { error: `use GET for /api/backends/${backendId}/health` });
          return true;
        }
        sendJson(res, 200, { status: 'ok', singer: bank.name, kind: bank.kind });
        return true;
      }
      if (req.method !== 'POST') {
        sendJson(res, 405, { error: `use POST for /api/backends/${backendId}/synthesize` });
        return true;
      }
      const parsed = await readJsonBody(req, res);
      if (!parsed.ok) return true;
      const cache = bridgeCache(resolvedConfig).wav;
      const cacheKey = SynthesisCache.key(
        'local-native-v6',
        bank.engineVersion ?? '',
        bank.service ?? '',
        bank.base ?? '',
        bank.remoteId ?? '',
        bank.folder ?? bank.name ?? '',
        parsed.value,
      );
      try {
        const wav = await cache.getOrCreate(cacheKey, async () => {
          if (bank.legacy) return (await bank.legacy.synthesize(parsed.value)).wav;
          const upstream = await fetch(bank.base + '/synthesize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...parsed.value, singer: bank.remoteId }),
            signal: AbortSignal.timeout(330000),
          });
          checkEngine(upstream, bank.service);
          if (!upstream.ok) {
            let detail = `engine HTTP ${upstream.status}`;
            try {
              const payload = await upstream.json();
              if (payload?.error) detail = payload.error;
            } catch {
              // keep status-only message
            }
            throw new Error(detail);
          }
          return Buffer.from(await upstream.arrayBuffer());
        });
        sendWav(res, wav);
      } catch (error) {
        sendJson(res, 502, { error: error instanceof Error ? error.message : String(error) });
      }
      return true;
    }
    const adapter = registry.get(backendId);
    if (!adapter) {
      sendJson(res, 404, { error: `unknown backend: ${backendId}` });
      return true;
    }
    if (backendMatch[2] === 'health') {
      if (req.method !== 'GET') {
        sendJson(res, 405, { error: `use GET for /api/backends/${backendId}/health` });
        return true;
      }
      await handleHealth(res, adapter);
      return true;
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: `use POST for /api/backends/${backendId}/synthesize` });
      return true;
    }
    await handleSynthesize(req, res, adapter, resolvedConfig);
    return true;
  }

  if (url.pathname === '/api/health') {
    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'use GET for /api/health' });
      return true;
    }
    const supercharm = registry.get('supercharm');
    if (supercharm) {
      await handleHealth(res, supercharm);
    } else {
      sendJson(res, 503, { error: 'supercharm backend is not registered' });
    }
    return true;
  }

  if (url.pathname === '/api/midi-synthesize') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST for /api/midi-synthesize' });
      return true;
    }
    await handleMidiSynthesize(req, res, resolvedConfig);
    return true;
  }

  if (url.pathname === '/api/synthesize') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST for /api/synthesize' });
      return true;
    }
    const supercharm = registry.get('supercharm');
    if (supercharm) {
      await handleSynthesize(req, res, supercharm, resolvedConfig);
    } else {
      sendJson(res, 503, { error: 'supercharm backend is not registered' });
    }
    return true;
  }

  return false;
}
