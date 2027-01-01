# SuperCharm-Frontend Architecture

## Scope and boundaries

SuperCharm-Frontend is the web editor frontend for SuperCharm (超市唱). It is a separate repository from the backend. The surface look reuses the original Dashichang (`origin/www`) static assets so the editor stays close to the original UI ("修旧如旧"), while the implementation uses Vue 3 + TypeScript + Vite.

The editor is deliberately split into three independent extension points:

1. **Project layer** — `.dsc` parsing/saving and editor state (`src/core/dsc.ts`, `src/core/rows.ts`, `App.vue`). The project document stays backend-neutral.
2. **G2P layer** — lyric text to pronunciation syllables (`src/core/g2p/`). Engines are registered by id and can be swapped independently of the synth backend.
3. **Synthesis backend layer** — project to backend requests to audio (`src/core/backends/` on the frontend, `server/bridge.mjs` on the local bridge). Backends are registered by id and own their own request schema, assets, and process/transport details.

```text
browser page (http://127.0.0.1:8694)
        |
        |  GET  /api/backends[/:id/health], POST /api/backends/:id/synthesize
        |  legacy aliases: /api/health, /api/synthesize, /api/midi-synthesize
        v
SuperCharm-Frontend local server (Node, port 8694)
        |  server/bridge.mjs backend registry
        |
        |-- supercharm adapter -> SuperCharm.exe --client --host 127.0.0.1 --port 8693 --output -
        |                         (standard request JSON on stdin, WAV on stdout)
        |-- timidity (instrument rows) -> timidity.exe -c cfg --verbose=-10 -OrM1 -o raw -s 16000 mid
        |-- future adapters (DiffSinger, UTAU/OpenUtau resampler, ...)
        v
SuperCharm.exe --backend-daemon (port 8693, human vocal synthesis)
TiMidity++ 2.15.0 + MidiTimber.sf2 (pure-music / MIDI instrument rows)
```

- The browser page never posts directly to a backend process. Synthesis is forwarded by the local server through an adapter.
- The built-in SuperCharm backend accepts only `supercharm-synthesis-request-v1` and generates human vocal audio. It does not read `.dsc` projects, G2P tables, dictionaries, or syllable stage templates.
- The frontend owns:
  - `.dsc` project parsing and saving;
  - lyric-to-phoneme conversion (G2P) through the active G2P engine and syllable stage expansion into `phoneme_specs` / `baked_stages` (currently implemented inside the Dashichang G2P engine + SuperCharm backend adapter);
  - voice/timbre curve conversion, techniques, transitions, and standard request assembly (SuperCharm backend adapter);
  - splitting dual-singing rows (`跟随上一行一起播放`) into lanes and mixing lanes after synthesis (backend-neutral `BackendPlan.rowLanes`);
  - editor UI, playback, and WAV export;
  - instrumental/backing rendering (SF2/MIDI) on the frontend side.

## Pluggable G2P and synthesis backends

### Frontend G2P engines (`src/core/g2p/`)

- `types.ts` defines `G2PEngine` and the neutral `G2PSyllable` output (`display`, `origin`, `native`, `onset`, `nucleus`, `coda`, `leftAux`, `rightAux`, `continuation`, `wordEnd`, ...).
- `registry.ts` stores engines by id, tracks the active engine, and offers change listeners.
- `dashichang.ts` is the built-in `dashichang` G2P engine. It wraps `core/assets.ts` and `core/lyrics.ts`, supports Chinese/English/Japanese/Cantonese, supplies English/Japanese/Cantonese dictionaries, and implements `applyToRow` for the `.dsc` editor.
- `src/core/plugins.ts` registers built-in engines and backends once when the app starts. `App.vue` only talks to the registry (`getActiveG2PEngine()`, `applyToRow`, `analyzeLyrics`), not to concrete tables.

