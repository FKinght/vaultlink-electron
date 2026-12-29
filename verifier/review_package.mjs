import './license_inventory.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true })
const files = new Set(git('ls-files', '-z').split('\0').filter(Boolean))
const read = name => readFileSync(join(root, name))
const text = name => read(name).toString('utf8')
const reports = 'verifier/reports/'

assert.ok(files.has('task/TASK_SPEC.md') && files.has('reference/solution.patch'))
for (const path of files) {
  assert.ok(!/(^|\/)(node_modules|dist|\.local|\.vaultlink[^/]*|\.env[^/]*)(\/|$)/.test(path),
    'Unexpected local artifact: ' + path)
  const content = read(path)
  if (path.endsWith('.png')) {
    assert.ok(content.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')), 'Invalid PNG header')
    assert.ok(content.readUInt32BE(16) >= 390 && content.readUInt32BE(20) >= 480, 'Screenshot too small')
    assert.equal(content.toString('ascii', content.length - 8, content.length - 4), 'IEND')
    continue
  }
  const body = path + '\n' + new TextDecoder('utf-8', { fatal: true }).decode(content)
  const patterns = [
    /[a-z]:[\\/]+users[\\/]/i,
    /(?:^|[^\w])[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i,
    new RegExp(['cp', 'h_'].join(''), 'i'),
    /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/,
    /(?:gh[pousr]_|github_pat_)[a-zA-Z0-9_]{20,}/,
  ]
  assert.ok(!patterns.some(p => p.test(body)), 'Review potential private material in ' + path)
}
assert.doesNotMatch(text('task/TASK_SPEC.md'), /\.tsx?\b|solution\.patch|alt_reference|ipcMain|ipcRenderer|contextBridge/)
git('apply', '--check', '--whitespace=error-all', '--directory=workspace', 'reference/solution.patch')
console.log('Source checks OK | ' + files.size + ' tracked files | privacy patterns clear | git apply --check OK')
if (process.argv.includes('--source-only')) process.exit(0)

const log = text('verifier/VERIFICATION_REPORT.md')
const json = name => JSON.parse(text(reports + name + '.json'))
const initial = json('workspace_fail')
const reference = json('reference_pass')
const patched = json('patch_pass')
const audit = json('audit_report')
const screenshots = new Set()
let launches = 0
const defects = ['rename-integrity', 'unicode-cold', 'autosave-isolation', 'window-sync', 'close-interception']

function verify(report, expected) {
  assert.ok(log.includes('seed=' + report.seed), 'Report seed absent from transcript')
  assert.equal(report.status, expected.length ? 'FAIL' : 'PASS')
  assert.equal(report.passed, 7 - expected.length)
  assert.deepEqual(report.cases.map(row => row.id), ['TC-01', 'TC-02', 'TC-03', 'TC-04', 'TC-05', 'TC-06', 'TC-07'])
  assert.deepEqual(report.cases.filter(row => row.status !== 'PASS').map(row => row.rule), expected)
  for (const row of report.cases) {
    assert.ok(['PASS', 'FAIL'].includes(row.status))
    assert.ok(row.launches > 0)
    launches += row.launches
    assert.deepEqual(row.events, { consoleErrors: 0, pageErrors: 0, externalRequests: 0, crashes: 0 })
    assert.ok(log.includes([row.id, row.status, row.label, row.durationMs + 'ms', JSON.stringify(row.metrics)].join(' | ')),
      'JSON timing or result not found in raw transcript for ' + row.id)
    for (const shot of row.screenshots) {
      assert.ok(files.has(reports + shot))
      screenshots.add(reports + shot)
    }
  }
}
verify(initial, defects)
verify(reference, [])
verify(patched, [])
assert.ok(reference.cases.every(row => row.screenshots.length))
assert.equal(audit.status, 'PASS')
assert.deepEqual(audit.samples.map(row => row.name), ['workspace', 'partial', 'cheat', 'reference', 'alt_reference'])
for (const [i, row] of audit.samples.entries()) {
  assert.equal(row.exit, i < 3 ? 1 : 0)
  assert.equal(row.matched, true)
  assert.equal(row.report.seed, audit.seed)
  verify(row.report, [defects, defects.slice(0, 2), ['control-rename'], [], []][i])
}
assert.deepEqual(screenshots, new Set([...files].filter(path => path.startsWith(reports) && path.endsWith('.png'))))
console.log('Evidence OK | 8 suites | 56 case results | ' + launches + ' Electron launches | ' + screenshots.size + ' screenshots')
