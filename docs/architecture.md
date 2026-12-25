# SuperCharm-Frontend Architecture

## Scope and boundaries

SuperCharm-Frontend is the web editor frontend for SuperCharm (超市唱). It is a separate repository from the backend. The surface look reuses the original Dashichang (`origin/www`) static assets so the editor stays close to the original UI ("修旧如旧"), while the implementation uses Vue 3 + TypeScript + Vite.

```text
browser page (http://127.0.0.1:8694)
        |
        |  /api/health, /api/synthesize, /api/midi-synthesize
        v
SuperCharm-Frontend local server (Node, port 8694)
        |
        |  spawn SuperCharm.exe --client --host 127.0.0.1 --port 8693 --output -
        |  spawn timidity.exe -c cfg --verbose=-10 -OrM1 -o raw -s 16000 mid
        v
SuperCharm.exe --backend-daemon (port 8693, human vocal synthesis)
TiMidity++ 2.15.0 + MidiTimber.sf2 (pure-music / MIDI instrument rows)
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
│  ├─ bridge.mjs               # /api/health, /api/synthesize, /api/midi-synthesize
│  ├─ midi.mjs                 # Dashichang-compatible MIDI builder + TiMidity++ runner
│  ├─ midi.d.mts               # type declarations for tests
│  ├─ dev.mjs                  # Vite middleware + bridge on port 8694
│  └─ serve.mjs                # static dist + bridge on port 8694
├─ src/
│  ├─ App.vue                  # classic-layout editor shell, import/synth/play/export
│  ├─ bridge/api.ts            # browser-side /api client
│  ├─ core/
│  │  ├─ types.ts              # standard request and plan types
│  │  ├─ phonemizer.ts         # G2P, IPA splitting, phoneme_specs
│  │  ├─ dsc.ts                # .dsc -> vocal lanes + pure-music instrument plans
│  │  ├─ midi.ts               # instrument slots, technique envelopes, slot mixing, early-end gate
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
- `src/core/midi.ts` + `server/midi.mjs`: pure-music rows rendered with the same **TiMidity++ 2.15.0 + `MidiTimber.sf2`** pipeline as original Dashichang (`--verbose=-10 -OrM1 -s 16000`, division 88, 10 tracks, drum channel 9 / fixed-pitch instrument slots), including multi-slot `timbre_switch_N`, amplitude/echo automation, early-end gate and row volume. Assets are resolved from `SUPERCHARM_TIMIDITY` / `SUPERCHARM_SF2` or local sibling `AllSing-Local/dist` defaults.
- `src/core/wav.ts`: PCM16 WAV decode/encode and multi-lane mixing.
- Planned: `.dsc` serialization/saving, syllable template expansion for newly created notes, editor interactions.

## Milestones

- **M0 (done)**: editor UI shell with original static assets, welcome overlay, note preview, language switching; 8694 local server with bridge endpoints.
- **M1 (first slice done)**: `.dsc` parse, G2P, `phoneme_specs`/`baked_stages`, standard request assembly verified against `dsc_interpreter.py`. Still to do: `.dsc` saving, template expansion for new notes.
- **M2 (first slice done)**: import `.dsc` -> synthesize via `SuperCharm.exe --client` -> mix lanes -> play/export WAV.
- **M3**: editor interactions — note/lyric/pitch/duration editing, timeline canvas, `.dsc` save/export, undo/redo, voice selection.
- **M4**: advanced editing — syllable/pronunciation segment editing, techniques, timbre curves, pitch curve, template expansion for new notes.
- **M5 (first slice done)**: pure-music MIDI rows play/export through local TiMidity++ 2.15.0 with `MidiTimber.sf2` (same synth as Dashichang), mixed with vocal lanes. `MidiTimber.sf2` / `timidity.exe` stay local configurable resources, not committed to Git.
- **M6**: polish, error messages, documentation, release packaging.

## Assets and provenance

- UI images, backgrounds, and `languages.js` are copied from `E:\code\AllSing-Local\origin\www` (original Dashichang frontend).
- Frontend G2P data (`mandarin-g2p.json`, `mandarin-lexicon.json.gz`, `mandarin-stage-templates.json`) comes from the AllSing runtime voicebank directory.
- Large audio assets such as `MidiTimber.sf2` (62 MB) are local configurable resources and are not stored in Git.

## Verification

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` in CI (CPU only, no GPU required).
- Later milestones add golden comparisons against the backend test-side interpreter and an end-to-end check of the 8694 page -> bridge -> daemon path.
