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
├─ index.html                  # Vite entry; loads original languages.js for L()
├─ public/
│  ├─ _12/ ...                 # original backgrounds
│  ├─ _NNN.png / .gif / .ico   # original UI images copied from origin/www
│  ├─ languages.js             # original translation helper (L())
│  └─ data/                    # mandarin-g2p.json, mandarin-lexicon.json.gz, mandarin-stage-templates.json
├─ server/
│  ├─ bridge.mjs               # /api/health, /api/synthesize -> SuperCharm.exe --client
│  ├─ dev.mjs                  # Vite middleware + bridge on port 8694
│  └─ serve.mjs                # static dist + bridge on port 8694
├─ src/
│  ├─ App.vue                  # M0 classic-layout editor shell
│  ├─ bridge/api.ts            # browser-side /api client
│  ├─ i18n.ts                  # wrapper around original L()
│  └─ styles/legacy.css
├─ docs/architecture.md
└─ .github/workflows/ci.yml
```

Planned core modules (M1+):

- `src/core/dsc/`: `.dsc` project parse/serialize.
- `src/core/phonemizer/`: G2P, IPA splitting, syllable stage templates -> `phoneme_specs`, `baked_stages`.
- `src/core/request/`: project -> `supercharm-synthesis-request-v1` (timbre curves, voice params, techniques, transitions, lane splitting). Ported from the backend test-side interpreter `SuperCharm/tests/integration/dsc_interpreter.py` and cross-checked against it.
- `src/core/wav.ts`: PCM16 WAV decode/encode and multi-lane mixing.
- `src/audio/`: playback and SF2/MIDI instrumental rendering.

## Milestones

- **M0 (current)**: editor UI shell with original static assets; 8694 local server with bridge endpoints.
- **M1**: core algorithms — `.dsc` parsing/saving, G2P, `phoneme_specs`/`baked_stages`, standard request assembly; contract comparison with `dsc_interpreter.py`.
- **M2**: minimum audible path — import `.dsc` -> synthesize via `SuperCharm.exe --client` -> mix lanes -> play/export WAV.
- **M3**: editor interactions — note/lyric/pitch/duration editing, timeline canvas, `.dsc` save/export, undo/redo, voice selection.
- **M4**: advanced editing — syllable/pronunciation segment editing, techniques, timbre curves, pitch curve, template expansion for new notes.
- **M5**: instrumental/backing rendering with SF2/MIDI (hooks reserved from M0; asset `MidiTimber.sf2` stays a local configurable resource, not committed to Git).
- **M6**: polish, error messages, documentation, release packaging.

## Assets and provenance

- UI images, backgrounds, and `languages.js` are copied from `E:\code\AllSing-Local\origin\www` (original Dashichang frontend).
- Frontend G2P data (`mandarin-g2p.json`, `mandarin-lexicon.json.gz`, `mandarin-stage-templates.json`) comes from the AllSing runtime voicebank directory.
- Large audio assets such as `MidiTimber.sf2` (62 MB) are local configurable resources and are not stored in Git.

## Verification

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` in CI (CPU only, no GPU required).
- Later milestones add golden comparisons against the backend test-side interpreter and an end-to-end check of the 8694 page -> bridge -> daemon path.
