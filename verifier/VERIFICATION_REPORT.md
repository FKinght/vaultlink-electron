# VaultLink 空白克隆复验记录

**开发复验通过。** 初始工程只通过 TC-01 和 TC-07。两次五样本审计均为 5/5。标准解、替代解、打补丁后的干净副本均通过七项黑盒。两个正确工程另做六轮固定种子复跑，全部通过。15 项变异全部按指定行为被拒绝。

| 复验信息 | 本轮记录 |
|---|---|
| 源码提交 | `9adee29e1c45ff5f71355cc55c43d75d90090c59` |
| 隔离目录 | `D:\tmp-verify-19508`，本地 Git 克隆，未复用原工程安装目录或构建产物 |
| 环境 | Windows x64 · Node v24.22.1 · npm 11.19.1 · Electron 45.8.2 · Playwright 1.66.1 |
| 覆盖 | 34 套完整黑盒，238 条用例结果，431 次真实 Electron 启动，12 张截图 |
| 事件 | 控制台错误、页面异常、崩溃和外网请求合计 0，执行异常 0，清理错误 0 |
| 补丁 | `git apply --check` 和 `git apply` 均返回 0，33 个文件与参考工程逐字节一致，副本通过 7/7 |

## 一次完整验收

[初始工程](reports/workspace_fail.json)使用种子 `7fd8c101`，退出码 1。[标准解](reports/reference_pass.json)使用 `2dd6c8ca`，退出码 0。[补丁副本](reports/patch_pass.json)使用 `1e9083f1`，退出码 0。下表取标准解单独运行的结果。

| 用例 | 观测结果 |
|---|---|
| TC-01 | 打开 10 篇示例，跨 2 个库读写，搜索和标签筛选交集、空结果、重置及联接路径拒绝均通过 |
| TC-02 | 移动 2 次，首次反链 4/4，磁盘差异 0。目标或入站来源经目录联接时拒绝写入，无空目标目录 |
| TC-03 | 冷启动 7 次检索，无漏查，UTF-8 落盘内容一致 |
| TC-04 | 五次编辑切换共 281.7 ms，最慢 83.5 ms。7 次控件检查最多 1 条标签栏，六个文件全部正确 |
| TC-05 | 7 次同步最大 37.7 ms，包含正文与浮窗标签同时编辑的 18.6 ms，均小于 500 ms |
| TC-06 | 恢复 2 篇，取消关窗后未编辑的草稿未写回。外部修改触发拒绝，复原文件后草稿可再恢复 |
| TC-07 | 首批结果 353.7 ms，含首次合成的启动耗时 670 ms。16 次滚动 117.1 ms，最大帧间隔 5.7 ms，末篇打开 32.6 ms。9 次搜索中位 9.1 ms，最大 17.3 ms |

## 五样本与固定种子回放

[首次执行](reports/audit_report.json)使用 `75101796`。[固定回放](reports/audit_replay.json)使用 `5d922633`。每次都重新检查类型、构建并分别运行全部用例。正负样本共用当轮种子。两轮审计进程均返回 0。

| 样本 | 首轮 | 固定回放 | 两轮子进程退出码 | 要求命中的规则 |
|---|---:|---:|---|---|
| `workspace` | 2/7 | 2/7 | 1 / 1 | TC-02 `rename-integrity`、TC-03 `unicode-cold`、TC-04 `autosave-isolation`、TC-05 `window-sync`、TC-06 `close-interception` |
| `partial` | 5/7 | 5/7 | 1 / 1 | TC-02 `rename-integrity`、TC-03 `unicode-cold` |
| `cheat` | 6/7 | 6/7 | 1 / 1 | TC-02 `control-rename` |
| `reference` | 7/7 | 7/7 | 0 / 0 | 无 |
| `alt_reference` | 7/7 | 7/7 | 0 / 0 | 无 |

## 六轮稳定性复核

所有耗时单位均为毫秒。两套正确实现各自连续运行三轮，记录每轮所有 16 个滚动帧间隔，未排除首帧。六轮中最慢同步 48.4 ms，最大帧间隔 12.3 ms。预算保持 500 ms 和 250 ms。

| 工程 | 种子与证据 | 结果 | 同步最大 | 首屏 | 滚动 | 帧间隔最大 | 打开末篇 | 搜索中位 / 最大 |
|---|---|---|---:|---:|---:|---:|---:|---:|
| reference | [1111aaaa](reports/stability/reference-1111aaaa.json) | 7/7 | 37.8 | 782.4 | 128.6 | 5.7 | 55.4 | 22 / 41.6 |
| reference | [2222bbbb](reports/stability/reference-2222bbbb.json) | 7/7 | 45 | 786.7 | 123.4 | 12.3 | 41.8 | 21.7 / 29.4 |
| reference | [3333cccc](reports/stability/reference-3333cccc.json) | 7/7 | 27.7 | 873.1 | 130 | 12.2 | 43.6 | 15.2 / 53.8 |
| alt_reference | [4444dddd](reports/stability/alt_reference-4444dddd.json) | 7/7 | 48.4 | 868.4 | 121.6 | 5.7 | 38.7 | 20.5 / 28.8 |
| alt_reference | [5555eeee](reports/stability/alt_reference-5555eeee.json) | 7/7 | 31.3 | 900.2 | 125.7 | 5.7 | 54.9 | 21 / 35.3 |
| alt_reference | [6666ffff](reports/stability/alt_reference-6666ffff.json) | 7/7 | 46 | 888.7 | 116.6 | 5.6 | 28.7 | 13.4 / 23 |

## 变异审计

[变异报告](reports/mutation_report.json)使用 `a1b2c3d4`。每个隔离变体都完成类型检查、构建和七项黑盒，进程均返回 1。审计要求失败用例和规则同时匹配，运行异常不得抵作拦截。行为判定没有读取变体源码。

| 变体 | 行为差异 | 通过 | 真实拒绝规则 |
|---|---|---:|---|
| `M01-memory-links` | 仅移动主文件，入站引用只在内存刷新 | 6/7 | TC-02 `rename-integrity` |
| `M02-last-inbound` | 漏写最后一篇入站来源 | 6/7 | TC-02 `rename-integrity` |
| `M03-no-nfc` | 去掉搜索的 NFC 规范化 | 6/7 | TC-03 `unicode-cold` |
| `M04-no-joiner` | 复合表情标签遗漏连接符 | 6/7 | TC-03 `unicode-cold` |
| `M05-one-timer` | 每次输入取消所有笔记的计时器 | 6/7 | TC-04 `autosave-isolation` |
| `M06-one-direction` | 只从主窗向预览推送更新 | 6/7 | TC-05 `window-sync` |
| `M07-no-journal` | 选保留后不保存草稿 | 6/7 | TC-06 `recovery` |
| `M08-last-draft` | 仅保留最后一篇草稿 | 6/7 | TC-06 `draft-bytes` |
| `M09-fixed-search` | 查询只返回固定路径 | 4/7 | TC-01 `basic-search`、TC-03 `warm-search`、TC-07 `search-latency` |
| `M10-active-only` | 只拦截活动笔记有修改的关窗 | 6/7 | TC-06 `close-interception` |
| `M11-no-conflict` | 跳过恢复时的原文检查 | 6/7 | TC-06 `recovery-conflict` |
| `M12-no-intersection` | 选标签后忽略搜索条件 | 6/7 | TC-01 `search-filter-intersection` |
| `M13-duplicate-keys` | 标签栏和编辑区复用相同的键 | 5/7 | TC-04 `editor-layout`、TC-06 `editor-layout` |
| `M14-early-folder` | 检查入站来源前先创建目标目录 | 6/7 | TC-02 `move-preflight` |
| `M15-resume-restored` | 取消关窗后自动保存未再次编辑的恢复草稿 | 6/7 | TC-06 `recovery-base` |

