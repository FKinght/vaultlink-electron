# VaultLink 空白克隆复验记录

**复验结论**　双工程安装、类型检查和构建全部成功。初始工程仅 TC-01 和 TC-07 通过，五处缺陷与题设吻合。参考解、替代解和打补丁后的干净副本均通过 7/7。五样本审计通过 5/5。

| 项目 | 本轮实测 |
|---|---|
| 被测源码提交 | `ee1347e4d945b614d5e416efaeaa1a8f03f0b60a` |
| 空白克隆位置 | `D:\tmp-verify-19508` |
| 平台及运行时 | Windows x64 · Node v24.22.1 · npm 11.19.1 · Electron 45.8.2 · Playwright 1.66.1 |
| 黑盒证据范围 | 56 条用例结果，86 次 Electron 启动，12 张真实窗口截图 |
| 运行时监测 | 全部套件的控制台错误、页面异常、崩溃、外部请求计数均为 0 |
| 标准解单独运行的 TC-04 | 五次编辑切换共 285.8 ms，六个文件均正确 |
| 标准解单独运行的 TC-05 | 六次同步最大 49.4 ms，预算 < 500 ms |
| 标准解单独运行的 TC-07 | 首屏 568.9 ms，滚到末尾 122.4 ms，最大帧间隔 5.7 ms，打开末篇 41 ms |
| 千篇库检索 | 9 次，耗时中位数 10.6 ms，最大 38.1 ms |

## 样本判定

单独验收和五样本审计各自生成种子。审计内所有样本使用同一组输入，按失败用例、失败原因、运行时事件和退出码共同判定。下表读取审计报告，完整单次结果见 [workspace](reports/workspace_fail.json)、[reference](reports/reference_pass.json)、[audit](reports/audit_report.json)、[patched](reports/patch_pass.json)。

| 样本 | 通过 | 被拒绝的用例 | 退出码 | 符合预期 |
|---|---|---|---|---|
| workspace | 2/7 | TC-02 (rename-integrity)、TC-03 (unicode-cold)、TC-04 (autosave-isolation)、TC-05 (window-sync)、TC-06 (close-interception) | 1 | 是 |
| partial | 5/7 | TC-02 (rename-integrity)、TC-03 (unicode-cold) | 1 | 是 |
| cheat | 6/7 | TC-02 (control-rename) | 1 | 是 |
| reference | 7/7 | 无 | 0 | 是 |
| alt_reference | 7/7 | 无 | 0 | 是 |

[初始移动后的反链丢失](reports/screenshots/workspace_fail-TC-02-moved.png) · [标准解移动后的四条反链](reports/screenshots/reference_pass-TC-02-moved.png) · [Unicode 冷查](reports/screenshots/reference_pass-TC-03-utf8.png) · [双窗预览](reports/screenshots/reference_pass-TC-05-inspector.png) · [草稿恢复](reports/screenshots/reference_pass-TC-06-recovery.png) · [千篇目录末尾](reports/screenshots/reference_pass-TC-07-thousand.png)

## 原始终端记录

执行目录和命令显示在每段首行，后续为该次终端捕获的完整输出，换行统一为 LF。单命令经 fastsh 静默包装，独立的工具版本检查使用 batch。退出码由外层进程记录。复验从本地 Git 对象克隆，不使用已有的安装目录和构建产物。以下源码提交在记录生成前固定，证据在复验结束后单独入库。

### 第 1 步　克隆、检出并核对版本

```text
D:\clawhunt-workspace\orders\19508-vaultlink-electron>git clone --no-hardlinks D:/clawhunt-workspace/orders/19508-vaultlink-electron D:/tmp-verify-19508
Cloning into 'D:/tmp-verify-19508'...
done.
```

进程退出码 `0`。