A future G2P engine (for example a DiffSinger phonemizer with ARPAbet/pinyin, an OpenUtau-style dictionary, or a rule-based singer-specific engine) implements `G2PEngine` and registers itself in `src/core/plugins.ts` (or from a dynamic extension module):

```ts
registerG2PEngine(myEngine, { activate: false });
setActiveG2PEngine('my-engine');
```

Engines that only need to feed a backend can implement `analyzeLyrics` and omit `applyToRow`; the backend can then translate neutral syllables into its own phoneme inventory.

### Frontend synthesis backends (`src/core/backends/`)

- `types.ts` defines `SynthesisBackend`, `BackendCapabilities`, `BackendPlan`, and `BackendPrepareContext`.
- `BackendPlan` has backend-neutral timeline/mixing fields (`totalSamples`, `totalSeconds`, `rowLanes`, `instruments`, `warnings`, `stats`) plus opaque per-backend `requests`. The editor only needs `requests` to count lanes and pass each item to the owning adapter's `synthesizeRequest`.
- `registry.ts` stores adapters by id and tracks the active backend.
- `supercharm.ts` is the built-in `supercharm` backend adapter. It calls `core/dsc.ts`'s `interpretProject` using the G2P engine's runtime data, produces a `BackendPlan`, and forwards each request to `POST /api/backends/supercharm/synthesize`.
- `App.vue` obtains plans via the active backend (`refreshProjectPlan`) and calls `backend.synthesizeRequest(...)`; it no longer calls `/api/synthesize` or `interpretProject` directly.

A future backend (DiffSinger, UTAU/OpenUtau, etc.) implements `SynthesisBackend` and registers itself:

```ts
registerSynthesisBackend(myBackend, { activate: false });
setActiveSynthesisBackend('diffsinger');
```

Typical adapter responsibilities:

- **DiffSinger adapter**: choose/lookup a DiffSinger voicebank, use the paired G2P engine to produce its phoneme inventory, map `.dsc` notes/pitch/transitions/durations to the backend request JSON, and return one WAV per lane. The local bridge adapter spawns/forwards to the local DiffSinger inference process.
- **UTAU/OpenUtau adapter**: read the voicebank `oto.ini` and resampler configuration, map lyrics to phonemes, emit per-note resampler parameters (offset, consonant velocity, overlap, envelope, pitch/transition), concatenate/synthesize lanes, and return WAV audio. The local bridge adapter spawns the chosen resampler/worldline-style tool.
- **Capabilities** declare supported languages, whether instrument rows are handled by the backend, voicebank formats, and request format, so the UI can later filter/switch engines without hardcoding names.

### Local bridge backend registry (`server/bridge.mjs`)

Classic and DiffSinger run as independent HTTP services supplied by the optional
`SuperCharm-Engines` repository. The editor owns process startup, URL overrides,
catalog aggregation and its WAV cache. The engine repository owns the Python
workers, device settings, voicebank discovery and the v1 protocol specification.
The native SuperCharm client keeps its own request format.

The local bridge exposes `GET /api/engines/{classic|diffsinger}/{health|capabilities}`
even when the catalog is empty. It checks the engine identity and protocol major
version on catalog responses, accepts legacy services without headers and excludes
incompatible catalogs. Each engine release version participates in the WAV cache key.
Run `node server/check_engines.mjs` with both kinds of singers installed to exercise
automatic startup and the bridge on temporary loopback ports.

`createBackendRegistry(config)` returns a map of adapters. Each adapter provides:

```js
{
  descriptor: { id, name, kind, capabilities },
  health: () => Promise<{ statusCode, body }>,
  synthesize: (requestJson) => Promise<{ wav: Buffer }>,
}
```

