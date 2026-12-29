import './license_inventory.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { mutants } from './fixtures/mutations.mjs'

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
let suites = 0
const defects = ['rename-integrity', 'unicode-cold', 'autosave-isolation', 'window-sync', 'close-interception']

function verify(report, expected) {
  suites++
  assert.equal(report.schema, 2)
  assert.deepEqual(report.cleanupErrors, [])
  assert.deepEqual(Object.keys(report.screenshotHashes), report.cases.flatMap(row => row.screenshots))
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
      assert.ok(!screenshots.has(reports + shot), 'Reused screenshot path')
      assert.equal(report.screenshotHashes[shot], createHash('sha256').update(read(reports + shot)).digest('hex'))
      screenshots.add(reports + shot)
    }
    if (row.status !== 'PASS') continue
    const m = row.metrics
    if (row.id === 'TC-01') assert.ok(m.intersection && m.linkedCreateRejected)
    if (row.id === 'TC-02') assert.ok(m.linkedMoveRejected && m.linkedSourceRejected && m.differentFiles === 0)
    if (row.id === 'TC-04') assert.ok(m.correctFiles === 6 && m.layoutChecks >= 7 && m.maxTagBars === 1)
    if (row.id === 'TC-05') assert.ok(m.textAndTagMs < 500 && Math.max(...Object.values(m)) < 500)
    if (row.id === 'TC-06') assert.ok(m.conflictProtected && m.recoveredNotes === 2 && m.maxTagBars === 1)
    if (row.id === 'TC-07') {
      assert.equal(m.frameIntervalsMs.length, 16)
      assert.equal(Math.max(...m.frameIntervalsMs), m.maxFrameMs)
      assert.ok(m.readyMs < 8000 && m.readyMs >= m.firstResultsMs && m.scrollMs < 1500 &&
        m.maxFrameMs < 250 && m.openMs < 750 && m.searches === 9 && m.maxSearchMs < 750)
    }
  }
}
verify(initial, defects)
verify(reference, [])
verify(patched, [])
assert.ok(reference.cases.every(row => row.screenshots.length))
function verifyAudit(set) {
  assert.equal(set.status, 'PASS')
  assert.deepEqual(set.samples.map(row => row.name), ['workspace', 'partial', 'cheat', 'reference', 'alt_reference'])
  for (const [i, row] of set.samples.entries()) {
    assert.equal(row.exit, i < 3 ? 1 : 0)
    assert.equal(row.matched, true)
    assert.equal(row.report.seed, set.seed)
    verify(row.report, [defects, defects.slice(0, 2), ['control-rename'], [], []][i])
  }
}
verifyAudit(audit)
const replay = json('audit_replay')
assert.equal(replay.seed, '5d922633')
verifyAudit(replay)
const mutations = json('mutation_report')
assert.equal(mutations.status, 'PASS')
assert.equal(mutations.seed, 'a1b2c3d4')
assert.equal(mutations.samples.length, mutants.length)
for (const [i, row] of mutations.samples.entries()) {
  const [name, expected] = mutants[i]
  assert.equal(row.name, name)
  assert.equal(row.exit, 1)
  assert.equal(row.matched, true)
  assert.equal(row.report.seed, mutations.seed)
  assert.deepEqual(row.expectedFailures, expected)
  verify(row.report, Object.values(expected))
  for (const test of row.report.cases) assert.equal(test.rule, expected[test.id])
}
for (const [i, seed] of ['1111aaaa', '2222bbbb', '3333cccc', '4444dddd', '5555eeee', '6666ffff'].entries()) {
  const report = json('stability/' + (i < 3 ? 'reference' : 'alt_reference') + '-' + seed)
  assert.equal(report.seed, seed)
  verify(report, [])
}
assert.ok(log.includes('Snapshot stress PASS | publications=2000'))
assert.deepEqual(screenshots, new Set([...files].filter(path => path.startsWith(reports) && path.endsWith('.png'))))
console.log('Evidence OK | ' + suites + ' suites | ' + suites * 7 + ' case results | ' +
  launches + ' Electron launches | ' + screenshots.size + ' screenshot hashes')