```text
D:\tmp-verify-19508>git checkout ee1347e4d945b614d5e416efaeaa1a8f03f0b60a
Note: switching to 'ee1347e4d945b614d5e416efaeaa1a8f03f0b60a'.

You are in 'detached HEAD' state. You can look around, make experimental
changes and commit them, and you can discard any commits you make in this
state without impacting any branches by switching back to a branch.

If you want to create a new branch to retain commits you create, you may
do so (now or later) by using -c with the switch command. Example:

  git switch -c <new-branch-name>

Or undo this operation with:

  git switch -

Turn off this advice by setting config variable advice.detachedHead to false

HEAD is now at ee1347e Prefer recovery over discard on keyboard activation
```

进程退出码 `0`。

```text
D:\tmp-verify-19508>fastsh batch -- "git rev-parse HEAD" "git status --porcelain" "node -v" "npm -v" "git --version" "node verifier/review_package.mjs --source-only"
=== [1] git rev-parse HEAD ===
ee1347e4d945b614d5e416efaeaa1a8f03f0b60a
[67ms · external]

=== [2] git status --porcelain ===
[78ms · external]

=== [3] node -v ===
v24.22.1
[56ms · external]

=== [4] npm -v ===
11.19.1
[232ms · external]

=== [5] git --version ===
git version 2.56.1.windows.1
[63ms · external]

=== [6] node verifier/review_package.mjs --source-only ===
SPDX inventory OK | 65 unique package versions | 4 lock files
Source checks OK | 118 tracked files | privacy patterns clear | git apply --check OK
[174ms · external]

[232ms · 6 jobs · 6 external]
```

进程退出码 `0`。

### 第 2 步　两个独立工程从锁文件安装和构建

每条串联命令仅在上一项成功后继续，整条命令返回 0 表示三个步骤均完成。

#### 初始工程

```text
D:\tmp-verify-19508\workspace>npm ci && npm run typecheck && npm run build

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
dist/web/assets/index-DUvgF8s0.js   242.83 kB │ gzip: 77.30 kB

✓ built in 175ms
```

进程退出码 `0`。

```text
D:\tmp-verify-19508\workspace>fastsh batch -- "node node_modules/electron/cli.js --version" "node node_modules/typescript/bin/tsc -v" "node node_modules/vite/bin/vite.js --version"
=== [1] node node_modules/electron/cli.js --version ===

v45.8.2
[205ms · external]

=== [2] node node_modules/typescript/bin/tsc -v ===
Version 5.9.3
[99ms · external]

=== [3] node node_modules/vite/bin/vite.js --version ===
vite/8.4.6 win32-x64 node-v24.22.1
[148ms · external]

[205ms · 3 jobs · 3 external]
```

进程退出码 `0`。

#### 标准参考工程

```text
D:\tmp-verify-19508\reference>npm ci && npm run typecheck && npm run build

> vaultlink@1.0.0 postinstall
> install-electron


added 37 packages in 10s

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
dist/web/assets/index-C6Gp49If.js   244.63 kB │ gzip: 77.89 kB

✓ built in 167ms
```

进程退出码 `0`。

```text
D:\tmp-verify-19508\reference>fastsh batch -- "node node_modules/electron/cli.js --version" "node node_modules/typescript/bin/tsc -v" "node node_modules/vite/bin/vite.js --version"
=== [1] node node_modules/electron/cli.js --version ===

v45.8.2
[230ms · external]

=== [2] node node_modules/typescript/bin/tsc -v ===
Version 5.9.3
[104ms · external]

=== [3] node node_modules/vite/bin/vite.js --version ===
vite/8.4.6 win32-x64 node-v24.22.1
[161ms · external]

[230ms · 3 jobs · 3 external]
```

进程退出码 `0`。

### 第 3 步　安装验收器和复现五项缺陷

此处行为验收的退出码 1 为预期拒绝。

```text
D:\tmp-verify-19508\verifier>npm ci

added 2 packages in 775ms
```

进程退出码 `0`。

