import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

const base = resolve(import.meta.dirname, '..')
const projects = ['workspace', 'reference', 'verifier/alt_reference', 'verifier']
const inventory = new Map()
const locks = projects.map(dir => readFileSync(join(base, dir, 'package-lock.json'), 'utf8'))
assert.equal(locks[0], locks[1], 'App lock files differ')
assert.equal(locks[0], locks[2], 'Alternate lock file differs')
for (const [i, source] of locks.entries()) {
  const lock = JSON.parse(source)
  assert.equal(lock.lockfileVersion, 3)
  const manifest = JSON.parse(readFileSync(join(base, projects[i], 'package.json'), 'utf8'))
  for (const field of ['dependencies', 'devDependencies']) {
    assert.deepEqual(lock.packages[''][field], manifest[field])
    for (const [name, version] of Object.entries(manifest[field] ?? {})) {
      assert.equal(lock.packages['node_modules/' + name].version, version)
    }
  }
  for (const [path, pkg] of Object.entries(lock.packages)) {
    if (!path) continue
    const name = pkg.name ?? path.split('node_modules/').at(-1)
    const key = name + '@' + pkg.version
    assert.ok(pkg.license && pkg.integrity && pkg.resolved.startsWith('https://registry.npmjs.org/'), key)
    const row = inventory.get(key) ?? { name, version: pkg.version, license: pkg.license, uses: new Set() }
    assert.equal(row.license, pkg.license)
    row.uses.add(i === 3 ? 'V' : 'A')
    inventory.set(key, row)
  }
}
const document = [
  '# 第三方依赖清单',
  '',
  '下表从四个 npm v3 锁文件逐项读取，按包名与版本去重，共 ' + inventory.size + ' 项。包含直接、传递、开发以及其他操作系统的可选依赖。锁文件另含下载地址和完整性校验值。',
  '',
  'A 表示三个桌面工程（`workspace`、`reference`、`verifier/alt_reference`），三份锁文件逐字节相同。V 表示独立验收器（`verifier`）。根包为本题原创内容，适用 [MIT](LICENSE)。',
  '',
  '| npm 包 | 精确版本 | SPDX | 使用方 |',
  '|---|---|---|---|',
  ...[...inventory.keys()].sort().map(key => {
    const { name, version, license, uses } = inventory.get(key)
    return '| `' + name + '` | ' + version + ' | ' + license + ' | ' + [...uses].join('、') + ' |'
  }),
  '',
  '## 随包许可与再分发',
  '',
  '- SPDX 列按锁文件的 license 字段记录。`lucide-react` 主许可为 ISC，其中源于 Feather 的部分图标另附 MIT 条款，详见安装包的 `LICENSE`。界面中的 V 形标记为本项目原创。',
  '- Electron 运行时随附独立的组件声明。分发安装后的二进制或构建产物时，应一并保留上游版权、许可与第三方声明，包括 Electron 发行包里的 Chromium 许可清单。',
  '- 本仓库不附 npm 包、Electron 二进制或构建产物。系统字体由本机提供。上游依赖保留各自许可，未被本项目重新授权。',
  '',
  '在仓库根目录运行 `node verifier/license_inventory.mjs` 校验清单，更新依赖后加 `--write` 重新生成。',
  '',
].join('\n')
const file = join(base, 'LICENSES.md')
if (process.argv.includes('--write')) writeFileSync(file, document)
else assert.equal(readFileSync(file, 'utf8'), document, 'License inventory is out of date')
console.log('SPDX inventory OK | ' + inventory.size + ' unique package versions | 4 lock files')
