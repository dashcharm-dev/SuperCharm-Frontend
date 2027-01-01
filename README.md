[![EN](https://img.shields.io/badge/lang-EN-red.svg)](README.md)
[![简体中文](https://img.shields.io/badge/lang-简体中文-blue.svg)](README.zh-CN.md)
[![繁體中文](https://img.shields.io/badge/lang-繁體中文-green.svg)](README.zh-TW.md)

# SuperCharm Frontend

**SuperCharm-Frontend** is the web editor frontend for **SuperCharm** (Chinese: 超市唱), a clean-room reconstruction and optimization project for the AllSing / Dashichang singing synthesis engine and local backend. 超市唱 is shortened from 超级大市唱.

The editor keeps the classic Dashichang look on the surface while using a modern TypeScript + Vue 3 + Vite stack underneath.

## Relationship to the backend

Optional UTAU and DiffSinger services live in the separate [SuperCharm-Engines](https://github.com/dashcharm-dev/SuperCharm-Engines) repository. Place it next to this checkout or set `SUPERCHARM_ENGINES_DIR`. Install its Python 3.11 dependencies with `python -m pip install -r ../SuperCharm-Engines/server/requirements.txt` and configure `config.yaml` from the example here. Dev and production servers start the engines automatically. Set `CLASSIC_URL` or `DIFFSINGER_URL` to use an existing service instead.

- Backend repository: [SuperCharm](https://github.com/dashcharm-dev/SuperCharm)
- Backend daemon listens on `127.0.0.1:8693` by default and accepts `supercharm-synthesis-request-v1` requests, returning human vocal WAV audio.
- This frontend serves the local editor page on `http://127.0.0.1:8694` by default.
- The browser page does not post directly to the backend daemon. The local frontend server forwards synthesis requests through `SuperCharm.exe --client`.
- The frontend owns `.dsc` project parsing/saving, lyric-to-phoneme conversion (G2P), syllable stage template expansion (`phoneme_specs` and `baked_stages`), standard request assembly, editing/playback/WAV export, and instrumental/backing rendering. The backend never reads `.dsc`, G2P, dictionary, or stage template files.

## Development

Requirements: Node.js 20 or newer, npm, and a built `SuperCharm` backend executable for synthesis.

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:8694` (the Vite dev server and the synthesis bridge share the same port).

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run serve
```

Environment variables:

- `SUPERCHARM_EXE`: path to `SuperCharm.exe` / `SuperCharm` (defaults to searching `../SuperCharm/build-release/bin` and similar build directories)
- `SUPERCHARM_HOST`: backend daemon host (default `127.0.0.1`)
- `SUPERCHARM_PORT`: backend daemon port (default `8693`)
- `FRONTEND_PORT`: local page/bridge port (default `8694`)
- `FRONTEND_HOST`: bind address for `npm run serve` (default `127.0.0.1`)

## Status

- M0 editor shell: classic Dashichang main layout rebuilt with the original static assets, welcome overlay, note preview, background switcher, and toolbar with a language selector. Interface strings live in one catalog per language under `src/i18n/locales/` (`zh-CN`, `zh-TW`, `en-US`, `ja-JP`, `ko-KR`); switching languages updates the UI without a reload.
- M1/M2 first slice: `.dsc` import, G2P (`src/core/phonemizer.ts`), standard request assembly (`src/core/dsc.ts`, verified against the backend test-side interpreter), synthesis through `SuperCharm.exe --client`, multi-lane mixing, playback, and WAV export.
- Next: `.dsc` saving/export, timeline/editing interactions, syllable and stage editing, timbre curves, and SF2/MIDI instrumental rendering.

## Documentation

- [`docs/architecture.md`](docs/architecture.md) — frontend architecture, module boundaries, and milestone plan.
- [SuperCharm standard request](https://github.com/dashcharm-dev/SuperCharm/blob/main/docs/standard-request.md) — backend synthesis request format.
