[![EN](https://img.shields.io/badge/lang-EN-red.svg)](README.md)
[![简体中文](https://img.shields.io/badge/lang-简体中文-blue.svg)](README.zh-CN.md)
[![繁體中文](https://img.shields.io/badge/lang-繁體中文-green.svg)](README.zh-TW.md)

# SuperCharm Frontend（超市唱前端）

**SuperCharm-Frontend** 是 **SuperCharm（超市唱）** 的網頁編輯器前端。超市唱是大市唱（AllSing / Dashichang）歌聲合成引擎與本地後端的徹底重建和最佳化專案，「超市唱」是「超級大市唱」的簡寫。

編輯器表面上沿用原版大市唱的經典外觀，底層使用 TypeScript + Vue 3 + Vite 的現代技術棧。

## 與後端的關係

傳統 UTAU 和 DiffSinger 服務已移至獨立的 [SuperCharm-Engines](https://github.com/dashcharm-dev/SuperCharm-Engines) 儲存庫。將兩個儲存庫放在同一父目錄，或設定 `SUPERCHARM_ENGINES_DIR`。使用 Python 3.11 執行 `python -m pip install -r ../SuperCharm-Engines/server/requirements.txt`，再依前端的範例設定 `config.yaml`。開發與正式伺服器會自動啟動引擎，也可設定 `CLASSIC_URL` 或 `DIFFSINGER_URL` 連接現有服務。

- 後端倉庫：[SuperCharm](https://github.com/dashcharm-dev/SuperCharm)
- 後端 daemon 預設監聽 `127.0.0.1:8693`，接收 `supercharm-synthesis-request-v1` 標準請求並回傳人聲 WAV。
- 本前端預設在 `http://127.0.0.1:8694` 提供本地編輯器頁面。
- 頁面本身不直接向後端 daemon 發 POST 請求；本地前端服務透過 `SuperCharm.exe --client` 用戶端形態轉發合成請求。
- 前端負責 `.dsc` 工程解析/儲存、歌詞轉音素（G2P）、音節模板展開（`phoneme_specs` 與 `baked_stages`）、標準請求組裝、編輯/播放/WAV 匯出，以及樂器與伴奏渲染；後端不解析 `.dsc`，也不讀取 G2P、詞典或音節模板。

## 開發

需要 Node.js 20 或更高版本、npm，以及用於合成橋的已編譯 SuperCharm 後端可執行檔。

```bash
npm install
npm run dev
```

開啟 `http://127.0.0.1:8694`（Vite 開發伺服器與合成橋共用同一連接埠）。

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run serve
```

環境變數：

- `SUPERCHARM_EXE`：`SuperCharm.exe` / `SuperCharm` 路徑（預設在 `../SuperCharm/build-release/bin` 等建置目錄中尋找）
- `SUPERCHARM_HOST`：後端 daemon 主機（預設 `127.0.0.1`）
- `SUPERCHARM_PORT`：後端 daemon 連接埠（預設 `8693`）
- `FRONTEND_PORT`：本地頁面/橋連接埠（預設 `8694`）
- `FRONTEND_HOST`：`npm run serve` 的監聽位址（預設 `127.0.0.1`）

## 目前狀態

- M0 編輯器介面殼：用原版靜態資產重建經典大市唱主介面、歡迎頁、音符預覽、背景切換與工具列，並加入語言切換；介面文字依語言拆成獨立設定檔，放在 `src/i18n/locales/`（`zh-CN`、`zh-TW`、`en-US`、`ja-JP`、`ko-KR`），切換語言無需重新整理頁面。
- M1/M2 首段鏈路：`.dsc` 匯入、G2P（`src/core/phonemizer.ts`）、標準請求組裝（`src/core/dsc.ts`，已與後端測試側解譯器對拍）、經 `SuperCharm.exe --client` 合成、多軌混音、播放與 WAV 匯出。
- 後續：`.dsc` 儲存/匯出、時間軸與編輯互動、音節與發音段編輯、音色曲線，以及 SF2/MIDI 樂器渲染。

## 文件

- [`docs/architecture.md`](docs/architecture.md)：前端架構、模組邊界與里程碑計畫。
- [SuperCharm 標準請求格式](https://github.com/dashcharm-dev/SuperCharm/blob/main/docs/standard-request.md)。
