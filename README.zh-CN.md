[![EN](https://img.shields.io/badge/lang-EN-red.svg)](README.md)
[![简体中文](https://img.shields.io/badge/lang-简体中文-blue.svg)](README.zh-CN.md)
[![繁體中文](https://img.shields.io/badge/lang-繁體中文-green.svg)](README.zh-TW.md)

# SuperCharm Frontend（超市唱前端）

**SuperCharm-Frontend** 是 **SuperCharm（超市唱）** 的网页编辑器前端。超市唱是大市唱（AllSing / Dashichang）歌声合成引擎与本地后端的彻底重建和优化项目，“超市唱”是“超级大市唱”的简写。

编辑器表面上沿用原版大市唱的经典外观，底层使用 TypeScript + Vue 3 + Vite 的现代技术栈。

## 本地传统声库与 DiffSinger

传统 UTAU 和 DiffSinger 的实现已迁入独立的 [SuperCharm-Engines](https://github.com/dashcharm-dev/SuperCharm-Engines) 仓库。将两个仓库放在同一父目录下，使用 Python 3.11 安装依赖。只使用原生 SuperCharm 时可以跳过此节，无需 Python。

~~~powershell
python -m pip install -r ../SuperCharm-Engines/server/requirements.txt
if (!(Test-Path config.yaml)) { Copy-Item config.example.yaml config.yaml }
~~~

在前端根目录编辑 config.yaml。Windows 路径请用单引号，列表可填写多个目录。示例如下。

~~~yaml
singers:
  - 'D:\Banks\Singers'
vocoder_root: 'D:\Banks\Dependencies'
~~~

运行 `npm run dev`，或构建后运行 `npm run serve`。可用环境变量 SINGER_PYTHON 指定 Python 可执行文件。使用本机回环地址打开编辑器，在工具栏的「人声引擎 / 声库」选择歌手，再执行转换、播放或导出。当前选择对全部人声行生效，刷新后重置，不写入工程。音色设置里的大市唱音色试听仍使用原引擎。

- 启动时递归识别 character.txt 或 character.yaml。修改配置或声库后重启前端服务。只使用可信来源的模型和声音素材，声库放在项目目录以外。配置文件不提交，非回环监听不启用本地引擎。
- 传统声库读取 oto.ini、prefix.map、prefix/*.map 和常用 subbanks 音域，使用 WORLD 处理音高、辅音和时长。优先匹配歌词别名，其次尝试普通话拼音。⚠ 表示有条目无法使用，悬停可看数量。缺失别名会终止该次转换。
- DiffSinger 使用 dsconfig.yaml 指定的声学模型、音素表及 ONNX 声码器。优先使用库内 dsvocoder，否则在 vocoder_root 下按名称查找，默认使用 Singers 的同级 Dependencies。支持本机测试的中文音素表、speedup 和 steps 输入。空闲 60 秒后释放模型。
- 当前为独立实现，使用谱面时长和音高，支持连音。自动识别配套的 linguistic 和 dur 模型进行音素时长预测，缺失时使用规则分配。识别配套的 pitch 和 variance 模型，按谱面校正音高，并在声学模型支持时预测能量和气声。暂未实现多说话人嵌入、完整多语种音素器、VCV/跨音符拼接规则和全部技巧。单行最长 900 秒，单音节最长 60 秒。传统声库及模型覆盖范围取决于具体素材。
- 运行 `npm --prefix ../SuperCharm-Engines test` 测试协议、解析和合成。两类声库均已配置且首个声库支持 a 时，可在前端运行 `node server/check_engines.mjs`，通过临时端口验证两类引擎的合成。

### 引擎位置与启动

`npm run dev` 和 `npm run serve` 自动查找同级引擎仓库，复用已有服务，退出时只停止自己创建的进程。也可分别执行 `npm run engine:classic` 和 `npm run engine:diffsinger`。默认端口为 8691 和 8692。

- `SUPERCHARM_ENGINES_DIR` 可指定引擎仓库根目录。
- `CLASSIC_URL`、`DIFFSINGER_URL` 可分别指向已运行的服务。设置后跳过对应引擎的自动启动。
- 前端启动引擎时，优先使用 `SINGER_CONFIG`、`SINGER_RUNTIME` 指定的路径，其次使用前端已有的 `config.yaml`、`.runtime.local`，最后回退到引擎仓库。单独从引擎仓库启动时默认读取引擎仓库的文件。已有用户无需移动声库或复制配置。
- 通过 `/api/engines/classic/health` 或 `/api/engines/diffsinger/capabilities` 检查版本和能力。协议说明见引擎仓库的 `README.md`。

### 本地 GPU 推理

Windows 可在项目根目录运行以下命令，单独安装 DirectML，保留原来的 CPU 环境。

~~~powershell
python -m pip install --target .runtime.local --no-deps onnxruntime-directml==1.21.0
~~~

按 config.example.yaml 添加 onnx 段，provider 可选 auto、directml、cuda、cpu。device_id 是当前机器的适配器编号，双显卡机器可分别试 0、1。CUDA 需要另行准备兼容的 onnxruntime-gpu 和 CUDA 运行库，建议通过 SINGER_PYTHON 指定专用环境并避免同时加载 DirectML。声学模型和声码器优先使用所选设备，实际执行提供程序会打印在启动终端中。时长、音高、方差辅助模型和传统声库使用 CPU。use_duration、use_pitch 和 use_variance 默认开启。pitch_strength 可设为 0 到 1，默认 0.65，设为 0 时严格按谱面音高合成。缺少配套模型时使用原有规则和固定参数。修改后重启本地服务。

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

- M0 编辑器界面壳：用原版静态资产重建经典大市唱主界面、欢迎页、音符预览、背景切换与工具栏，并加入语言切换；界面文案按语言拆成独立配置文件，放在 `src/i18n/locales/`（`zh-CN`、`zh-TW`、`en-US`、`ja-JP`、`ko-KR`），切换语言无需刷新页面。
- M1/M2 首段链路：`.dsc` 导入、G2P（`src/core/phonemizer.ts`）、标准请求组装（`src/core/dsc.ts`，已与后端测试侧解释器对拍）、经 `SuperCharm.exe --client` 合成、多轨混音、播放与 WAV 导出。
- 后续：`.dsc` 保存/导出、时间轴与编辑交互、音节与发音段编辑、音色曲线，以及 SF2/MIDI 乐器渲染。

## 文档

- [`docs/architecture.md`](docs/architecture.md)：前端架构、模块边界与里程碑计划。
- [SuperCharm 标准请求格式](https://github.com/dashcharm-dev/SuperCharm/blob/main/docs/standard-request.md)。