The built-in `supercharm` adapter wraps `SuperCharm.exe --client`. Additional adapters can be supplied through `config.backends` (a `Map` or object keyed by id) or added to `createBackendRegistry` for future engines. Endpoints:

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/backends` | GET | List registered backend descriptors |
| `/api/backends/:id/health` | GET | Adapter health (raw status/body) |
| `/api/backends/:id/synthesize` | POST | JSON request → adapter WAV (`audio/wav`) |
| `/api/health` | GET | Legacy alias for the built-in SuperCharm health |
| `/api/synthesize` | POST | Legacy alias for the built-in SuperCharm synthesize |
| `/api/midi-synthesize` | POST | Instrument-row MIDI rendering through TiMidity++ |

Unknown backend IDs return `404`. Adapter process and transport failures return `502`.

The bridge shares identical in-flight renders across requests using the same configuration. Cache hits and duplicate requests consume no extra worker slots. Both SuperCharm routes share eight active slots. MIDI has two separate slots. Each queue admits up to 32 waiting jobs with a combined JSON body size of at most 64 MiB. Excess requests return `503` and can be retried later. Failed renders leave the cache immediately.

The browser caches decoded vocal, MIDI and imported audio separately. Estimated budgets for PCM and serialized keys are 96, 32 and 64 MiB respectively. These limits exclude active renders, mixing buffers and JavaScript object overhead.

## Repository layout

```text
SuperCharm-Frontend/
├─ index.html                  # Vite entry
├─ public/
│  ├─ _12/ ...                 # original backgrounds
│  ├─ _NNN.png / .gif / .ico   # original UI images copied from origin/www
│  └─ data/                    # G2P assets, voice/pronunciation tables, dictionaries
├─ server/
│  ├─ bridge.mjs               # backend registry + /api/backends, health, synthesize, midi
│  ├─ bridge.d.mts             # type declarations for tests
│  ├─ midi.mjs                 # Dashichang-compatible MIDI builder + TiMidity++ runner
│  ├─ midi.d.mts               # type declarations for tests
│  ├─ dev.mjs                  # Vite middleware + bridge on port 8694
│  └─ serve.mjs                # static dist + bridge on port 8694
├─ src/
│  ├─ App.vue                  # classic-layout editor shell, import/synth/play/export
│  ├─ bridge/api.ts            # browser-side /api client (generic backend endpoints)
│  ├─ core/
│  │  ├─ plugins.ts            # built-in G2P/backend registration
│  │  ├─ types.ts              # standard request and plan types
│  │  ├─ phonemizer.ts         # IPA splitting, phoneme_specs helpers
│  │  ├─ lyrics.ts             # multilingual tokenization/G2P implementation
│  │  ├─ g2p/                  # G2P engine interface, registry, Dashichang adapter
│  │  ├─ backends/             # synthesis backend interface, registry, SuperCharm adapter
│  │  ├─ dsc.ts                # .dsc -> SuperCharm request lanes + instrument plan
│  │  ├─ midiExport.ts         # MIDI file + MIDI string export
│  │  ├─ simpleExport.ts       # simplified .dsc export
│  │  ├─ ufdata.ts             # OpenUtau-like ufdata export
│  │  ├─ midi.ts               # instrument slots, technique envelopes, slot mixing
│  │  ├─ wav.ts                # PCM16 WAV encode/decode and lane mixing
│  │  ├─ assets.ts             # browser loader for public/data G2P assets
│  │  └─ japaneseTokenizer.ts  # kuromoji-based Japanese reader
│  ├─ i18n/
│  │  ├─ index.ts              # locale state, switching, lookup
│  │  └─ locales/              # one message catalog per language
│  └─ styles/legacy.css
├─ tests/                      # Vitest: core, multilingual G2P, exports, architecture
├─ docs/architecture.md
└─ .github/workflows/ci.yml
```

Interface strings are not hardcoded in components: each language has its own catalog file under `src/i18n/locales/`, keyed by message IDs. The toolbar language selector switches the active catalog at runtime and persists the choice in `localStorage`.

Core modules already in place:

- `src/core/g2p/` + `src/core/plugins.ts`: G2P engine boundary and built-in Dashichang provider.
- `src/core/backends/`: backend adapter boundary and built-in SuperCharm adapter.
- `src/core/phonemizer.ts`: IPA symbol splitting, `phoneme_specs` with fallback to per-note phoneme fields.
- `src/core/dsc.ts`: `.dsc` project parse and conversion to `supercharm-synthesis-request-v1` (timbre curves, voice params, filter, techniques, transitions, baked stages, lane splitting). Cross-checked against the backend test-side interpreter `SuperCharm/tests/integration/dsc_interpreter.py`.
- `src/core/midi.ts` + `server/midi.mjs`: pure-music rows rendered with the same **TiMidity++ 2.15.0 + `MidiTimber.sf2`** pipeline as original Dashichang (`--verbose=-10 -OrM1 -s 16000`, division 88, 10 tracks, drum channel 9 / fixed-pitch instrument slots), including multi-slot `timbre_switch_N`, amplitude/echo automation, early-end gate and row volume. Assets are resolved from `SUPERCHARM_TIMIDITY` / `SUPERCHARM_SF2` or local sibling `AllSing-Local/dist` defaults.
- `src/core/wav.ts`: PCM16 WAV decode/encode and multi-lane mixing.
- Editor features: notes/pitch/lyric editing, markers, techniques, eye curves, auto-compose, tool panels, project history, multilingual G2P (Chinese/English/Japanese/Cantonese).

## Milestones

- **M0 (done)**: editor UI shell with original static assets, welcome overlay, note preview, language switching; 8694 local server with bridge endpoints.
- **M1 (done)**: `.dsc` parse/save, G2P, `phoneme_specs`/`baked_stages`, standard request assembly verified against `dsc_interpreter.py`.
- **M2 (done)**: import `.dsc` -> synthesize via `SuperCharm.exe --client` -> mix lanes -> play/export WAV.
- **M3 (done)**: editor interactions — note/lyric/pitch/duration editing, timeline canvas, `.dsc` save/export, undo/redo, voice selection.
- **M4 (done)**: advanced editing — pronunciation segment editing, techniques, timbre curves, pitch curve, markers, auto-compose, eye curves.
- **M5 (done)**: pure-music MIDI rows play/export through local TiMidity++ 2.15.0 with `MidiTimber.sf2` (same synth as Dashichang), mixed with vocal lanes. `MidiTimber.sf2` / `timidity.exe` stay local configurable resources, not committed to Git.
- **M6 (done)**: polish, multilingual G2P, exports, error messages, documentation, release packaging.
- **M7 (foundation done)**: pluggable G2P engine registry and synthesis backend registry/adapter routes; built-ins are Dashichang G2P + SuperCharm backend. Next: concrete DiffSinger and UTAU/OpenUtau backend/G2P adapters plus a backend/voicebank selector in the UI.

## Assets and provenance

- UI images, backgrounds, and original lyric tables are copied from `E:\code\AllSing-Local\origin\www` (original Dashichang frontend).
- Frontend G2P data (`mandarin-g2p.json`, `mandarin-lexicon.json.gz`, `mandarin-stage-templates.json`) comes from the AllSing runtime voicebank directory.
- `english-word-map.json.gz` preserves the original Dashichang English pronunciation map (existing entries are never overwritten). `english-word-map-extra.json.gz` supplements missing English words from **CMUdict 0.07** (converted to the legacy syllable field format at build time); see `public/data/cmudict-NOTICE.txt` for its license notice. A small rule-based fallback handles words absent from both dictionaries and compound split handles joined words.
- Large audio assets such as `MidiTimber.sf2` (62 MB) are local configurable resources and are not stored in Git.

## Verification

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` in CI (CPU only, no GPU required).
- Tests cover core parsing/plans, multilingual G2P, exports, and the pluggable G2P/backend registries + bridge routing.
