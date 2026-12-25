# SuperCharm-Frontend Architecture

## Scope and boundaries

SuperCharm-Frontend is the web editor frontend for SuperCharm (超市唱). It is a separate repository from the backend. The surface look reuses the original Dashichang (`origin/www`) static assets so the editor stays close to the original UI ("修旧如旧"), while the implementation uses Vue 3 + TypeScript + Vite.

```text
browser page (http://127.0.0.1:8694)
        |
        |  /api/health, /api/synthesize
        v
SuperCharm-Frontend local server (Node, port 8694)
        |
        |  spawn SuperCharm.exe --client --host 127.0.0.1 --port 8693 --output -
        v
SuperCharm.exe --backend-daemon (port 8693, human vocal synthesis)
```

- The browser page never posts directly to the backend daemon. Synthesis is forwarded by the local server through `SuperCharm.exe --client` (`stdin` standard request JSON, `stdout` WAV).
- The backend accepts only `supercharm-synthesis-request-v1` and generates human vocal audio. It does not read `.dsc` projects, G2P tables, dictionaries, or syllable stage templates.
- The frontend owns:
  - `.dsc` project parsing and saving;
  - lyric-to-phoneme conversion (G2P) and syllable stage template expansion into `phoneme_specs` and `baked_stages`;
  - voice/timbre curve conversion, techniques, transitions, and standard request assembly;
  - splitting dual-singing rows (`跟随上一行一起播放`) into lanes and mixing lanes after synthesis;
  - editor UI, playback, and WAV export;
  - instrumental/backing rendering (SF2/MIDI) on the frontend side.

## Repository layout

```text
SuperCharm-Frontend/
├─ index.html                  # Vite entry
├─ public/
│  ├─ _12/ ...                 # original backgrounds
│  ├─ _NNN.png / .gif / .ico   # original UI images copied from origin/www
│  └─ data/                    # mandarin-g2p.json, mandarin-lexicon.json.gz, mandarin-stage-templates.json
├─ server/
│  ├─ bridge.mjs               # /api/health, /api/synthesize -> SuperCharm.exe --client
│  ├─ dev.mjs                  # Vite middleware + bridge on port 8694
│  └─ serve.mjs                # static dist + bridge on port 8694
├─ src/
│  ├─ App.vue                  # classic-layout editor shell, import/synth/play/export
│  ├─ bridge/api.ts            # browser-side /api client
│  ├─ core/
│  │  ├─ types.ts              # standard request and plan types
│  │  ├─ phonemizer.ts         # G2P, IPA splitting, phoneme_specs
│  │  ├─ dsc.ts                # .dsc -> supercharm-synthesis-request-v1 (lanes, timbre, voice, techniques)
│  │  ├─ wav.ts                # PCM16 WAV encode/decode and lane mixing
│  │  └─ assets.ts             # browser loader for public/data G2P assets
│  ├─ i18n/
│  │  ├─ index.ts              # locale state, switching, lookup
│  │  └─ locales/              # one message catalog per language: zh-CN.ts, zh-TW.ts, en-US.ts, ja-JP.ts, ko-KR.ts
│  └─ styles/legacy.css
├─ tests/                      # Vitest: phonemizer, dsc golden, wav
├─ docs/architecture.md
└─ .github/workflows/ci.yml
```

Interface strings are not hardcoded in components: each language has its own catalog file under `src/i18n/locales/`, keyed by message IDs. The toolbar language selector switches the active catalog at runtime and persists the choice in `localStorage`.

Core modules already in place:

- `src/core/phonemizer.ts`: G2P, IPA symbol splitting, phoneme specs with fallback to per-note phoneme fields.
- `src/core/dsc.ts`: `.dsc` project parse and conversion to `supercharm-synthesis-request-v1` (timbre curves, voice params, filter, techniques, transitions, baked stages, lane splitting). Cross-checked against the backend test-side interpreter `SuperCharm/tests/integration/dsc_interpreter.py`.
- `src/core/wav.ts`: PCM16 WAV decode/encode and multi-lane mixing.
- Planned: `.dsc` serialization/saving, syllable template expansion for newly created notes, playback UI, SF2/MIDI rendering.

## Milestones

- **M0 (done)**: editor UI shell with original static assets, welcome overlay, note preview, language switching; 8694 local server with bridge endpoints.
- **M1 (first slice done)**: `.dsc` parse, G2P, `phoneme_specs`/`baked_stages`, standard request assembly verified against `dsc_interpreter.py`. Still to do: `.dsc` saving, template expansion for new notes.
- **M2 (first slice done)**: import `.dsc` -> synthesize via `SuperCharm.exe --client` -> mix lanes -> play/export WAV.
- **M3**: editor interactions — note/lyric/pitch/duration editing, timeline canvas, `.dsc` save/export, undo/redo, voice selection.
- **M4**: advanced editing — syllable/pronunciation segment editing, techniques, timbre curves, pitch curve, template expansion for new notes.
- **M5**: instrumental/backing rendering with SF2/MIDI (asset `MidiTimber.sf2` stays a local configurable resource, not committed to Git).
- **M6**: polish, error messages, documentation, release packaging.

## Assets and provenance

- UI images, backgrounds, and `languages.js` are copied from `E:\code\AllSing-Local\origin\www` (original Dashichang frontend).
- Frontend G2P data (`mandarin-g2p.json`, `mandarin-lexicon.json.gz`, `mandarin-stage-templates.json`) comes from the AllSing runtime voicebank directory.
- Large audio assets such as `MidiTimber.sf2` (62 MB) are local configurable resources and are not stored in Git.

## Verification

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` in CI (CPU only, no GPU required).
- Later milestones add golden comparisons against the backend test-side interpreter and an end-to-end check of the 8694 page -> bridge -> daemon path.
