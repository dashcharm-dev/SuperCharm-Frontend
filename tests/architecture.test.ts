import { Readable } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import '../src/core/plugins';
import {
  getActiveG2PEngine,
  getActiveG2PEngineId,
  getG2PEngine,
  listG2PEngines,
  registerG2PEngine,
  setActiveG2PEngine,
} from '../src/core/g2p/registry';
import type { G2PEngine } from '../src/core/g2p/types';
import {
  getActiveSynthesisBackend,
  getActiveSynthesisBackendId,
  getSynthesisBackend,
  listSynthesisBackends,
  registerSynthesisBackend,
  setActiveSynthesisBackend,
} from '../src/core/backends/registry';
import type { BackendPlan, SynthesisBackend } from '../src/core/backends/types';
import { superCharmBackend } from '../src/core/backends/supercharm';
import { createBackendRegistry, handleBridge } from '../server/bridge.mjs';
import type { BridgeBackendAdapter, BridgeConfig } from '../server/bridge.mjs';

function createFakeG2P(id: string): G2PEngine {
  return {
    id,
    name: `Fake ${id}`,
    provider: 'test',
    capabilities: {
      languages: ['english'],
      supportsRowEditing: false,
      supportsLegacyPronunciation: false,
      supportsInlineTies: false,
    },
    init: async () => undefined,
    isReady: () => true,
    analyzeLyrics: () => [],
  };
}

function createFakeBackend(id: string, engineId: string): SynthesisBackend {
  return {
    id,
    name: `Fake ${id}`,
    kind: 'singing-synthesis',
    capabilities: {
      languages: ['english'],
      supportsSinging: true,
      supportsInstrumentRows: false,
      supportsPhonemeControl: true,
      supportsPitchCurve: true,
      supportsMultiSpeaker: false,
      voicebankFormats: ['fake'],
      requestFormat: 'fake-request-v1',
    },
    defaultG2PEngineId: engineId,
    prepare(project, context): BackendPlan {
      return {
        backendId: id,
        totalSamples: 0,
        totalSeconds: 0,
        requests: [{ project, g2pEngineId: context.g2pEngine.id }],
        rowLanes: [],
        instruments: [],
        warnings: [],
        stats: { lanes: 1, notes: 0 },
      };
    },
    synthesizeRequest: async () => new Blob(),
  };
}

function createFakeAdapter(id: string): BridgeBackendAdapter {
  return {
    descriptor: {
      id,
      name: `Bridge ${id}`,
      kind: 'singing-synthesis',
      capabilities: { requestFormat: `${id}-request-v1` },
    },
    health: async () => ({ statusCode: 200, body: JSON.stringify({ ok: true, id }) }),
    synthesize: async (request) => ({
      wav: Buffer.from(JSON.stringify({ id, request })),
    }),
  };
}

function createBridgeConfig(adapters: BridgeBackendAdapter[]): BridgeConfig {
  return {
    host: '127.0.0.1',
    port: 1,
    exe: 'missing-supercharm.exe',
    backends: new Map(adapters.map((adapter) => [adapter.descriptor.id, adapter])),
  };
}

interface CapturedResponse {
  statusCode: number;
  headers: Record<string, unknown>;
  body: string;
  writableEnded: boolean;
}

function createResponse(): {
  res: CapturedResponse & {
    writeHead(statusCode: number, headers?: Record<string, unknown>): void;
    end(chunk?: string | Buffer): void;
  };
  captured: CapturedResponse;
} {
  const captured: CapturedResponse = {
    statusCode: 0,
    headers: {},
    body: '',
    writableEnded: false,
  };
  const res = Object.assign(captured, {
    writeHead(statusCode: number, headers?: Record<string, unknown>) {
      captured.statusCode = statusCode;
      captured.headers = headers ?? {};
    },
    end(chunk?: string | Buffer) {
      if (chunk !== undefined) captured.body += Buffer.isBuffer(chunk) ? chunk.toString() : chunk;
      captured.writableEnded = true;
    },
  });
  return { res: res as unknown as CapturedResponse & {
    writeHead(statusCode: number, headers?: Record<string, unknown>): void;
    end(chunk?: string | Buffer): void;
  }, captured };
}

function createJsonRequest(method: string, url: string, payload: unknown) {
  const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
  return Object.assign(req, { method, url });
}