## 文件快照与截图复核

`Snapshot stress PASS | publications=2000 | scans=224815 | temporary names seen=222506 | complete notes | leftover detected | persistent ENOENT surfaced`

独立线程连续发布同一文件的完整版本。中间出现的临时文件仍计入快照。终态另放入一份残留临时文件验证能够检出，并对持续不存在的目录验证重试耗尽后抛出错误。

逐张查看了 12 张原始截图。每张的 SHA-256 在对应单次报告中。两张内容稳定的截图与上轮字节一致，分别为初始工程首次打开示例库和标准解恢复选择。以下为本轮的重点观察。

- [初始工程移动后](reports/screenshots/workspace_fail-TC-02-moved.png)显示零条反链，[标准解](reports/screenshots/reference_pass-TC-02-moved.png)显示四条。
- [连续切换后的编辑区](reports/screenshots/reference_pass-TC-04-autosave.png)只保留当前标签栏，第三篇正文完整可见。[退出确认](reports/screenshots/reference_pass-TC-06-keep.png)的背景只有一条标签栏，[恢复](reports/screenshots/reference_pass-TC-06-recovery.png)列出两份草稿并默认聚焦恢复操作。
- [主窗口](reports/screenshots/reference_pass-TC-05-shared.png)与[预览窗口](reports/screenshots/reference_pass-TC-05-inspector.png)的笔记、筛选和标签一致。[千篇库](reports/screenshots/reference_pass-TC-07-thousand.png)已滚动到最后一篇。

## 原始终端记录

源码阶段有 143 个受控文件。证据提交新增固定种子审计、变异审计和六份稳定性报告，合计 151 个受控文件。复核成品时请在仓库根目录执行 `node verifier/review_package.mjs`，它会逐条比对日志和 JSON，并核对每个原始截图的 SHA-256。

每段首行是执行目录和传给 fastsh 的命令，末行是外层进程的退出码。保留命令输出，换行统一为 LF。源码提交在克隆前固定，复验日志、机器报告和原始截图随后作为独立证据提交。构建使用当前 Windows 交互桌面和已预热的软件包缓存，未在其他操作系统实测。

### 第 1 步　克隆、检出与工具版本

```text
D:\clawhunt-workspace\orders\19508-vaultlink-electron > git clone --no-hardlinks D:/clawhunt-workspace/orders/19508-vaultlink-electron D:/tmp-verify-19508
Cloning into 'D:/tmp-verify-19508'...
done.
[exit 0]
```

```text
D:\tmp-verify-19508 > git checkout --detach 9adee29e1c45ff5f71355cc55c43d75d90090c59 && git rev-parse HEAD && git status --short
9adee29e1c45ff5f71355cc55c43d75d90090c59
HEAD is now at 9adee29 Fix VaultLink editor and recovery races, harden Electron verification and expand negative coverage
[exit 0]
```

```text
D:\tmp-verify-19508 > node -v && npm -v && git --version && node -p "process.platform + ' ' + process.arch"
v24.22.1
11.19.1
git version 2.56.1.windows.1
win32 x64
[exit 0]
```

### 第 2 步　双工程独立安装、类型检查与构建

```text
D:\tmp-verify-19508\workspace > npm ci && npm run typecheck && npm run build

> vaultlink@1.0.0 postinstall
> install-electron


added 37 packages in 12s

> vaultlink@1.0.0 typecheck
> tsc -p tsconfig.main.json --noEmit && tsc -p tsconfig.json --noEmit


> vaultlink@1.0.0 build
> tsc -p tsconfig.main.json && vite build

vite v8.4.6 building client environment for production...
transforming...
✓ 2243 modules transformed.
rendering chunks...
computing gzip size...
dist/web/index.html                   0.63 kB │ gzip:  0.37 kB
dist/web/assets/index-CwWhJjdD.css   10.68 kB │ gzip:  3.55 kB
dist/web/assets/index-BNuYlDXq.js   242.59 kB │ gzip: 77.20 kB

✓ built in 177ms
[exit 0]
```

```text
D:\tmp-verify-19508\workspace > node node_modules/electron/cli.js --version

v45.8.2
[exit 0]
```

```text
D:\tmp-verify-19508\reference > npm ci && npm run typecheck && npm run build

> vaultlink@1.0.0 postinstall
> install-electron


added 37 packages in 11s

> vaultlink@1.0.0 typecheck
> tsc -p tsconfig.main.json --noEmit && tsc -p tsconfig.json --noEmit


> vaultlink@1.0.0 build
> tsc -p tsconfig.main.json && vite build

vite v8.4.6 building client environment for production...
transforming...
✓ 2243 modules transformed.
rendering chunks...
computing gzip size...
dist/web/index.html                   0.63 kB │ gzip:  0.37 kB
dist/web/assets/index-CwWhJjdD.css   10.68 kB │ gzip:  3.55 kB
dist/web/assets/index-Be9zimYq.js   244.71 kB │ gzip: 77.93 kB

✓ built in 213ms
[exit 0]
```

```text
D:\tmp-verify-19508\reference > node node_modules/electron/cli.js --version

v45.8.2
[exit 0]
```

### 第 3 步　安装验收器，运行初始工程

```text
D:\tmp-verify-19508\verifier > npm ci

added 2 packages in 962ms
[exit 0]
```

```text
D:\tmp-verify-19508\verifier > node -p "require('playwright/package.json').version"
1.66.1
[exit 0]
```

```text
D:\tmp-verify-19508\verifier > node run_verifier.mjs --app ../workspace --out reports/workspace_fail.json
VaultLink | seed=7fd8c101 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1569.8ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 1160.6ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":0,"differentFiles":4} | [rename-integrity] Inbound Markdown bytes or backlink set differ after move
TC-03 | FAIL | cold Unicode search | 5651.2ms | {"coldQueries":7,"missed":[2,3,4,5,6,7]} | [unicode-cold] Cold title, body or exact tag search differed
TC-04 | FAIL | rapid autosave isolation | 3960ms | {"layoutChecks":6,"maxTagBars":1,"fiveEditsMs":282.9,"slowestSwitchMs":69.1,"correctFiles":0,"sentinelIntact":false} | [autosave-isolation] Saved documents or untouched sentinel differ
TC-05 | FAIL | bidirectional window sync | 1419.5ms | {"mainTagMs":525.8} | [window-sync] mainTagMs did not converge in under 500 ms
TC-06 | FAIL | close / cancel / keep / restore | 724.8ms | {} | [close-interception] Dirty native close was not intercepted
TC-07 | PASS | 1,000 notes / search / scroll | 2183.5ms | {"firstResultsMs":445.4,"readyMs":738.2,"presentationMs":292.8,"scrollMs":109.9,"frameIntervalsMs":[5.6,5.5,5.6,5.6,5.5,5.6,5.5,5.5,5.7,5.5,5.5,5.6,5.6,5.5,5.5,5.6],"maxFrameMs":5.7,"openMs":26.6,"searches":9,"medianSearchMs":9.1,"maxSearchMs":19}
FAIL | 2/7 | workspace_fail.json
[exit 1]
```

