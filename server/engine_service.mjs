import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSingers } from './singers.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_BODY_BYTES = 64 * 1024 * 1024;

function parseArgs(argv) {
  const options = { port: 8692, engine: 'diffsinger', host: '127.0.0.1' };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (key === '--port') options.port = Number(argv[++i]);
    else if (key === '--engine') options.engine = String(argv[++i]).toLowerCase();
    else if (key === '--host') options.host = String(argv[++i]);
  }
  return options;
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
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
    return null;
  }
  try {
    return JSON.parse(body.toString('utf8'));
  } catch (error) {
    sendJson(res, 400, { error: `request body must be JSON: ${error instanceof Error ? error.message : String(error)}` });
    return null;
  }
}

export function runOnnxSettings(command, updates) {
  const configFile = path.join(REPO_ROOT, 'config.yaml');
  if (!fs.existsSync(configFile)) throw new Error('config.yaml not found');
  const python = process.env.SINGER_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const result = spawnSync(python, ['-B', '-X', 'utf8', path.join(REPO_ROOT, 'server', 'settings.py'), configFile, command], {
    input: updates === undefined ? undefined : JSON.stringify(updates),
    encoding: 'utf8',
    timeout: 15000,
    windowsHide: true,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr.trim() || 'failed to update config.yaml');
  return JSON.parse(result.stdout || '{}');
}

let devicesCache;

export function inferenceDevices() {
  if (devicesCache) return devicesCache;
  const python = process.env.SINGER_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const result = spawnSync(python, ['-B', '-X', 'utf8', path.join(REPO_ROOT, 'server', 'devices.py')], {
    encoding: 'utf8',
    timeout: 15000,
    windowsHide: true,
  });
  if (result.status === 0) {
    try {
      devicesCache = JSON.parse(result.stdout || '{}');
    } catch {
      // keep fallback below
    }
  }
  devicesCache ??= { directml: [], cuda: [], cpu_count: 1 };
  return devicesCache;
}

export function configPayload(command, updates) {
  const settings = runOnnxSettings(command, updates);
  const info = inferenceDevices();
  return {
    ...settings,
    devices: {
      directml: info.directml ?? [],
      cuda: info.cuda ?? [],
    },
    cpu_count: info.cpu_count ?? 1,
  };
}

export function createEngineServer({ engine, port = 8692 }) {
  const kinds = engine === 'diffsinger' ? ['diffsinger'] : engine === 'classic' ? ['classic'] : null;
  const banks = loadSingers('127.0.0.1', { kinds });
  const portraitTypes = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.bmp': 'image/bmp',
    '.gif': 'image/gif',
  };

  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    res.setHeader('Access-Control-Allow-Origin', '*');

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      });
      res.end();
      return;
    }

    if (url.pathname === '/health') {
      if (req.method !== 'GET') return sendJson(res, 405, { error: 'GET only' });
      return sendJson(res, 200, { status: 'ok', engine, port, singers: banks.length });
    }

    if (url.pathname === '/singers') {
      if (req.method !== 'GET') return sendJson(res, 405, { error: 'GET only' });
      return sendJson(res, 200, banks.map(bank => bank.summary));
    }

    const portraitMatch = /^\/singers\/(\d+)\/portrait$/.exec(url.pathname);
    if (portraitMatch) {
      if (req.method !== 'GET') return sendJson(res, 405, { error: 'GET only' });
      const bank = banks[Number(portraitMatch[1])];
      if (!bank?.portraitPath || !fs.existsSync(bank.portraitPath)) {
        return sendJson(res, 404, { error: 'no portrait' });
      }
      const type = portraitTypes[path.extname(bank.portraitPath).toLowerCase()] ?? 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
      fs.createReadStream(bank.portraitPath).pipe(res);
      return;
    }

    if (url.pathname === '/config/onnx' && engine === 'diffsinger') {
      try {
        if (req.method === 'GET') return sendJson(res, 200, configPayload('get'));
        if (req.method === 'POST') {
          const updates = await readJsonBody(req, res);
          if (updates === null) return;
          const payload = configPayload('set', updates);
          if (updates && ['provider', 'device_id', 'threads', 'roles'].some(key => key in updates)) {
            for (const bank of banks) bank.reset?.();
          }
          return sendJson(res, 200, payload);
        }
        return sendJson(res, 405, { error: 'use GET or POST for /config/onnx' });
      } catch (error) {
        return sendJson(res, 400, { error: error instanceof Error ? error.message : String(error) });
      }
    }

    if (url.pathname === '/synthesize') {
      if (req.method !== 'POST') return sendJson(res, 405, { error: 'use POST for /synthesize' });
      const payload = await readJsonBody(req, res);
      if (payload === null) return;
      const selector = payload?.singer;
      let bank;
      if (typeof selector === 'number' || (typeof selector === 'string' && /^\d+$/.test(selector))) {
        bank = banks[Number(selector)];
      } else if (typeof selector === 'string') {
        bank = banks.find(item => item.summary.folder === selector || item.summary.name === selector);
      }
      if (!bank) return sendJson(res, 400, { error: `unknown singer: ${selector}` });
      const request = { ...payload };
      delete request.singer;
      try {
        const { wav } = await bank.synthesize(request);
        res.writeHead(200, {
          'Content-Type': 'audio/wav',
          'Content-Length': wav.length,
          'Cache-Control': 'no-store',
        });
        res.end(wav);
      } catch (error) {
        sendJson(res, 502, { error: error instanceof Error ? error.message : String(error) });
      }
      return;
    }

    sendJson(res, 404, { error: 'not found' });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = parseArgs(process.argv.slice(2));
  const server = createEngineServer(options);
  server.listen(options.port, options.host, () => {
    console.log(`${options.engine} engine service: http://${options.host}:${options.port}`);
  });
  server.on('error', (error) => {
    console.error(`${options.engine} engine service failed on ${options.host}:${options.port}: ${error.message}`);
    process.exit(1);
  });
}