describe('pluggable G2P and synthesis backends', () => {
  it('registers built-in Dashichang G2P and SuperCharm backend', () => {
    expect(getActiveG2PEngineId()).toBe('dashichang');
    expect(getActiveG2PEngine().capabilities.languages).toContain('english');
    expect(listG2PEngines().some((engine) => engine.id === 'dashichang')).toBe(true);
    expect(getActiveSynthesisBackendId()).toBe('supercharm');
    expect(getSynthesisBackend('supercharm')).toBe(superCharmBackend);
    expect(listSynthesisBackends().map((backend) => backend.id)).toContain('supercharm');
  });

  it('allows selecting another G2P engine and backend through the registries', () => {
    const originalEngine = getActiveG2PEngineId() ?? 'dashichang';
    const originalBackend = getActiveSynthesisBackendId() ?? 'supercharm';
    const fakeEngine = createFakeG2P('fake-g2p');
    registerG2PEngine(fakeEngine);
    expect(getG2PEngine('fake-g2p')).toBe(fakeEngine);
    expect(setActiveG2PEngine('fake-g2p')).toBe(true);
    expect(getActiveG2PEngine().id).toBe('fake-g2p');
    const fakeBackend = createFakeBackend('fake-backend', 'fake-g2p');
    registerSynthesisBackend(fakeBackend, { activate: true });
    expect(getActiveSynthesisBackend().id).toBe('fake-backend');
    const plan = getActiveSynthesisBackend().prepare({ demo: true }, { g2pEngine: fakeEngine });
    expect(plan.backendId).toBe('fake-backend');
    expect(plan.requests).toEqual([{ project: { demo: true }, g2pEngineId: 'fake-g2p' }]);
    setActiveG2PEngine(originalEngine);
    setActiveSynthesisBackend(originalBackend);
  });

  it('adapts the SuperCharm plan envelope with shared stats', () => {
    const engine = getActiveG2PEngine();
    const plan = superCharmBackend.prepare(
      { 声乐曲: [] },
      { g2pEngine: engine, g2pData: {} },
    );
    expect(plan.backendId).toBe('supercharm');
    expect(plan.requests).toEqual([]);
    expect(plan.stats).toEqual({ lanes: 0, notes: 0 });
  });

  it('limits singer discovery and rendering to the local editor', async () => {
    const config = createBridgeConfig([]);
    const summary = { id: 0, name: 'Demo', kind: 'classic' as const };
    config.singers = [{ summary, synthesize: createFakeAdapter('demo').synthesize }];
    const host = '127.0.0.1:8694';
    for (const origin of ['http://' + host, 'https://other.test']) {
      const headers = { host, origin };
      const list = createResponse();
      await handleBridge({ method: 'GET', url: '/api/singers', headers }, list.res, config);
      const allowed = origin === 'http://' + host;
      expect(JSON.parse(list.captured.body)).toEqual(allowed ? [summary] : []);
      const req = createJsonRequest('POST', '/api/backends/singer-0/synthesize', { notes: [] });
      const audio = createResponse();
      await handleBridge(Object.assign(req, { headers }), audio.res, config);
      expect(audio.captured.statusCode).toBe(allowed ? 200 : 404);
    }
  });

  it('rejects incompatible engines and keeps headerless catalogs usable', async () => {
    const config = { ...createBridgeConfig([]), engines: { classic: 'http://localhost:8691' } };
    const get = async (url: string) => {
      const result = createResponse();
      await handleBridge({ method: 'GET', url, headers: { host: 'localhost' } }, result.res, config);
      return result.captured;
    };
    try {
      for (const [protocol, engine, accepted] of [
        ['1', 'classic', true], ['2', 'classic', false], ['1', 'diffsinger', false], ['', '', true],
      ] as const) {
        const headers = new Headers();
        if (protocol) headers.set('SuperCharm-Protocol', protocol);
        if (engine) headers.set('SuperCharm-Engine', engine);
        vi.stubGlobal('fetch', async () => new Response('[{"id":0,"kind":"classic"}]', { headers }));
        expect(JSON.parse((await get('/api/singers')).body)).toHaveLength(accepted ? 1 : 0);
        expect((await get('/api/engines/classic/capabilities')).statusCode).toBe(accepted ? 200 : 502);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('loads local catalogs only on demand and shares concurrent lookups', async () => {
    const config = { ...createBridgeConfig([createFakeAdapter('native')]),
      engines: { classic: 'http://localhost:8691', diffsinger: 'http://localhost:8692' } };
    const fetchCatalog = vi.fn(async () => new Response('[]'));
    vi.stubGlobal('fetch', fetchCatalog);
    const run = (url: string, method = 'GET', host = 'localhost') => handleBridge(
      Object.assign(createJsonRequest(method, url, {}), { headers: { host } }), createResponse().res, config);
    try {
      expect(await run('/assets/app.js')).toBe(false);
      await run('/api/backends/native/synthesize', 'POST');
      await run('/api/singers', 'GET', 'other.invalid');
      expect(fetchCatalog).not.toHaveBeenCalled();
      await Promise.all([run('/api/singers'), run('/api/singers/0/portrait')]);
      expect(fetchCatalog).toHaveBeenCalledTimes(2);
      await run('/api/singers');
      expect(fetchCatalog).toHaveBeenCalledTimes(4);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('bounds native workers across both routes, shares queued jobs and releases failed slots', async () => {
    const fake = createFakeAdapter('supercharm');
    const starts: number[] = [];
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    fake.synthesize = async request => {
      const id = (request as { id: number }).id;
      starts.push(id);
      await gate;
      if (id === 0) throw new Error('failed');
      return { wav: Buffer.from('ok') };
    };
    const config = createBridgeConfig([fake]);
    const post = async (id: number) => {
      const response = createResponse();
      const route = id % 2 ? '/api/synthesize' : '/api/backends/supercharm/synthesize';
      await handleBridge(createJsonRequest('POST', route, { id }), response.res, config);
      return response.captured.statusCode;
    };
    const jobs = Array.from({ length: 41 }, (_, id) => post(id));
    const duplicate = post(12);
    await new Promise(resolve => setImmediate(resolve));
    expect(starts).toHaveLength(8);
    release();
    const statuses = await Promise.all(jobs);
    expect(statuses[0]).toBe(502);
    expect(statuses[40]).toBe(503);
    expect(await duplicate).toBe(200);
    expect(starts).toEqual(Array.from({ length: 40 }, (_, i) => i));
    expect(await post(40)).toBe(200);
  });

  it('coalesces simultaneous bridge requests and retries after a shared failure', async () => {
    const fake = createFakeAdapter('parallel');
    let calls = 0;
    fake.synthesize = async () => {
      calls++;
      await new Promise(resolve => setImmediate(resolve));
      if (calls === 1) throw new Error('temporary failure');
      return { wav: Buffer.from('ok') };
    };
    const config = createBridgeConfig([fake]);
    const post = async () => {
      const response = createResponse();
      await handleBridge(createJsonRequest('POST', '/api/backends/parallel/synthesize', { notes: [60] }),
        response.res, config);
      return response.captured.statusCode;
    };
    expect(await Promise.all([post(), post()])).toEqual([502, 502]);
    expect(await Promise.all([post(), post()])).toEqual([200, 200]);
    expect(await post()).toBe(200);
    expect(calls).toBe(2);
  });

  it('caches unchanged synthesis requests for every bridge engine', async () => {
    const fake = createFakeAdapter('cached');
    let adapterCalls = 0;
    const synthesizeAdapter = fake.synthesize;
    fake.synthesize = async (request) => {
      adapterCalls += 1;
      return synthesizeAdapter(request);
    };
    const config = createBridgeConfig([fake]);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = createResponse();
      await handleBridge(
        createJsonRequest('POST', '/api/backends/cached/synthesize', { notes: [60] }),
        response.res,
        config,
      );
      expect(response.captured.statusCode).toBe(200);
    }
    expect(adapterCalls).toBe(1);

    let localCalls = 0;
    config.singers = [{
      summary: { id: 0, name: 'Local', kind: 'classic' },
      synthesize: async () => {
        localCalls += 1;
        return { wav: Buffer.from('local-wav') };
      },
    }];
    const headers = { host: '127.0.0.1:8694', origin: 'http://127.0.0.1:8694' };
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = createResponse();
      const request = createJsonRequest('POST', '/api/backends/singer-0/synthesize', { notes: [61] });
      await handleBridge(Object.assign(request, { headers }), response.res, config);
      expect(response.captured.statusCode).toBe(200);
    }
    expect(localCalls).toBe(1);
  });

  it('routes generic backend health and synthesis endpoints in the local bridge', async () => {
    const fake = createFakeAdapter('fake');
    const supercharm = createFakeAdapter('supercharm');
    const config = createBridgeConfig([fake, supercharm]);
    expect(Array.from(createBackendRegistry(config).keys())).toEqual(['fake', 'supercharm']);

    const list = createResponse();
    const handledList = await handleBridge(
      { method: 'GET', url: '/api/backends' },
      list.res,
      config,
    );
    expect(handledList).toBe(true);
    expect(list.captured.statusCode).toBe(200);
    expect(JSON.parse(list.captured.body)).toEqual([
      fake.descriptor,
      supercharm.descriptor,
    ]);

    const health = createResponse();
    await handleBridge(
      { method: 'GET', url: '/api/backends/fake/health' },
      health.res,
      config,
    );
    expect(health.captured.statusCode).toBe(200);
    expect(JSON.parse(health.captured.body)).toEqual({ ok: true, id: 'fake' });

    const synthesize = createResponse();
    await handleBridge(
      createJsonRequest('POST', '/api/backends/fake/synthesize', { notes: [] }),
      synthesize.res,
      config,
    );
    expect(synthesize.captured.statusCode).toBe(200);
    expect(JSON.parse(synthesize.captured.body)).toEqual({
      id: 'fake',
      request: { notes: [] },
    });

    const legacy = createResponse();
    await handleBridge(
      createJsonRequest('POST', '/api/synthesize', { legacy: true }),
      legacy.res,
      config,
    );
    expect(legacy.captured.statusCode).toBe(200);
    expect(JSON.parse(legacy.captured.body)).toEqual({
      id: 'supercharm',
      request: { legacy: true },
    });

    const missing = createResponse();
    await handleBridge(
      { method: 'GET', url: '/api/backends/unknown/health' },
      missing.res,
      config,
    );
    expect(missing.captured.statusCode).toBe(404);
  });
});