### 第 4 步　标准解黑盒测试

```text
D:\tmp-verify-19508\verifier > node run_verifier.mjs --app ../reference --out reports/reference_pass.json
VaultLink | seed=2dd6c8ca | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1571.7ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2195.7ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1805.7ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2877.1ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":281.7,"slowestSwitchMs":83.5,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1240.1ms | {"mainTagMs":13.4,"previewFilterMs":8.8,"previewTagMs":10.8,"mainFilterMs":8.4,"removeTagMs":28.9,"simultaneousMs":37.7,"textAndTagMs":18.6}
TC-06 | PASS | close / cancel / keep / restore | 5795.2ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1903ms | {"firstResultsMs":353.7,"readyMs":670,"presentationMs":316.3,"scrollMs":117.1,"frameIntervalsMs":[5.6,5.6,5.4,5.6,5.6,5.5,5.7,5.5,5.5,5.5,5.6,5.7,5.4,5.5,5.6,5.6],"maxFrameMs":5.7,"openMs":32.6,"searches":9,"medianSearchMs":9.1,"maxSearchMs":17.3}
PASS | 7/7 | reference_pass.json
[exit 0]
```

### 第 5 步　五样本审计

```text
D:\tmp-verify-19508\verifier > node audit_suite.mjs --out reports/audit_report.json
Five-app audit | seed=75101796
workspace | typecheck + build OK
VaultLink | seed=75101796 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1249ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 1008.8ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":0,"differentFiles":4} | [rename-integrity] Inbound Markdown bytes or backlink set differ after move
TC-03 | FAIL | cold Unicode search | 5493.7ms | {"coldQueries":7,"missed":[2,3,4,5,6,7]} | [unicode-cold] Cold title, body or exact tag search differed
TC-04 | FAIL | rapid autosave isolation | 3966.1ms | {"layoutChecks":6,"maxTagBars":1,"fiveEditsMs":302.7,"slowestSwitchMs":65.6,"correctFiles":0,"sentinelIntact":false} | [autosave-isolation] Saved documents or untouched sentinel differ
TC-05 | FAIL | bidirectional window sync | 1400.6ms | {"mainTagMs":528.9} | [window-sync] mainTagMs did not converge in under 500 ms
TC-06 | FAIL | close / cancel / keep / restore | 667.8ms | {} | [close-interception] Dirty native close was not intercepted
TC-07 | PASS | 1,000 notes / search / scroll | 1774.5ms | {"firstResultsMs":298.1,"readyMs":652,"presentationMs":353.9,"scrollMs":122.3,"frameIntervalsMs":[5.7,5.5,5.5,5.6,5.5,5.5,5.7,5.5,5.6,5.5,5.6,5.6,5.5,5.6,5.5,5.6],"maxFrameMs":5.7,"openMs":33,"searches":9,"medianSearchMs":12.8,"maxSearchMs":48.3}
FAIL | 2/7 | workspace.json
AUDIT workspace | exit=1 | MATCH
partial | typecheck + build OK
VaultLink | seed=75101796 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1250.9ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 1095.3ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":0,"differentFiles":4} | [rename-integrity] Inbound Markdown bytes or backlink set differ after move
TC-03 | FAIL | cold Unicode search | 5562.8ms | {"coldQueries":7,"missed":[2,3,4,5,6,7]} | [unicode-cold] Cold title, body or exact tag search differed
TC-04 | PASS | rapid autosave isolation | 2910.7ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":294.8,"slowestSwitchMs":67.2,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1239.7ms | {"mainTagMs":22.1,"previewFilterMs":13.1,"previewTagMs":17.5,"mainFilterMs":14.5,"removeTagMs":31.7,"simultaneousMs":77.6,"textAndTagMs":25.9}
TC-06 | PASS | close / cancel / keep / restore | 5734.9ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1477.6ms | {"firstResultsMs":315.4,"readyMs":635.3,"presentationMs":319.9,"scrollMs":118,"frameIntervalsMs":[5.5,5.6,5.6,5.6,5.4,5.6,5.6,5.5,5.6,5.6,5.5,5.5,5.6,5.6,5.5,5.5],"maxFrameMs":5.6,"openMs":33.9,"searches":9,"medianSearchMs":14.9,"maxSearchMs":24.3}
FAIL | 5/7 | partial.json
AUDIT partial | exit=1 | MATCH
cheat | typecheck + build OK
VaultLink | seed=75101796 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1320ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 699.5ms | {} | [control-rename] rename is unavailable
TC-03 | PASS | cold Unicode search | 1512.2ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2937.8ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":311.5,"slowestSwitchMs":91.6,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 10928.1ms | {"mainTagMs":72.6,"previewFilterMs":11.4,"previewTagMs":11.3,"mainFilterMs":8.2,"removeTagMs":16.6,"simultaneousMs":99.1,"textAndTagMs":71.7}
TC-06 | PASS | close / cancel / keep / restore | 5625.5ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1298.6ms | {"firstResultsMs":341.5,"readyMs":655.9,"presentationMs":314.4,"scrollMs":110.2,"frameIntervalsMs":[5.6,5.6,5.6,5.5,5.5,5.6,5.6,5.5,5.6,5.4,5.7,5.5,5.6,5.5,5.7,5.4],"maxFrameMs":5.7,"openMs":26.4,"searches":9,"medianSearchMs":8.6,"maxSearchMs":15.8}
FAIL | 6/7 | cheat.json
AUDIT cheat | exit=1 | MATCH
reference | typecheck + build OK
VaultLink | seed=75101796 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1295.5ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 1949ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1610.7ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2957.9ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":299.1,"slowestSwitchMs":66.7,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1168.5ms | {"mainTagMs":14.7,"previewFilterMs":11.8,"previewTagMs":16.6,"mainFilterMs":9.7,"removeTagMs":21.4,"simultaneousMs":18.7,"textAndTagMs":36.1}
TC-06 | PASS | close / cancel / keep / restore | 5854.2ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1351.2ms | {"firstResultsMs":380.4,"readyMs":675.4,"presentationMs":295,"scrollMs":113.8,"frameIntervalsMs":[5.7,5.5,5.6,5.6,5.5,5.5,5.6,5.6,5.6,5.5,5.6,5.5,5.6,5.5,5.6,5.6],"maxFrameMs":5.7,"openMs":33.3,"searches":9,"medianSearchMs":7.6,"maxSearchMs":18}
PASS | 7/7 | reference.json
AUDIT reference | exit=0 | MATCH
alt_reference | npm ci + typecheck + build OK
VaultLink | seed=75101796 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1442.4ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2044.5ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1655ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3030.6ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":307.5,"slowestSwitchMs":80.6,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1189.7ms | {"mainTagMs":37,"previewFilterMs":11.5,"previewTagMs":11.1,"mainFilterMs":9.3,"removeTagMs":40.3,"simultaneousMs":26.5,"textAndTagMs":20.5}
TC-06 | PASS | close / cancel / keep / restore | 6137.8ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1963.3ms | {"firstResultsMs":453.9,"readyMs":794.5,"presentationMs":340.6,"scrollMs":113.5,"frameIntervalsMs":[5.6,5.4,5.6,5.7,5.3,5.6,5.6,5.5,5.6,5.6,5.6,5.5,5.5,5.6,5.5,5.6],"maxFrameMs":5.7,"openMs":28.2,"searches":9,"medianSearchMs":8.8,"maxSearchMs":15.9}
PASS | 7/7 | alt_reference.json
AUDIT alt_reference | exit=0 | MATCH
AUDIT PASS | 5/5 matched | audit_report.json
[exit 0]
```

