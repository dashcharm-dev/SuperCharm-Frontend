import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { synthesizeMidiRequest } from './midi.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_BODY_BYTES = 64 * 1024 * 1024;
const EXE_NAME = process.platform === 'win32' ? 'SuperCharm.exe' : 'SuperCharm';
const BACKEND_ROUTE = /^\/api\/backends\/([^/]+)\/(health|synthesize)$/;

export function resolveBackendConfig(overrides = {}) {
  const host = overrides.host ?? process.env.SUPERCHARM_HOST ?? '127.0.0.1';
  const port = Number(overrides.port ?? process.env.SUPERCHARM_PORT ?? 8693);
  const exe = overrides.exe ?? process.env.SUPERCHARM_EXE ?? defaultExe();
  return { host, port, exe };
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
    return { ok: true, value: JSON.parse(body.toString('utf8')) };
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

async function handleSynthesize(req, res, adapter) {
  const parsed = await readJsonBody(req, res);
  if (!parsed.ok) return;
  try {
    const { wav } = await adapter.synthesize(parsed.value);
    res.writeHead(200, {
      'Content-Type': 'audio/wav',
      'Content-Length': wav.length,
      'Cache-Control': 'no-store',
    });
    res.end(wav);
  } catch (error) {
    sendJson(res, 502, { error: error instanceof Error ? error.message : String(error) });
  }
}

async function handleMidiSynthesize(req, res) {
  const parsed = await readJsonBody(req, res);
  if (!parsed.ok) return;
  try {
    const raw = await synthesizeMidiRequest(parsed.value);
    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': raw.length,
      'X-Sample-Rate': '16000',
      'X-Format': 's16le-mono',
      'Cache-Control': 'no-store',
    });
    res.end(raw);
  } catch (error) {
    sendJson(res, 502, { error: error instanceof Error ? error.message : String(error) });
  }
}

export async function handleBridge(req, res, config) {
  const resolvedConfig = config ?? resolveBackendConfig();
  const registry = createBackendRegistry(resolvedConfig);
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');

  // Never expose a local catalog through an unrelated Host or a cross-site POST.
  const host = req.headers?.host ?? '';
  const localHost = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
  const sameOrigin = !req.headers?.origin || req.headers.origin === 'http://' + host;
  const localBanks = localHost && sameOrigin ? resolvedConfig.singers ?? [] : [];
  if (url.pathname === '/api/singers') {
    if (req.method !== 'GET') sendJson(res, 405, { error: 'GET only' });
    else sendJson(res, 200, localBanks.map(bank => bank.summary));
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
    const adapter = local && backendMatch[2] === 'synthesize'
      ? localBanks[Number(local[1])] : registry.get(backendId);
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
    await handleSynthesize(req, res, adapter);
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
    await handleMidiSynthesize(req, res);
    return true;
  }

  if (url.pathname === '/api/synthesize') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST for /api/synthesize' });
      return true;
    }
    const supercharm = registry.get('supercharm');
    if (supercharm) {
      await handleSynthesize(req, res, supercharm);
    } else {
      sendJson(res, 503, { error: 'supercharm backend is not registered' });
    }
    return true;
  }

  return false;
}
