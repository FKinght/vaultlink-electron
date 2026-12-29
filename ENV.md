# VaultLink 复现环境

## 已运行的版本

| 组件 | 精确版本 | 用途 |
|---|---|---|
| 操作系统 | Windows x64，带交互桌面 | 原生 Electron 窗口 |
| Node.js | 24.22.1 | 安装、构建、生成数据、执行验收 |
| npm | 11.19.1 | 按 v3 锁文件安装 |
| Git | 2.56.1.windows.1 | 克隆、补丁检查 |
| Electron | 45.8.2 | 桌面运行时 |
| TypeScript | 5.9.3 | 应用两端的类型检查 |
| Vite | 8.4.6 | 构建本地渲染页面 |
| React / React DOM | 19.3.1 | 桌面 UI |
| lucide-react | 1.96.0 | 界面图标 |
| Playwright / playwright-core | 1.66.1 | 直接启动 Electron |

`workspace`、`reference`、`verifier/alt_reference` 都是独立应用。三份 `package-lock.json` 内容一致，验收器另有自己的锁文件。无需全局 TypeScript、浏览器下载命令、开发服务器、数据库服务、签名证书或 API 凭证。需要允许 Electron 运行，图形会话保持解锁。其他桌面平台未经本次实测。

## 首次安装和启动

从仓库根目录执行。各命令独立列出，前一步成功再继续。

```sh
cd workspace
npm ci
npm run typecheck
npm run build
npm start
```

关闭窗口后可在 `reference` 和 `verifier/alt_reference` 重复以上步骤。请勿将初始工程用于真实笔记库。编译后，应用加载 `file:` 本地页面。预加载接口隔离页面与 Node 权限，禁止页面导航、外部窗口及网络访问。验收器由 Playwright 使用各工程安装的 Electron 可执行文件启动，两个进程间的本机调试连接不需要互联网。

### 数据目录

- `npm start` 默认把本工程的 `.vaultlink/` 作为独立数据目录传入。`npm start -- --vault-data=D:/scratch/vaultlink-demo` 指定另一个绝对路径。也可设置 `VAULTLINK_USER_DATA`。参数优先。直接运行 Electron 且没有指定路径时，本次启动使用新建的临时目录，重启复查请显式复用同一路径。
- 当前库默认为 `<data>/vault/`，不存在时从 `fixtures/sample_vault/` 初始化。备选库位于 `<data>/vaults/<库名>/`。把合成 Markdown 放入库内后，在左下角打开库即可重读。文件路径用 `/` 表示，支持嵌套目录。避免让多个应用进程同时打开同一数据目录。
- 主窗与浮动预览由同一个桌面进程管理。草稿、恢复记录、当前库选择和 Chromium 会话均置于所选数据目录，全文索引在内存中重建。不要用临时清理工具删除希望再次恢复的草稿目录。
- 在任一应用目录中运行 `npm run generate -- .vaultlink-bench/vault 1000`，然后以 `.vaultlink-bench` 的绝对路径作数据目录启动。生成器只接受空目录或不存在的目录，生成 20 组确定性笔记。验收器另有独立的 1,000 篇语料，不依赖应用生成器。

### 离线边界

全新机器首次 `npm ci` 需要取得锁定的 npm 包和对应操作系统及架构的 Electron 压缩包。桌面工程将 `install-electron` 放在安装阶段，运行应用时无需下载。不要跳过安装脚本。包缓存与 Electron 下载缓存相互独立，后者可由 `electron_config_cache` 指定。

要在断网环境重建，先在相同工具链和架构下完成三个应用和验收器的安装，保留 npm 和 Electron 的缓存。之后逐目录用 `npm ci --offline` 代替 `npm ci`，再执行相同的类型检查、构建和验收命令。未准备缓存的机器不能凭锁文件离线取得二进制。本仓库不分发缓存或安装产物。

## 独立验收

先在两个待测工程执行上面的安装、类型检查和构建。然后从仓库根目录进入验收器。初始工程的命令预期返回 **1**，不要将它和后两条命令用 `&&` 串联。

```sh
cd verifier
npm ci
node run_verifier.mjs --app ../workspace --out reports/workspace_fail.json
node run_verifier.mjs --app ../reference --out reports/reference_pass.json
node audit_suite.mjs --out reports/audit_report.json
node check_patch.mjs --out reports/patch_pass.json
```

- `run_verifier.mjs` 对一个已构建工程依次运行全部 7 例。退出码 0 表示全通过，1 表示行为拒绝，2 表示执行异常。测试输入用随机的 8 位小写十六进制种子派生。用 `--seed 1a2b3c4d` 固定输入。`--no-shots` 跳过截图文件输出。TC-07 始终等待首屏合成和空闲绘制，耗时计入 8 秒启动预算，随后保留全部 16 个滚动帧间隔。临时目录只在 `verifier/.local/` 下创建，重启用例复用同一数据目录，跨用例重新隔离。
- `audit_suite.mjs` 为五个样本使用相同的新种子，逐个类型检查、构建并启动独立黑盒进程。完整应用未安装时自动执行 `npm ci`。两个临时变体通过目录联接复用参考工程的同版安装依赖，源码和构建目录互相独立。审计结束后解除联接、清理临时内容。Windows 需在支持目录联接的本地文件系统上执行。
- `audit_suite.mjs --mutations` 单独运行 15 个负向变体。样本构造程序在临时副本上修改源码，每处替换都要求唯一匹配。行为验收使用与正式审计相同的黑盒脚本，不向被测程序传递题解或预期结果。
- `check_patch.mjs` 在独立的干净初始工程副本内检查并应用补丁，逐字节比对参考工程，执行 `npm ci`、类型检查、构建和 7 项黑盒。预热缓存后可加 `--offline`。两种辅助脚本都支持 `--seed`。
- `snapshot_stress.mjs` 使用独立写入线程做 2,000 次临时文件替换，同时检查目录快照、完整内容和最终状态。读取遇到短暂的文件消失或占用时最多重试五次，每次重新扫描整个目录。残留临时文件仍计入比对，持续的文件错误会报告失败。
- 失败用例保留首个错误。清理时只处理本次启动的原生窗口和进程。若窗口无法正常退出，Windows 下仅对该启动的进程树执行终止。清理错误写入 `cleanupErrors` 并令套件返回 2。成功用例和冷启动仍须正常关闭。
- 检查结果仅包含可移植的错误摘要。需要本机诊断时可暂设 `VAULTLINK_DEBUG=1`，正常复验请取消此变量，避免把本地诊断路径写入终端记录。

若需保留仓库内的实测报告，复跑时把 `--out` 指向自选的新文件夹。截图自动放在对应目录的 `screenshots/` 中。详情见[任务契约](task/TASK_SPEC.md)和[五步复验日志](verifier/VERIFICATION_REPORT.md)。
