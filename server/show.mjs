import { readFile } from 'node:fs/promises';
import { handleBridge, resolveBackendConfig } from './bridge.mjs';

const sources = new Map([
  ['/show/score.dsc', ['Bad Apple!! - Main + Harm.dsc', 'application/json']],
  ['/show/instrumental.wav', ['Bad Apple!! - Instrumental.wav', 'audio/wav']],
  ['/show/mask.mp4', ['【東方】Bad Apple!! ＰＶ【影絵】_360p.mp4', 'video/mp4']],
]);
const config = { ...resolveBackendConfig(), singers: [] };

// Only the named show files are served. The rest of the media folder stays private.
export async function handleShow(req, res) {
  const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
  if (pathname.startsWith('/api/')) {
    if (['/api/health', '/api/backends/supercharm/health', '/api/backends/supercharm/synthesize'].includes(pathname)) {
      return handleBridge(req, res, config);
    }
  } else if (!pathname.startsWith('/show/')) return false;

  const source = sources.get(pathname);
  if (!source || req.method !== 'GET' || !['localhost:8888', '127.0.0.1:8888'].includes(req.headers.host)) {
    res.writeHead(404).end();
    return true;
  }
  try {
    const data = await readFile('E:/code/1/' + source[0]);
    res.writeHead(200, {
      'Content-Type': source[1],
      'Content-Length': data.length,
      'Cache-Control': 'no-store',
      'Cross-Origin-Resource-Policy': 'same-origin',
    }).end(data);
  } catch {
    res.writeHead(404).end();
  }
  return true;
}
