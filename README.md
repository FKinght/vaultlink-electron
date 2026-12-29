# VaultLink

**离线双向链接笔记与全文检索 · Electron 桌面端跨层缺陷修复题**

在一个带真实文件系统和两个原生窗口的本地笔记应用中，修复五个可复现的数据一致性问题。初始工程可安装、构建和运行。请用合成数据作答，避免把需要保留的笔记交给有缺陷的初始版本。

[任务题面](task/TASK_SPEC.md) · [环境与离线复现](ENV.md) · [原始复验记录](verifier/VERIFICATION_REPORT.md) · [来源与授权](RIGHTS_AND_PROVENANCE.md)

![真实 Electron 窗口中的目录、阅读区、关系图与反链](verifier/reports/screenshots/reference_pass-TC-01-notebook.png)

## 从哪里开始

| 目录 | 内容 |
|---|---|
| [task](task/TASK_SPEC.md) | 给答题者的外部行为、数据边界、界面契约和性能预算 |
| [workspace](workspace/) | 含五处缺陷的初始应用、10 篇合成示例和千篇数据生成器 |
| [reference](reference/) | 完整修复工程与[标准补丁](reference/solution.patch) |
| [verifier](verifier/) | Playwright 黑盒用例、审计、[另一套正确实现](verifier/alt_reference/)与[实测证据](verifier/reports/) |

给答题者分发 `task/`、`workspace/` 和环境说明即可。评测者保留其他目录。应用依赖全部按版本锁定，安装后离线运行。原始笔记为 UTF-8 Markdown，目录、标签、查询和关系均来自当前库。

## 快速复现

在带图形桌面的 Node.js 24 环境，从仓库根目录分步执行。首次安装需有 npm 包和 Electron 二进制的来源。完整版本与缓存准备见 [ENV.md](ENV.md)。

```sh
cd workspace
npm ci && npm run typecheck && npm run build

cd ../reference
npm ci && npm run typecheck && npm run build

cd ../verifier
npm ci
node run_verifier.mjs --app ../workspace --out reports/runs/workspace_fail.json
node run_verifier.mjs --app ../reference --out reports/runs/reference_pass.json
node audit_suite.mjs --out reports/runs/audit_report.json
node check_patch.mjs --out reports/runs/patch_pass.json
node review_package.mjs
```

初始工程的黑盒命令应返回 **1**，其余命令均应返回 **0**。请分别执行，避免在预期失败处中断。`reports/runs/` 用于自测，保留随仓库提交的原始证据。`review_package.mjs` 检查随仓库提交的证据及隐私模式。手动体验时在任一构建好的应用目录执行 `npm start`。Ctrl+K 搜索，Ctrl+N 新建，Ctrl+E 切换阅读与编辑，Ctrl+S 保存。

## 实测矩阵

| 用例 | 黑盒核对内容 | 初始工程 | 标准解 | 替代解 |
|---|---|---|---|---|
| TC-01 | 新建与编辑、库隔离、目录联接保护、搜索和标签筛选的交集 | 通过 | 通过 | 通过 |
| TC-02 | 跨目录移动、占用与链接路径拒绝、入站引用字节、双向导航、重启 | 失败 | 通过 | 通过 |
| TC-03 | 中文、组合重音、复合表情和完整标签的冷启动检索 | 失败 | 通过 | 通过 |
| TC-04 | 连续切换、唯一标签栏和可操作正文、六个文件及重启核对 | 失败 | 通过 | 通过 |
| TC-05 | 双向标签、筛选、预览跟随和并发编辑，各次同步 < 500 ms | 失败 | 通过 | 通过 |
| TC-06 | 原生关窗、暂停写入、双草稿恢复、取消关窗、外部改写冲突、保存退出 | 失败 | 通过 | 通过 |
| TC-07 | 1,000 篇冷建索引、检索、滚动到末篇和运行时错误监测 | 通过 | 通过 | 通过 |

[初始工程 2/7](verifier/reports/workspace_fail.json) · [标准解 7/7](verifier/reports/reference_pass.json) · [补丁副本 7/7](verifier/reports/patch_pass.json) · [五样本审计 5/5](verifier/reports/audit_report.json)

## 验收方法

[黑盒入口](verifier/run_verifier.mjs) 使用 `_electron.launch` 启动各工程安装的真实 Electron。验收只操作可见 DOM、发起原生窗口关闭、观察双窗变化、检查运行时错误和隔离目录中的文件。一个用例对应一份独立数据，只有冷启动和恢复步骤会复用它。每轮都可用报告中的 `--seed` 重建输入。用例不导入应用模块、不读取私有状态，也不调用应用的内部通信接口。

[审计脚本](verifier/audit_suite.mjs) 对五个样本分别执行类型检查、构建和完整黑盒。初始工程命中五项指定缺陷。残缺修复保留重命名和冷索引问题，得到 5/7。规避样本禁用重命名，得到 6/7。只有两个正确工程得到 7/7。检测到未预期的失败、启动错误、运行时异常或退出码不符，整个审计均失败。样本构造和行为判定分离。

- 标准解使用路径映射、双向邻接表和已规范化的可检索文本。渲染窗口按笔记安排自动保存，主进程在同一个事件循环回调中完成文件更新并发布视图。移动前保留可重放的整组变更记录。
- 替代解使用数字文档编号、Unicode 双字倒排表和正向边，按需计算反链。它按路径在原文中的起止位置拼接新文本，保留链接周围的其他字节。自动保存计时位于主进程，文件异步写入由有序队列提交。
- [补丁检查](verifier/check_patch.mjs) 在独立副本执行 `git apply --check` 和实际应用，核对所有工程文件与标准解逐字节一致，再从 `npm ci` 开始执行完整验收。只检查当前仓库补丁时，可在根目录运行 `git apply --check --directory=workspace reference/solution.patch`。

## 深入复核

在 `verifier/` 中可单独执行以下命令。变异审计会构建 15 个隔离样本，每个都运行七项黑盒用例，需预留数分钟。每个样本必须命中相应规则并正常清理，构建错误、超时或运行异常均不能计作成功拦截。

```sh
node audit_suite.mjs --seed 5d922633 --out reports/runs/audit_replay.json
node audit_suite.mjs --mutations --seed a1b2c3d4 --out reports/runs/mutation_report.json
node snapshot_stress.mjs
```

[固定种子审计](verifier/reports/audit_replay.json) · [变异样本定义](verifier/fixtures/mutations.mjs) · [变异实测](verifier/reports/mutation_report.json) · [两套正确解各三轮复跑](verifier/reports/stability/)

[切换后的编辑区](verifier/reports/screenshots/reference_pass-TC-04-autosave.png) · [主窗与标签](verifier/reports/screenshots/reference_pass-TC-05-shared.png) · [浮动预览](verifier/reports/screenshots/reference_pass-TC-05-inspector.png) · [退出前确认](verifier/reports/screenshots/reference_pass-TC-06-keep.png) · [草稿恢复](verifier/reports/screenshots/reference_pass-TC-06-recovery.png) · [千篇库末尾](verifier/reports/screenshots/reference_pass-TC-07-thousand.png)

本项目原创材料按 [MIT](LICENSE) 提供，明确允许 AI 训练、评测和改写。[第三方许可清单](LICENSES.md)按四份锁文件生成。