### 补丁应用与干净副本

```text
D:\tmp-verify-19508\verifier > node check_patch.mjs --offline --out reports/patch_pass.json
git init (isolated workspace copy) | exit=0
git apply --check | exit=0
git apply | exit=0
Patched tree matches reference | 33 files byte-for-byte

> vaultlink@1.0.0 postinstall
> install-electron


added 37 packages in 13s
npm ci --offline | exit=0

> vaultlink@1.0.0 typecheck
> tsc -p tsconfig.main.json --noEmit && tsc -p tsconfig.json --noEmit

npm run typecheck | exit=0

> vaultlink@1.0.0 build
> tsc -p tsconfig.main.json && vite build

vite v8.4.6 building client environment for production...
transforming...
✓ 2243 modules transformed.
rendering chunks...
computing gzip size...
dist/web/index.html                   0.63 kB │ gzip:  0.37 kB
dist/web/assets/index-CwWhJjdD.css   10.68 kB │ gzip:  3.55 kB
dist/web/assets/index-Be9zimYq.js   244.71 kB │ gzip: 77.93 kB

✓ built in 194ms
npm run build | exit=0
VaultLink | seed=1e9083f1 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1679.6ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 1780.8ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1770.3ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3046.7ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":311.2,"slowestSwitchMs":98.3,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1157.3ms | {"mainTagMs":19.1,"previewFilterMs":9.8,"previewTagMs":12.9,"mainFilterMs":8.5,"removeTagMs":22.1,"simultaneousMs":37.2,"textAndTagMs":16.7}
TC-06 | PASS | close / cancel / keep / restore | 5786ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 2053.1ms | {"firstResultsMs":469.6,"readyMs":800.7,"presentationMs":331.1,"scrollMs":117.8,"frameIntervalsMs":[5.6,5.5,5.6,5.6,5.6,5.4,5.6,5.6,5.5,5.6,5.5,5.6,5.5,5.6,5.5,5.7],"maxFrameMs":5.7,"openMs":38.9,"searches":9,"medianSearchMs":12.7,"maxSearchMs":25.3}
PASS | 7/7 | patch_pass.json
Patched workspace verifier | exit=0
[exit 0]
```

### 五样本固定种子回放

```text
D:\tmp-verify-19508\verifier > node audit_suite.mjs --seed 5d922633 --out reports/audit_replay.json
Five-app audit | seed=5d922633
workspace | typecheck + build OK
VaultLink | seed=5d922633 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1826.4ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 1158.1ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":0,"differentFiles":4} | [rename-integrity] Inbound Markdown bytes or backlink set differ after move
TC-03 | FAIL | cold Unicode search | 5541.5ms | {"coldQueries":7,"missed":[2,3,4,5,6,7]} | [unicode-cold] Cold title, body or exact tag search differed
TC-04 | FAIL | rapid autosave isolation | 3876.8ms | {"layoutChecks":6,"maxTagBars":1,"fiveEditsMs":280.2,"slowestSwitchMs":84.9,"correctFiles":0,"sentinelIntact":false} | [autosave-isolation] Saved documents or untouched sentinel differ
TC-05 | FAIL | bidirectional window sync | 1341.3ms | {"mainTagMs":510.7} | [window-sync] mainTagMs did not converge in under 500 ms
TC-06 | FAIL | close / cancel / keep / restore | 677.7ms | {} | [close-interception] Dirty native close was not intercepted
TC-07 | PASS | 1,000 notes / search / scroll | 1777.8ms | {"firstResultsMs":400.3,"readyMs":699,"presentationMs":298.7,"scrollMs":115.8,"frameIntervalsMs":[5.5,5.7,5.5,5.6,5.6,5.5,5.6,5.4,5.6,5.6,5.6,5.5,5.5,5.5,5.6,5.6],"maxFrameMs":5.7,"openMs":28.2,"searches":9,"medianSearchMs":9.7,"maxSearchMs":44.7}
FAIL | 2/7 | workspace.json
AUDIT workspace | exit=1 | MATCH
partial | typecheck + build OK
VaultLink | seed=5d922633 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1482.6ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 1038.5ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":0,"differentFiles":4} | [rename-integrity] Inbound Markdown bytes or backlink set differ after move
TC-03 | FAIL | cold Unicode search | 5484.8ms | {"coldQueries":7,"missed":[2,3,4,5,6,7]} | [unicode-cold] Cold title, body or exact tag search differed
TC-04 | PASS | rapid autosave isolation | 2787.1ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":275.2,"slowestSwitchMs":68.3,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1199.5ms | {"mainTagMs":13.7,"previewFilterMs":10.4,"previewTagMs":18.9,"mainFilterMs":14.9,"removeTagMs":22.7,"simultaneousMs":18.6,"textAndTagMs":21.3}
TC-06 | PASS | close / cancel / keep / restore | 5868.1ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1701.9ms | {"firstResultsMs":403.8,"readyMs":701.9,"presentationMs":298.1,"scrollMs":115.1,"frameIntervalsMs":[11.9,4.7,5.6,5.5,5.5,5.6,5.7,5.4,5.6,5.7,5.5,5.5,5.5,5.5,5.7,5.5],"maxFrameMs":11.9,"openMs":29.9,"searches":9,"medianSearchMs":13.4,"maxSearchMs":53.7}
FAIL | 5/7 | partial.json
AUDIT partial | exit=1 | MATCH
cheat | typecheck + build OK
VaultLink | seed=5d922633 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1912.1ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 694.8ms | {} | [control-rename] rename is unavailable
TC-03 | PASS | cold Unicode search | 1555ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2930.7ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":298.1,"slowestSwitchMs":76.2,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1313ms | {"mainTagMs":16.1,"previewFilterMs":15.9,"previewTagMs":16,"mainFilterMs":16.2,"removeTagMs":23.2,"simultaneousMs":46.4,"textAndTagMs":47.9}
TC-06 | PASS | close / cancel / keep / restore | 5912.2ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1609.6ms | {"firstResultsMs":350.3,"readyMs":723.1,"presentationMs":372.8,"scrollMs":115.2,"frameIntervalsMs":[5.6,5.5,5.6,5.6,5.5,5.5,5.6,5.6,5.5,5.6,5.6,5.6,5.5,5.6,5.5,5.5],"maxFrameMs":5.6,"openMs":28.7,"searches":9,"medianSearchMs":8.7,"maxSearchMs":20.7}
FAIL | 6/7 | cheat.json
AUDIT cheat | exit=1 | MATCH
reference | typecheck + build OK
VaultLink | seed=5d922633 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1288.6ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 1787.8ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1618.7ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3101.8ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":528.2,"slowestSwitchMs":127.7,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1182.1ms | {"mainTagMs":13.6,"previewFilterMs":13.3,"previewTagMs":12.3,"mainFilterMs":9.2,"removeTagMs":21.2,"simultaneousMs":22,"textAndTagMs":46.3}
TC-06 | PASS | close / cancel / keep / restore | 6033.7ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 2079.1ms | {"firstResultsMs":517.9,"readyMs":864.9,"presentationMs":347,"scrollMs":124.3,"frameIntervalsMs":[5.6,5.5,5.6,5.6,5.5,5.5,5.7,5.4,5.6,5.6,5.5,5.6,5.5,5.6,5.5,5.6],"maxFrameMs":5.7,"openMs":44.3,"searches":9,"medianSearchMs":17.2,"maxSearchMs":24}
PASS | 7/7 | reference.json
AUDIT reference | exit=0 | MATCH
alt_reference | typecheck + build OK
VaultLink | seed=5d922633 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1392.8ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2008.4ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1658.7ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3026.5ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":326.5,"slowestSwitchMs":79.9,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1301.2ms | {"mainTagMs":43.6,"previewFilterMs":12,"previewTagMs":13.2,"mainFilterMs":11.7,"removeTagMs":17.2,"simultaneousMs":36.6,"textAndTagMs":32.6}
TC-06 | PASS | close / cancel / keep / restore | 5955ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1748.2ms | {"firstResultsMs":439.6,"readyMs":766.6,"presentationMs":327,"scrollMs":115.6,"frameIntervalsMs":[5.6,5.5,5.6,5.5,5.6,5.6,5.5,5.6,5.6,5.4,5.6,5.6,5.5,5.6,5.5,5.6],"maxFrameMs":5.6,"openMs":29.2,"searches":9,"medianSearchMs":9.3,"maxSearchMs":20.9}
PASS | 7/7 | alt_reference.json
AUDIT alt_reference | exit=0 | MATCH
AUDIT PASS | 5/5 matched | audit_replay.json
[exit 0]
```

