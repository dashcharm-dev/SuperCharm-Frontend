[![EN](https://img.shields.io/badge/lang-EN-red.svg)](README.md)
[![简体中文](https://img.shields.io/badge/lang-简体中文-blue.svg)](README.zh-CN.md)
[![繁體中文](https://img.shields.io/badge/lang-繁體中文-green.svg)](README.zh-TW.md)

# SuperCharm Frontend（超市唱前端）

**SuperCharm-Frontend** 是 **SuperCharm（超市唱）** 的网页编辑器前端。超市唱是大市唱（AllSing / Dashichang）歌声合成引擎与本地后端的彻底重建和优化项目，“超市唱”是“超级大市唱”的简写。

编辑器表面上沿用原版大市唱的经典外观，底层使用 TypeScript + Vue 3 + Vite 的现代技术栈。

## 与后端的关系

- 后端仓库：[SuperCharm](https://github.com/dashcharm-dev/SuperCharm)
- 后端 daemon 默认监听 `127.0.0.1:8693`，接收 `supercharm-synthesis-request-v1` 标准请求并返回人声 WAV。
- 本前端默认在 `http://127.0.0.1:8694` 提供本地编辑器页面。
- 页面本身不直接向后端 daemon 发 POST 请求；本地前端服务通过 `SuperCharm.exe --client` 客户端形态转发合成请求。
- 前端负责 `.dsc` 工程解析/保存、歌词转音素（G2P）、音节模板展开（`phoneme_specs` 与 `baked_stages`）、标准请求组装、编辑/播放/WAV 导出，以及乐器与伴奏渲染；后端不解析 `.dsc`，也不读取 G2P、词典或音节模板。

## 开发

需要 Node.js 20 或更高版本、npm，以及用于合成桥的已编译 SuperCharm 后端可执行文件。

```bash
npm install
npm run dev
```

打开 `http://127.0.0.1:8694`（Vite 开发服务器与合成桥共用同一端口）。

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run serve
```

环境变量：

- `SUPERCHARM_EXE`：`SuperCharm.exe` / `SuperCharm` 路径（默认在 `../SuperCharm/build-release/bin` 等构建目录中查找）
- `SUPERCHARM_HOST`：后端 daemon 主机（默认 `127.0.0.1`）
- `SUPERCHARM_PORT`：后端 daemon 端口（默认 `8693`）
- `FRONTEND_PORT`：本地页面/桥端口（默认 `8694`）
- `FRONTEND_HOST`：`npm run serve` 的监听地址（默认 `127.0.0.1`）

## 当前状态

- M0（编辑器界面壳）：用原版静态资产重建经典大市唱主界面、背景切换、工具栏，并搭好 8694 本地服务与 `/api/health`、`/api/synthesize` 合成桥。
- 后续：`.dsc` 解析/保存、G2P 与音节模板、标准请求组装、合成播放/导出、编辑器交互，以及 SF2/MIDI 乐器渲染。

## 文档

- [`docs/architecture.md`](docs/architecture.md)：前端架构、模块边界与里程碑计划。
- [SuperCharm 标准请求格式](https://github.com/dashcharm-dev/SuperCharm/blob/main/docs/standard-request.md)。
