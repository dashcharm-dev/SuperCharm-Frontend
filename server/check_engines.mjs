// Optional end-to-end test. Use a local config with both kinds of singer.
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ensureEngines } from './engines.mjs';
import { handleBridge, resolveBackendConfig } from './bridge.mjs';

const host = '127.0.0.1';
const listen = server => new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, host, () => resolve(server.address().port));
});
const engines = [];
for (const engine of ['classic', 'diffsinger']) {
  const probe = http.createServer();
  const port = await listen(probe);
  await new Promise(resolve => probe.close(resolve));
  engines.push({ engine, port });
  delete process.env[engine.toUpperCase() + '_URL'];
}
const cacheDir = await mkdtemp(path.join(tmpdir(), 'supercharm-test-'));
const config = resolveBackendConfig({ cacheDir, ...Object.fromEntries(
  engines.map(({ engine, port }) => [engine + 'Url', 'http://' + host + ':' + port])) });
const server = http.createServer((req, res) => handleBridge(req, res, config));
const services = await ensureEngines({ engines, timeout: 70000 });
try {
  const base = 'http://' + host + ':' + await listen(server) + '/api/';
  const singers = await (await fetch(base + 'singers')).json();
  for (const { engine } of engines) {
    const info = await (await fetch(base + 'engines/' + engine + '/capabilities')).json();
    assert.equal(info.engine, engine);
    assert.equal(info.protocolVersion, 1);
    const banks = singers.filter(s => s.kind === engine);
    console.log(engine, banks.length, 'singers');
    assert.ok(banks.length);
    const response = await fetch(base + 'backends/singer-' + banks[0].id + '/synthesize', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ total_seconds: 0.6, notes: [
        { lyric: 'a', start_seconds: 0.05, end_seconds: 0.54, midi: 60 },
      ] }),
    });
    if (!response.ok) throw new Error(await response.text());
    const wav = Buffer.from(await response.arrayBuffer());
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
    const rate = wav.readUInt32LE(24);
    assert.ok(rate > 0 && wav.length >= Math.floor(0.6 * rate) * 2 + 44);
    assert.ok(wav.subarray(44).some(byte => byte !== 0));
    console.log(engine, rate, 'Hz', wav.length, 'bytes');
  }
} finally {
  server.close();
  services.stop();
  await rm(cacheDir, { recursive: true, force: true });
}