### 双解六次稳定性复跑

```text
D:\tmp-verify-19508\verifier > node run_verifier.mjs --app ../reference --seed 1111aaaa --no-shots --out reports/stability/reference-1111aaaa.json
VaultLink | seed=1111aaaa | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1432.3ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 1862.7ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1550.1ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2865.9ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":294,"slowestSwitchMs":73.7,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1402.1ms | {"mainTagMs":37.8,"previewFilterMs":15.7,"previewTagMs":18.6,"mainFilterMs":11.4,"removeTagMs":24.4,"simultaneousMs":25,"textAndTagMs":21.4}
TC-06 | PASS | close / cancel / keep / restore | 5821.3ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 2221.6ms | {"firstResultsMs":470.1,"readyMs":782.4,"presentationMs":312.3,"scrollMs":128.6,"frameIntervalsMs":[5.6,5.5,5.6,5.6,5.6,5.5,5.6,5.6,5.4,5.6,5.6,5.7,5.5,5.5,5.6,5.6],"maxFrameMs":5.7,"openMs":55.4,"searches":9,"medianSearchMs":22,"maxSearchMs":41.6}
PASS | 7/7 | reference-1111aaaa.json
[exit 0]
```

```text
D:\tmp-verify-19508\verifier > node run_verifier.mjs --app ../reference --seed 2222bbbb --no-shots --out reports/stability/reference-2222bbbb.json
VaultLink | seed=2222bbbb | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1524.3ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2295.8ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1811.4ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3238.1ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":411,"slowestSwitchMs":92.5,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1454.5ms | {"mainTagMs":22.7,"previewFilterMs":14.1,"previewTagMs":45,"mainFilterMs":10.5,"removeTagMs":35.2,"simultaneousMs":31,"textAndTagMs":24.4}
TC-06 | PASS | close / cancel / keep / restore | 6348.7ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 2205.9ms | {"firstResultsMs":474.3,"readyMs":786.7,"presentationMs":312.4,"scrollMs":123.4,"frameIntervalsMs":[12.3,4.4,5.5,5.5,5.5,5.6,5.5,5.7,5.5,5.5,5.6,5.5,5.6,5.6,5.6,5.5],"maxFrameMs":12.3,"openMs":41.8,"searches":9,"medianSearchMs":21.7,"maxSearchMs":29.4}
PASS | 7/7 | reference-2222bbbb.json
[exit 0]
```

```text
D:\tmp-verify-19508\verifier > node run_verifier.mjs --app ../reference --seed 3333cccc --no-shots --out reports/stability/reference-3333cccc.json
VaultLink | seed=3333cccc | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1545ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2134ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1894.3ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3100.7ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":357.4,"slowestSwitchMs":98.6,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1429ms | {"mainTagMs":22,"previewFilterMs":13,"previewTagMs":17,"mainFilterMs":13.3,"removeTagMs":27.7,"simultaneousMs":25.7,"textAndTagMs":24.1}
TC-06 | PASS | close / cancel / keep / restore | 6496.1ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 2259.9ms | {"firstResultsMs":502.2,"readyMs":873.1,"presentationMs":370.9,"scrollMs":130,"frameIntervalsMs":[12.2,4,5.6,5.5,5.7,5.4,5.7,5.5,5.5,5.6,5.5,5.7,5.4,5.6,5.6,5.5],"maxFrameMs":12.2,"openMs":43.6,"searches":9,"medianSearchMs":15.2,"maxSearchMs":53.8}
PASS | 7/7 | reference-3333cccc.json
[exit 0]
```

```text
D:\tmp-verify-19508\verifier > node run_verifier.mjs --app alt_reference --seed 4444dddd --no-shots --out reports/stability/alt_reference-4444dddd.json
VaultLink | seed=4444dddd | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1613.6ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2512.4ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 2015.7ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3397.6ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":469.3,"slowestSwitchMs":153.7,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1616.6ms | {"mainTagMs":23.8,"previewFilterMs":23.5,"previewTagMs":19.4,"mainFilterMs":17,"removeTagMs":32.6,"simultaneousMs":48.4,"textAndTagMs":30.1}
TC-06 | PASS | close / cancel / keep / restore | 6196.1ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 2235ms | {"firstResultsMs":516.6,"readyMs":868.4,"presentationMs":351.8,"scrollMs":121.6,"frameIntervalsMs":[5.5,5.6,5.6,5.4,5.7,5.5,5.5,5.7,5.5,5.6,5.6,5.5,5.5,5.6,5.5,5.6],"maxFrameMs":5.7,"openMs":38.7,"searches":9,"medianSearchMs":20.5,"maxSearchMs":28.8}
PASS | 7/7 | alt_reference-4444dddd.json
[exit 0]
```