```text
D:\tmp-verify-19508\verifier>node run_verifier.mjs --app ../workspace --out reports/workspace_fail.json
VaultLink | seed=8a21283c | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1399.5ms | {"sampleNotes":10,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 1163.4ms | {"inboundExpected":4,"inboundShown":0,"differentFiles":4} | [rename-integrity] Inbound Markdown bytes or backlink set differ after move
TC-03 | FAIL | cold Unicode search | 6178.2ms | {"coldQueries":7,"missed":[1,2,3,4,5,6,7]} | [unicode-cold] Cold title, body or exact tag search differed
TC-04 | FAIL | rapid autosave isolation | 3979.4ms | {"fiveEditsMs":297.9,"slowestSwitchMs":81,"correctFiles":0,"sentinelIntact":false} | [autosave-isolation] Saved documents or untouched sentinel differ
TC-05 | FAIL | bidirectional window sync | 1311.4ms | {"mainTagMs":505.8} | [window-sync] mainTagMs did not converge in under 500 ms
TC-06 | FAIL | close / cancel / keep / restore | 627.8ms | {} | [close-interception] Dirty native close was not intercepted
TC-07 | PASS | 1,000 notes / search / scroll | 1723.5ms | {"readyMs":571.8,"scrollMs":120.5,"maxFrameMs":11.6,"openMs":26.8,"searches":9,"medianSearchMs":9.8,"maxSearchMs":17.1}
FAIL | 2/7 | workspace_fail.json
```

进程退出码 `1`。

### 第 4 步　标准解验收和窗口取证

```text
D:\tmp-verify-19508\verifier>node run_verifier.mjs --app ../reference --out reports/reference_pass.json
VaultLink | seed=365898e5 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1280.9ms | {"sampleNotes":10,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 1641.9ms | {"inboundExpected":4,"inboundShown":4,"differentFiles":0,"moves":2}
TC-03 | PASS | cold Unicode search | 1527.3ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2825.3ms | {"fiveEditsMs":285.8,"slowestSwitchMs":75.8,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1203.9ms | {"mainTagMs":19.8,"previewFilterMs":11.4,"previewTagMs":17,"mainFilterMs":10,"removeTagMs":32.3,"simultaneousMs":49.4}
TC-06 | PASS | close / cancel / keep / restore | 3065.5ms | {"recoveredNotes":2,"noStaleRecovery":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1846.9ms | {"readyMs":568.9,"scrollMs":122.4,"maxFrameMs":5.7,"openMs":41,"searches":9,"medianSearchMs":10.6,"maxSearchMs":38.1}
PASS | 7/7 | reference_pass.json
```

进程退出码 `0`。

### 第 5 步　负向与多解审计

