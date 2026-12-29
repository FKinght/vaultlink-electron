# 第三方依赖清单

下表从四个 npm v3 锁文件逐项读取，按包名与版本去重，共 65 项。包含直接、传递、开发以及其他操作系统的可选依赖。锁文件另含下载地址和完整性校验值。

A 表示三个桌面工程（`workspace`、`reference`、`verifier/alt_reference`），三份锁文件逐字节相同。V 表示独立验收器（`verifier`）。根包为本题原创内容，适用 [MIT](LICENSE)。

| npm 包 | 精确版本 | SPDX | 使用方 |
|---|---|---|---|
| `@electron-internal/extract-zip` | 1.0.11 | MIT | A |
| `@electron/get` | 5.1.1 | MIT | A |
| `@oxc-project/types` | 0.164.0 | MIT | A |
| `@rolldown/binding-android-arm-eabi` | 1.6.0 | MIT | A |
| `@rolldown/binding-android-arm64` | 1.6.0 | MIT | A |
| `@rolldown/binding-darwin-arm64` | 1.6.0 | MIT | A |
| `@rolldown/binding-darwin-x64` | 1.6.0 | MIT | A |
| `@rolldown/binding-freebsd-x64` | 1.6.0 | MIT | A |
| `@rolldown/binding-linux-arm-gnueabihf` | 1.6.0 | MIT | A |
| `@rolldown/binding-linux-arm64-gnu` | 1.6.0 | MIT | A |
| `@rolldown/binding-linux-arm64-musl` | 1.6.0 | MIT | A |
| `@rolldown/binding-linux-ppc64-gnu` | 1.6.0 | MIT | A |
| `@rolldown/binding-linux-s390x-gnu` | 1.6.0 | MIT | A |
| `@rolldown/binding-linux-x64-gnu` | 1.6.0 | MIT | A |
| `@rolldown/binding-linux-x64-musl` | 1.6.0 | MIT | A |
| `@rolldown/binding-openharmony-arm64` | 1.6.0 | MIT | A |
| `@rolldown/binding-wasm32-wasi` | 1.6.0 | MIT | A |
| `@rolldown/binding-win32-arm64-msvc` | 1.6.0 | MIT | A |
| `@rolldown/binding-win32-x64-msvc` | 1.6.0 | MIT | A |
| `@rolldown/pluginutils` | 1.1.2 | MIT | A |
| `@types/node` | 24.19.5 | MIT | A |
| `@types/react-dom` | 19.3.0 | MIT | A |
| `@types/react` | 19.3.4 | MIT | A |
| `csstype` | 3.2.4 | MIT | A |
| `debug` | 4.4.3 | MIT | A |
| `detect-libc` | 2.1.2 | Apache-2.0 | A |
| `electron` | 45.8.2 | MIT | A |
| `env-paths` | 3.0.0 | MIT | A |
| `fdir` | 6.5.0 | MIT | A |
| `fsevents` | 2.3.3 | MIT | A |
| `graceful-fs` | 4.2.12 | BlueOak-1.0.0 | A |
| `lightningcss-android-arm64` | 1.33.0 | MPL-2.0 | A |
| `lightningcss-darwin-arm64` | 1.33.0 | MPL-2.0 | A |
| `lightningcss-darwin-x64` | 1.33.0 | MPL-2.0 | A |
| `lightningcss-freebsd-x64` | 1.33.0 | MPL-2.0 | A |
| `lightningcss-linux-arm-gnueabihf` | 1.33.0 | MPL-2.0 | A |
| `lightningcss-linux-arm64-gnu` | 1.33.0 | MPL-2.0 | A |
| `lightningcss-linux-arm64-musl` | 1.33.0 | MPL-2.0 | A |
| `lightningcss-linux-x64-gnu` | 1.33.0 | MPL-2.0 | A |
| `lightningcss-linux-x64-musl` | 1.33.0 | MPL-2.0 | A |
| `lightningcss-win32-arm64-msvc` | 1.33.0 | MPL-2.0 | A |
| `lightningcss-win32-x64-msvc` | 1.33.0 | MPL-2.0 | A |
| `lightningcss` | 1.33.0 | MPL-2.0 | A |
| `lucide-react` | 1.96.0 | ISC | A |
| `ms` | 2.1.3 | MIT | A |
| `nanoid` | 3.3.20 | MIT | A |
| `napi-windows-process-start-time` | 0.1.0 | MIT | A |
| `picocolors` | 1.1.1 | ISC | A |
| `picomatch` | 4.0.7 | MIT | A |
| `playwright-core` | 1.66.1 | Apache-2.0 | V |
| `playwright` | 1.66.1 | Apache-2.0 | V |
| `postcss` | 8.5.35 | MIT | A |
| `progress` | 2.0.3 | MIT | A |
| `react-dom` | 19.3.1 | MIT | A |
| `react` | 19.3.1 | MIT | A |
| `rolldown` | 1.6.0 | MIT | A |
| `scheduler` | 0.28.0 | MIT | A |
| `semver` | 7.8.6 | ISC | A |
| `source-map-js` | 1.3.0 | BSD-3-Clause | A |
| `sumchecker` | 3.0.1 | Apache-2.0 | A |
| `tinyglobby` | 0.2.17 | MIT | A |
| `typescript` | 5.9.3 | Apache-2.0 | A |
| `undici-types` | 7.24.6 | MIT | A |
| `undici` | 7.30.5 | MIT | A |
| `vite` | 8.4.6 | MIT | A |

## 随包许可与再分发

- SPDX 列按锁文件的 license 字段记录。`lucide-react` 主许可为 ISC，其中源于 Feather 的部分图标另附 MIT 条款，详见安装包的 `LICENSE`。界面中的 V 形标记为本项目原创。
- Electron 运行时随附独立的组件声明。分发安装后的二进制或构建产物时，应一并保留上游版权、许可与第三方声明，包括 Electron 发行包里的 Chromium 许可清单。
- 本仓库不附 npm 包、Electron 二进制或构建产物。系统字体由本机提供。上游依赖保留各自许可，未被本项目重新授权。

在仓库根目录运行 `node verifier/license_inventory.mjs` 校验清单，更新依赖后加 `--write` 重新生成。