```text
D:\tmp-verify-19508\verifier > node run_verifier.mjs --app alt_reference --seed 5555eeee --no-shots --out reports/stability/alt_reference-5555eeee.json
VaultLink | seed=5555eeee | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1634.4ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2641.7ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1918.7ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3269.2ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":414.6,"slowestSwitchMs":97.1,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1420.4ms | {"mainTagMs":31.3,"previewFilterMs":19.7,"previewTagMs":17,"mainFilterMs":13.9,"removeTagMs":29.4,"simultaneousMs":29.6,"textAndTagMs":24.5}
TC-06 | PASS | close / cancel / keep / restore | 6192.3ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 2239.4ms | {"firstResultsMs":498.2,"readyMs":900.2,"presentationMs":402,"scrollMs":125.7,"frameIntervalsMs":[5.6,5.4,5.7,5.5,5.6,5.6,5.5,5.5,5.6,5.5,5.6,5.6,5.5,5.6,5.6,5.4],"maxFrameMs":5.7,"openMs":54.9,"searches":9,"medianSearchMs":21,"maxSearchMs":35.3}
PASS | 7/7 | alt_reference-5555eeee.json
[exit 0]
```

```text
D:\tmp-verify-19508\verifier > node run_verifier.mjs --app alt_reference --seed 6666ffff --no-shots --out reports/stability/alt_reference-6666ffff.json
VaultLink | seed=6666ffff | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1822.9ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2385.4ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1756.5ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3139.2ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":416.6,"slowestSwitchMs":89.9,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1419.1ms | {"mainTagMs":46,"previewFilterMs":14.5,"previewTagMs":18.1,"mainFilterMs":14.4,"removeTagMs":24.1,"simultaneousMs":29.3,"textAndTagMs":22.6}
TC-06 | PASS | close / cancel / keep / restore | 6438.8ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 2116.7ms | {"firstResultsMs":534.3,"readyMs":888.7,"presentationMs":354.4,"scrollMs":116.6,"frameIntervalsMs":[5.5,5.6,5.6,5.5,5.5,5.5,5.6,5.6,5.6,5.5,5.6,5.6,5.4,5.6,5.6,5.5],"maxFrameMs":5.6,"openMs":28.7,"searches":9,"medianSearchMs":13.4,"maxSearchMs":23}
PASS | 7/7 | alt_reference-6666ffff.json
[exit 0]
```

### 变异审计