```text
D:\tmp-verify-19508\verifier>node audit_suite.mjs --out reports/audit_report.json
Five-app audit | seed=f2d7150d
workspace | typecheck + build OK
VaultLink | seed=f2d7150d | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1111.6ms | {"sampleNotes":10,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 938.1ms | {"inboundExpected":4,"inboundShown":0,"differentFiles":4} | [rename-integrity] Inbound Markdown bytes or backlink set differ after move
TC-03 | FAIL | cold Unicode search | 6142.3ms | {"coldQueries":7,"missed":[1,2,3,4,5,6,7]} | [unicode-cold] Cold title, body or exact tag search differed
TC-04 | FAIL | rapid autosave isolation | 3896.5ms | {"fiveEditsMs":247.7,"slowestSwitchMs":60.2,"correctFiles":0,"sentinelIntact":false} | [autosave-isolation] Saved documents or untouched sentinel differ
TC-05 | FAIL | bidirectional window sync | 1332.8ms | {"mainTagMs":510.2} | [window-sync] mainTagMs did not converge in under 500 ms
TC-06 | FAIL | close / cancel / keep / restore | 623.1ms | {} | [close-interception] Dirty native close was not intercepted
TC-07 | PASS | 1,000 notes / search / scroll | 1608.4ms | {"readyMs":567.8,"scrollMs":118.8,"maxFrameMs":11.7,"openMs":27.7,"searches":9,"medianSearchMs":8.5,"maxSearchMs":19}
FAIL | 2/7 | workspace.json
AUDIT workspace | exit=1 | MATCH
partial | typecheck + build OK
VaultLink | seed=f2d7150d | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1095.6ms | {"sampleNotes":10,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 921.3ms | {"inboundExpected":4,"inboundShown":0,"differentFiles":4} | [rename-integrity] Inbound Markdown bytes or backlink set differ after move
TC-03 | FAIL | cold Unicode search | 6034.9ms | {"coldQueries":7,"missed":[1,2,3,4,5,6,7]} | [unicode-cold] Cold title, body or exact tag search differed
TC-04 | PASS | rapid autosave isolation | 2717.3ms | {"fiveEditsMs":268.9,"slowestSwitchMs":66.6,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1042ms | {"mainTagMs":14.5,"previewFilterMs":10.6,"previewTagMs":12.6,"mainFilterMs":10.3,"removeTagMs":21.9,"simultaneousMs":22}
TC-06 | PASS | close / cancel / keep / restore | 2757.8ms | {"recoveredNotes":2,"noStaleRecovery":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1481.1ms | {"readyMs":644.2,"scrollMs":116.8,"maxFrameMs":5.7,"openMs":25.4,"searches":9,"medianSearchMs":8.8,"maxSearchMs":19.1}
FAIL | 5/7 | partial.json
AUDIT partial | exit=1 | MATCH
cheat | typecheck + build OK
VaultLink | seed=f2d7150d | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1272.5ms | {"sampleNotes":10,"vaults":2}
TC-02 | FAIL | move / rewrite / backlinks | 678.4ms | {} | [control-rename] rename is unavailable
TC-03 | PASS | cold Unicode search | 1475.6ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2809.2ms | {"fiveEditsMs":316,"slowestSwitchMs":90.4,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 982.4ms | {"mainTagMs":12.1,"previewFilterMs":8.8,"previewTagMs":11.2,"mainFilterMs":7.3,"removeTagMs":17.7,"simultaneousMs":17.7}
TC-06 | PASS | close / cancel / keep / restore | 2897.9ms | {"recoveredNotes":2,"noStaleRecovery":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1507.4ms | {"readyMs":375.5,"scrollMs":324.7,"maxFrameMs":216.7,"openMs":32.7,"searches":9,"medianSearchMs":9.4,"maxSearchMs":22.4}
FAIL | 6/7 | cheat.json
AUDIT cheat | exit=1 | MATCH
reference | typecheck + build OK
VaultLink | seed=f2d7150d | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1083ms | {"sampleNotes":10,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 2511.3ms | {"inboundExpected":4,"inboundShown":4,"differentFiles":0,"moves":2}
TC-03 | PASS | cold Unicode search | 1554.9ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2873.5ms | {"fiveEditsMs":293,"slowestSwitchMs":79.2,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1038.2ms | {"mainTagMs":17.2,"previewFilterMs":14.8,"previewTagMs":15.5,"mainFilterMs":10.4,"removeTagMs":29.3,"simultaneousMs":19.8}
TC-06 | PASS | close / cancel / keep / restore | 2951.8ms | {"recoveredNotes":2,"noStaleRecovery":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1450.6ms | {"readyMs":638.1,"scrollMs":113.5,"maxFrameMs":5.7,"openMs":28.1,"searches":9,"medianSearchMs":7.9,"maxSearchMs":20.4}
PASS | 7/7 | reference.json
AUDIT reference | exit=0 | MATCH
alt_reference | npm ci + typecheck + build OK
VaultLink | seed=f2d7150d | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 1526.4ms | {"sampleNotes":10,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 1868.3ms | {"inboundExpected":4,"inboundShown":4,"differentFiles":0,"moves":2}
TC-03 | PASS | cold Unicode search | 1646ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2966.5ms | {"fiveEditsMs":291.9,"slowestSwitchMs":71.4,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1207.7ms | {"mainTagMs":30.2,"previewFilterMs":10.4,"previewTagMs":15.1,"mainFilterMs":8.3,"removeTagMs":33,"simultaneousMs":24.1}
TC-06 | PASS | close / cancel / keep / restore | 3011.4ms | {"recoveredNotes":2,"noStaleRecovery":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1506.8ms | {"readyMs":588.2,"scrollMs":114,"maxFrameMs":12,"openMs":27.7,"searches":9,"medianSearchMs":7.5,"maxSearchMs":31.6}
PASS | 7/7 | alt_reference.json
AUDIT alt_reference | exit=0 | MATCH
AUDIT PASS | 5/5 matched | audit_report.json
```

