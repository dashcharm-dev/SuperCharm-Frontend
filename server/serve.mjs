import fs from 'node:fs';
import http from 'node:http';
import { pipeline } from 'node:stream';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleBridge, resolveBackendConfig } from './bridge.mjs';
import { ensureEngines } from './engines.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = path.join(REPO_ROOT, 'dist');
const port = Number(process.env.FRONTEND_PORT ?? 8694);
const host = process.env.FRONTEND_HOST ?? '127.0.0.1';
const engines = await ensureEngines();
const config = resolveBackendConfig();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.cur': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.gz': 'application/gzip',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

function resolveStaticFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const safePath = path.normalize(decoded).replace(/^([/\\])+/, '');
  const target = path.resolve(DIST_DIR, safePath);
  if (target !== DIST_DIR && !target.startsWith(DIST_DIR + path.sep)) return null;
  const stat = fs.statSync(target, { throwIfNoEntry: false });
  if (stat?.isFile()) return { file: target, stat };
  const index = path.join(DIST_DIR, 'index.html');
  const indexStat = fs.statSync(index, { throwIfNoEntry: false });
  return indexStat?.isFile() ? { file: index, stat: indexStat } : null;
}

const server = http.createServer((req, res) => {
  handleBridge(req, res, config)
    .then((handled) => {
      if (handled) return;
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('method not allowed');
        return;
      }
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const resolved = resolveStaticFile(url.pathname);
      if (!resolved) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('not found. Run "npm run build" first.');
        return;
      }
      const { file, stat } = resolved;
      const ext = path.extname(file).toLowerCase();
      const hashed = path.dirname(file) === path.join(DIST_DIR, 'assets') &&
        /-[A-Za-z0-9_-]{8}\.(js|css)$/.test(file);
      const html = ext === '.html' || ext === '.htm';
      const tag = `W/"${stat.size}-${stat.mtimeMs}"`;
      const cacheHeaders = html ? { 'Cache-Control': 'no-store' } : {
        'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'private, no-cache',
        ETag: tag,
      };
      if (!html && req.headers['if-none-match']?.split(/,\s*/).includes(tag)) {
        res.writeHead(304, cacheHeaders);
        res.end();
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
        'Content-Length': stat.size,
        ...cacheHeaders,
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      // Closing a tab or rebuilding dist during a transfer should only end
      // that response, not leave a file stream with an unhandled error.
      pipeline(fs.createReadStream(file), res, () => {});
    })
    .catch((error) => {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end(String(error));
      }
    });
});

function shutdown() {
  engines.stop();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 500).unref();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

server.listen(port, host, () => {
  console.log(`SuperCharm-Frontend server: http://${host}:${port}`);
  console.log(`backend daemon: ${config.host}:${config.port}; client exe: ${config.exe}`);
});