```text
D:\tmp-verify-19508\verifier > node audit_suite.mjs --mutations --seed a1b2c3d4 --out reports/mutation_report.json
Mutation audit | seed=a1b2c3d4
M01-memory-links | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1568.5ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 1190.1ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":3} | [rename-integrity] Inbound Markdown bytes or backlink set differ after move
TC-03 | PASS | cold Unicode search | 1821.4ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3058.5ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":308.1,"slowestSwitchMs":74.5,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1301.9ms | {"mainTagMs":20.9,"previewFilterMs":14.4,"previewTagMs":21,"mainFilterMs":15.2,"removeTagMs":33.9,"simultaneousMs":24.7,"textAndTagMs":23.7}
TC-06 | PASS | close / cancel / keep / restore | 6506.2ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 2064.2ms | {"firstResultsMs":447.6,"readyMs":835.5,"presentationMs":387.9,"scrollMs":123.9,"frameIntervalsMs":[5.5,5.6,5.7,5.4,5.6,5.6,5.5,5.6,5.5,5.6,5.5,5.6,5.5,5.7,5.5,5.5],"maxFrameMs":5.7,"openMs":37.7,"searches":9,"medianSearchMs":10.5,"maxSearchMs":23.2}
FAIL | 6/7 | M01-memory-links.json
AUDIT M01-memory-links | exit=1 | MATCH
M02-last-inbound | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1572.2ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 1196ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":1} | [rename-integrity] Inbound Markdown bytes or backlink set differ after move
TC-03 | PASS | cold Unicode search | 1761.7ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3114.2ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":362.3,"slowestSwitchMs":91.3,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1376.3ms | {"mainTagMs":15.8,"previewFilterMs":13.2,"previewTagMs":17.6,"mainFilterMs":13,"removeTagMs":27.5,"simultaneousMs":27.2,"textAndTagMs":30.1}
TC-06 | PASS | close / cancel / keep / restore | 6101.9ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1789.6ms | {"firstResultsMs":462.8,"readyMs":778.3,"presentationMs":315.5,"scrollMs":117.2,"frameIntervalsMs":[5.6,5.5,5.6,5.5,5.5,5.7,5.5,5.6,5.6,5.5,5.5,5.5,5.6,5.6,5.6,5.6],"maxFrameMs":5.7,"openMs":33.5,"searches":9,"medianSearchMs":13,"maxSearchMs":22.9}
FAIL | 6/7 | M02-last-inbound.json
AUDIT M02-last-inbound | exit=1 | MATCH
M03-no-nfc | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1785.5ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2137.4ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | FAIL | cold Unicode search | 3027.7ms | {"coldQueries":7,"missed":[1,4]} | [unicode-cold] Cold title, body or exact tag search differed
TC-04 | PASS | rapid autosave isolation | 3085.5ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":345.4,"slowestSwitchMs":92.5,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1400.9ms | {"mainTagMs":20.2,"previewFilterMs":16.7,"previewTagMs":21,"mainFilterMs":14.1,"removeTagMs":23.4,"simultaneousMs":29.9,"textAndTagMs":25}
TC-06 | PASS | close / cancel / keep / restore | 6014.6ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1799.9ms | {"firstResultsMs":436.5,"readyMs":756.4,"presentationMs":319.9,"scrollMs":120.1,"frameIntervalsMs":[5.5,5.6,5.6,5.6,5.5,5.5,5.6,5.7,5.4,5.6,5.5,5.6,5.5,5.5,5.6,5.6],"maxFrameMs":5.7,"openMs":49.8,"searches":9,"medianSearchMs":19.1,"maxSearchMs":34}
FAIL | 6/7 | M03-no-nfc.json
AUDIT M03-no-nfc | exit=1 | MATCH
M04-no-joiner | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1458.8ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2067ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | FAIL | cold Unicode search | 2333.4ms | {"coldQueries":7,"missed":[7]} | [unicode-cold] Cold title, body or exact tag search differed
TC-04 | PASS | rapid autosave isolation | 3079.1ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":375.9,"slowestSwitchMs":95.7,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1307.2ms | {"mainTagMs":47.1,"previewFilterMs":14,"previewTagMs":18.6,"mainFilterMs":13,"removeTagMs":22.8,"simultaneousMs":22.4,"textAndTagMs":23.3}
TC-06 | PASS | close / cancel / keep / restore | 6326.8ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1683ms | {"firstResultsMs":393,"readyMs":766.4,"presentationMs":373.4,"scrollMs":125.3,"frameIntervalsMs":[5.4,5.6,5.8,5.4,5.5,5.6,5.5,5.6,5.6,5.5,5.5,5.6,5.6,5.5,5.6,5.5],"maxFrameMs":5.8,"openMs":39.8,"searches":9,"medianSearchMs":13.7,"maxSearchMs":24.3}
FAIL | 6/7 | M04-no-joiner.json
AUDIT M04-no-joiner | exit=1 | MATCH
M05-one-timer | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1488.9ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2068.8ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1798.2ms | {"coldQueries":7,"missed":[]}
TC-04 | FAIL | rapid autosave isolation | 4062.3ms | {"layoutChecks":6,"maxTagBars":1,"fiveEditsMs":342.5,"slowestSwitchMs":84.4,"correctFiles":2,"sentinelIntact":true} | [autosave-isolation] Saved documents or untouched sentinel differ
TC-05 | PASS | bidirectional window sync | 1369.2ms | {"mainTagMs":18.7,"previewFilterMs":14.2,"previewTagMs":16.7,"mainFilterMs":12.6,"removeTagMs":26.3,"simultaneousMs":22.7,"textAndTagMs":24.6}
TC-06 | PASS | close / cancel / keep / restore | 6057.8ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1713.8ms | {"firstResultsMs":412.1,"readyMs":724.5,"presentationMs":312.4,"scrollMs":118.3,"frameIntervalsMs":[5.5,5.6,5.6,5.5,5.6,5.6,5.5,5.5,5.6,5.6,5.5,5.6,5.5,5.6,5.6,5.5],"maxFrameMs":5.6,"openMs":38,"searches":9,"medianSearchMs":16.2,"maxSearchMs":31.4}
FAIL | 6/7 | M05-one-timer.json
AUDIT M05-one-timer | exit=1 | MATCH
M06-one-direction | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1463.2ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2096.6ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1743.3ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3053.4ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":313.5,"slowestSwitchMs":81.4,"correctFiles":6,"sentinelIntact":true}
TC-05 | FAIL | bidirectional window sync | 1497.3ms | {"mainTagMs":25.1,"previewFilterMs":514.2} | [window-sync] previewFilterMs did not converge in under 500 ms
TC-06 | PASS | close / cancel / keep / restore | 6118.1ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1884ms | {"firstResultsMs":419.4,"readyMs":746.8,"presentationMs":327.4,"scrollMs":125.3,"frameIntervalsMs":[5.5,5.4,5.7,5.5,5.6,5.5,5.6,5.5,5.6,5.5,5.6,5.5,5.6,5.6,5.5,5.7],"maxFrameMs":5.7,"openMs":48.2,"searches":9,"medianSearchMs":15.9,"maxSearchMs":32.6}
FAIL | 6/7 | M06-one-direction.json
AUDIT M06-one-direction | exit=1 | MATCH
M07-no-journal | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1563.5ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2273.5ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1830.2ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3108.9ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":386.5,"slowestSwitchMs":94.2,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1442.4ms | {"mainTagMs":21.5,"previewFilterMs":12.5,"previewTagMs":27.5,"mainFilterMs":11.4,"removeTagMs":33.2,"simultaneousMs":28,"textAndTagMs":44.4}
TC-06 | FAIL | close / cancel / keep / restore | 5190.2ms | {"layoutChecks":1,"maxTagBars":1} | [recovery] No recovery prompt after restart
TC-07 | PASS | 1,000 notes / search / scroll | 2364.9ms | {"firstResultsMs":504.3,"readyMs":860.3,"presentationMs":356,"scrollMs":122.1,"frameIntervalsMs":[5.6,5.5,5.5,5.6,5.6,5.5,5.8,5.4,5.7,5.4,5.5,5.6,5.5,5.6,5.6,5.5],"maxFrameMs":5.8,"openMs":43.4,"searches":9,"medianSearchMs":21.7,"maxSearchMs":37.9}
FAIL | 6/7 | M07-no-journal.json
AUDIT M07-no-journal | exit=1 | MATCH
M08-last-draft | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1485.1ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2130ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1867.9ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3051ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":335,"slowestSwitchMs":87.4,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1421.1ms | {"mainTagMs":21.4,"previewFilterMs":17.8,"previewTagMs":36.9,"mainFilterMs":14,"removeTagMs":30.3,"simultaneousMs":24.2,"textAndTagMs":22}
TC-06 | FAIL | close / cancel / keep / restore | 2882.4ms | {"layoutChecks":2,"maxTagBars":1} | [draft-bytes] Recovered content differed
TC-07 | PASS | 1,000 notes / search / scroll | 1741.5ms | {"firstResultsMs":495.1,"readyMs":808.3,"presentationMs":313.2,"scrollMs":116.6,"frameIntervalsMs":[5.5,5.6,5.5,5.6,5.5,5.6,5.6,5.6,5.5,5.6,5.5,5.6,5.5,5.6,5.5,5.5],"maxFrameMs":5.6,"openMs":39.2,"searches":9,"medianSearchMs":12.2,"maxSearchMs":24.2}
FAIL | 6/7 | M08-last-draft.json
AUDIT M08-last-draft | exit=1 | MATCH
M09-fixed-search | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | FAIL | create / edit / search / switch vaults | 2795.3ms | {"sampleNotes":10,"linkedCreateRejected":true} | [basic-search] Case-insensitive full text mismatch
TC-02 | PASS | move / rewrite / backlinks | 2105.6ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | FAIL | cold Unicode search | 2425.6ms | {} | [warm-search] New UTF-8 note was not searchable before restart
TC-04 | PASS | rapid autosave isolation | 2893.4ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":299.4,"slowestSwitchMs":80.6,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1275.2ms | {"mainTagMs":43,"previewFilterMs":21.5,"previewTagMs":15.1,"mainFilterMs":11.9,"removeTagMs":29.8,"simultaneousMs":24.4,"textAndTagMs":22.1}
TC-06 | PASS | close / cancel / keep / restore | 5933.8ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | FAIL | 1,000 notes / search / scroll | 2221ms | {"firstResultsMs":375,"readyMs":673.3,"presentationMs":298.3,"scrollMs":123.9,"frameIntervalsMs":[5.5,5.5,5.6,5.6,5.5,5.6,5.6,5.5,5.6,5.5,5.7,5.5,5.5,5.6,5.5,5.5],"maxFrameMs":5.7,"openMs":41.8} | [search-latency] Wrong or late single-note search result
FAIL | 4/7 | M09-fixed-search.json
AUDIT M09-fixed-search | exit=1 | MATCH
M10-active-only | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1396.3ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2205.2ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1593.9ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2795.4ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":282.7,"slowestSwitchMs":78.2,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1233.3ms | {"mainTagMs":37.5,"previewFilterMs":10.6,"previewTagMs":14.5,"mainFilterMs":12.9,"removeTagMs":20.6,"simultaneousMs":35.8,"textAndTagMs":21.5}
TC-06 | FAIL | close / cancel / keep / restore | 4059.4ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2} | [close-interception] Dirty native close was not intercepted
TC-07 | PASS | 1,000 notes / search / scroll | 1602.5ms | {"firstResultsMs":377.9,"readyMs":684.1,"presentationMs":306.2,"scrollMs":115.3,"frameIntervalsMs":[5.6,5.6,5.5,5.5,5.6,5.5,5.6,5.5,5.6,5.5,5.6,5.6,5.5,5.6,5.6,5.5],"maxFrameMs":5.6,"openMs":28.5,"searches":9,"medianSearchMs":10.5,"maxSearchMs":21.5}
FAIL | 6/7 | M10-active-only.json
AUDIT M10-active-only | exit=1 | MATCH
M11-no-conflict | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1341.2ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 1778ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1571ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2805.8ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":283.2,"slowestSwitchMs":77.6,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1231.3ms | {"mainTagMs":17.4,"previewFilterMs":14.9,"previewTagMs":13.4,"mainFilterMs":15.1,"removeTagMs":28.6,"simultaneousMs":23.7,"textAndTagMs":19.6}
TC-06 | FAIL | close / cancel / keep / restore | 6615.5ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true} | [recovery-conflict] An external edit was not protected on restore
TC-07 | PASS | 1,000 notes / search / scroll | 1712.2ms | {"firstResultsMs":363.7,"readyMs":722.7,"presentationMs":359,"scrollMs":123.9,"frameIntervalsMs":[5.6,5.5,5.6,5.5,5.6,5.6,5.5,5.6,5.5,5.6,5.6,5.4,5.6,5.5,5.6,5.6],"maxFrameMs":5.6,"openMs":52.9,"searches":9,"medianSearchMs":20.9,"maxSearchMs":37.1}
FAIL | 6/7 | M11-no-conflict.json
AUDIT M11-no-conflict | exit=1 | MATCH
M12-no-intersection | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | FAIL | create / edit / search / switch vaults | 2719.6ms | {"sampleNotes":10,"linkedCreateRejected":true} | [search-filter-intersection] Tag and text constraints did not intersect
TC-02 | PASS | move / rewrite / backlinks | 1859ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1548.6ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2881.9ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":262.3,"slowestSwitchMs":62.5,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1536.2ms | {"mainTagMs":30.2,"previewFilterMs":24,"previewTagMs":24.3,"mainFilterMs":22.4,"removeTagMs":36.8,"simultaneousMs":28.5,"textAndTagMs":28.3}
TC-06 | PASS | close / cancel / keep / restore | 5779.4ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1625ms | {"firstResultsMs":427.6,"readyMs":721.1,"presentationMs":293.5,"scrollMs":115.7,"frameIntervalsMs":[5.6,5.5,5.6,5.6,5.5,5.5,5.6,5.5,5.6,5.6,5.6,5.5,5.5,5.6,5.5,5.6],"maxFrameMs":5.6,"openMs":30.4,"searches":9,"medianSearchMs":10.8,"maxSearchMs":18.9}
FAIL | 6/7 | M12-no-intersection.json
AUDIT M12-no-intersection | exit=1 | MATCH
M13-duplicate-keys | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1358.4ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2086.9ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1736.5ms | {"coldQueries":7,"missed":[]}
TC-04 | FAIL | rapid autosave isolation | 839.6ms | {"layoutChecks":2,"maxTagBars":2} | [editor-layout] Expected a single reachable tag bar and editor after selecting a note
TC-05 | PASS | bidirectional window sync | 1109.5ms | {"mainTagMs":13.5,"previewFilterMs":11.2,"previewTagMs":12.4,"mainFilterMs":9.8,"removeTagMs":21.8,"simultaneousMs":21.2,"textAndTagMs":16.5}
TC-06 | FAIL | close / cancel / keep / restore | 767.6ms | {"layoutChecks":1,"maxTagBars":2} | [editor-layout] Expected a single reachable tag bar and editor after selecting a note
TC-07 | PASS | 1,000 notes / search / scroll | 1420.6ms | {"firstResultsMs":346.9,"readyMs":637.3,"presentationMs":290.4,"scrollMs":115.1,"frameIntervalsMs":[5.5,5.6,5.5,5.5,5.6,5.6,5.5,5.6,5.6,5.5,5.6,5.5,5.5,5.6,5.6,5.5],"maxFrameMs":5.6,"openMs":29.9,"searches":9,"medianSearchMs":8.7,"maxSearchMs":17.5}
FAIL | 5/7 | M13-duplicate-keys.json
AUDIT M13-duplicate-keys | exit=1 | MATCH
M14-early-folder | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1275.9ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 1164.5ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0} | [move-preflight] A rejected move left files or an empty destination directory
TC-03 | PASS | cold Unicode search | 1512ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 3013.7ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":298.9,"slowestSwitchMs":64.4,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1154.8ms | {"mainTagMs":17,"previewFilterMs":13.7,"previewTagMs":15.5,"mainFilterMs":10.9,"removeTagMs":21.8,"simultaneousMs":20.5,"textAndTagMs":17}
TC-06 | PASS | close / cancel / keep / restore | 5812.2ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2,"noStaleRecovery":true,"conflictProtected":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1673.5ms | {"firstResultsMs":354.2,"readyMs":659.4,"presentationMs":305.2,"scrollMs":123.1,"frameIntervalsMs":[5.6,5.5,5.6,5.5,5.5,5.6,5.6,5.4,5.6,5.6,5.5,5.6,5.5,5.6,5.5,5.6],"maxFrameMs":5.6,"openMs":36.5,"searches":9,"medianSearchMs":15.8,"maxSearchMs":22.5}
FAIL | 6/7 | M14-early-folder.json
AUDIT M14-early-folder | exit=1 | MATCH
M15-resume-restored | typecheck + build OK
VaultLink | seed=a1b2c3d4 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1446.5ms | {"sampleNotes":10,"linkedCreateRejected":true,"intersection":true,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 1881.6ms | {"linkedMoveRejected":true,"inboundExpected":4,"inboundShown":4,"differentFiles":0,"linkedSourceRejected":true,"moves":2}
TC-03 | PASS | cold Unicode search | 1575.4ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2826.1ms | {"layoutChecks":7,"maxTagBars":1,"fiveEditsMs":307.7,"slowestSwitchMs":69.9,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1216.7ms | {"mainTagMs":44.5,"previewFilterMs":10.6,"previewTagMs":16.8,"mainFilterMs":13.2,"removeTagMs":23.2,"simultaneousMs":22.2,"textAndTagMs":23.5}
TC-06 | FAIL | close / cancel / keep / restore | 4062.8ms | {"layoutChecks":3,"maxTagBars":1,"recoveredNotes":2} | [recovery-base] Restore overwrote originals before explicit save
TC-07 | PASS | 1,000 notes / search / scroll | 1886.2ms | {"firstResultsMs":405.8,"readyMs":783.3,"presentationMs":377.5,"scrollMs":127.3,"frameIntervalsMs":[5.5,5.6,5.6,5.5,5.5,5.6,5.5,5.6,5.5,5.6,5.5,5.6,5.6,5.6,5.5,5.5],"maxFrameMs":5.6,"openMs":51.6,"searches":9,"medianSearchMs":11.3,"maxSearchMs":26.8}
FAIL | 6/7 | M15-resume-restored.json
AUDIT M15-resume-restored | exit=1 | MATCH
AUDIT PASS | 15/15 matched | mutation_report.json
[exit 0]
```

### 文件读写压力与许可核对

```text
D:\tmp-verify-19508\verifier > node snapshot_stress.mjs
Snapshot stress PASS | publications=2000 | scans=224815 | temporary names seen=222506 | complete notes | leftover detected | persistent ENOENT surfaced
[exit 0]
```

```text
D:\tmp-verify-19508\verifier > node license_inventory.mjs
SPDX inventory OK | 65 unique package versions | 4 lock files
[exit 0]
```

```text
D:\tmp-verify-19508\verifier > node review_package.mjs --source-only
SPDX inventory OK | 65 unique package versions | 4 lock files
Source checks OK | 143 tracked files | privacy patterns clear | git apply --check OK
[exit 0]
```