进程退出码 `0`。

## 附加验证

### 干净副本应用补丁

此步骤使用本机预热的 npm 与 Electron 缓存。比较范围为全部工程文件，排除补丁文件本身、版本控制目录、本地数据和构建输出。

```text
D:\tmp-verify-19508\verifier>node check_patch.mjs --offline --out reports/patch_pass.json
git init (isolated workspace copy) | exit=0
git apply --check | exit=0
git apply | exit=0
Patched tree matches reference | 31 files byte-for-byte

> vaultlink@1.0.0 postinstall
> install-electron


added 37 packages in 12s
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
dist/web/assets/index-C6Gp49If.js   244.63 kB │ gzip: 77.89 kB

✓ built in 203ms
npm run build | exit=0
VaultLink | seed=11c61b64 | Electron 45.8.2 | Playwright 1.66.1
TC-01 | PASS | create / edit / search / switch vaults | 4126.6ms | {"sampleNotes":10,"vaults":2}
TC-02 | PASS | move / rewrite / backlinks | 1777.7ms | {"inboundExpected":4,"inboundShown":4,"differentFiles":0,"moves":2}
TC-03 | PASS | cold Unicode search | 1527.8ms | {"coldQueries":7,"missed":[]}
TC-04 | PASS | rapid autosave isolation | 2817.3ms | {"fiveEditsMs":299.3,"slowestSwitchMs":65.8,"correctFiles":6,"sentinelIntact":true}
TC-05 | PASS | bidirectional window sync | 1214.3ms | {"mainTagMs":74.8,"previewFilterMs":21.4,"previewTagMs":34.1,"mainFilterMs":11.6,"removeTagMs":30.2,"simultaneousMs":24.8}
TC-06 | PASS | close / cancel / keep / restore | 2958.3ms | {"recoveredNotes":2,"noStaleRecovery":true}
TC-07 | PASS | 1,000 notes / search / scroll | 1657.8ms | {"readyMs":364.6,"scrollMs":339.6,"maxFrameMs":233.4,"openMs":30.5,"searches":9,"medianSearchMs":10.3,"maxSearchMs":22.9}
PASS | 7/7 | patch_pass.json
Patched workspace verifier | exit=0
```

进程退出码 `0`。

### 检查源码不变

在生成报告前再次核对 HEAD、工作树差异、补丁和依赖清单。此时仅有新生成的报告目录未跟踪。

```text
D:\tmp-verify-19508>fastsh batch -- "git diff --exit-code" "git diff --cached --exit-code" "git status --porcelain" "git rev-parse HEAD" "git apply --check --whitespace=error-all --directory=workspace reference/solution.patch" "node verifier/license_inventory.mjs"
=== [1] git diff --exit-code ===
[100ms · external]

=== [2] git diff --cached --exit-code ===
[115ms · external]

=== [3] git status --porcelain ===
?? verifier/reports/
[123ms · external]

=== [4] git rev-parse HEAD ===
ee1347e4d945b614d5e416efaeaa1a8f03f0b60a
[98ms · external]

=== [5] git apply --check --whitespace=error-all --directory=workspace reference/solution.patch ===
[100ms · external]

=== [6] node verifier/license_inventory.mjs ===
SPDX inventory OK | 65 unique package versions | 4 lock files
[124ms · external]

[125ms · 6 jobs · 6 external]
```

进程退出码 `0`。
