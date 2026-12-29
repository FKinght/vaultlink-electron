import { randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, unlinkSync, writeFileSync,
} from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { isDeepStrictEqual, parseArgs } from 'node:util'
import { diagnostic, removeScratch } from './lifecycle.mjs'
import { mutants } from './fixtures/mutations.mjs'
import { negativeVariant } from './fixtures/negative_variants.mjs'

const here = import.meta.dirname
const { values } = parseArgs({ options: { out: { type: 'string' }, seed: { type: 'string' }, mutations: { type: 'boolean' } } })
const out = resolve(values.out ?? join(here, 'reports', values.mutations ? 'mutation_report.json' : 'audit_report.json'))
const seed = values.seed ?? randomBytes(4).toString('hex')
if (!/^[0-9a-f]{8}$/.test(seed)) throw new Error('Expected 8 lowercase hex digits for --seed')
const workspace = resolve(here, '../workspace')
const reference = resolve(here, '../reference')
const alt = join(here, 'alt_reference')
const base = join(here, '.local')
mkdirSync(base, { recursive: true })
const scratch = mkdtempSync(join(realpathSync(base), 'audit-'))
const rules = {
  'TC-02': 'rename-integrity', 'TC-03': 'unicode-cold', 'TC-04': 'autosave-isolation',
  'TC-05': 'window-sync', 'TC-06': 'close-interception',
}
const plan = values.mutations ? mutants.map(([id, failures]) => [id, join(scratch, id), failures]) : [
  ['workspace', workspace, rules],
  ['partial', join(scratch, 'partial'), { 'TC-02': rules['TC-02'], 'TC-03': rules['TC-03'] }],
  ['cheat', join(scratch, 'cheat'), { 'TC-02': 'control-rename' }],
  ['reference', reference, {}],
  ['alt_reference', alt, {}],
]
const audit = { schema: 1, seed, started: new Date().toISOString(), samples: [], status: 'ERROR' }
const windows = process.platform === 'win32'

function npm(cwd, ...args) {
  const result = spawnSync(windows ? process.env.ComSpec ?? 'cmd.exe' : 'npm',
    windows ? ['/d', '/c', 'npm', ...args] : args, {
      cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', timeout: 300000, windowsHide: true,
    })
  if (result.status !== 0) {
    if (process.env.VAULTLINK_DEBUG === '1') console.error(result.stdout, result.stderr, result.error)
    throw new Error('npm ' + args.join(' ') + ' failed in ' + basename(cwd))
  }
}

function examine(name, path, expectedFailures) {
  const variant = dirname(path) === scratch
  if (variant) negativeVariant(name, path, reference, workspace)
  const install = !existsSync(join(path, 'node_modules/electron/path.txt'))
  if (install) npm(path, 'ci')
  npm(path, 'run', 'typecheck')
  npm(path, 'run', 'build')
  console.log(name + ' | ' + (install ? 'npm ci + ' : '') + 'typecheck + build OK')
  const resultFile = join(scratch, name + '.json')
  const result = spawnSync(process.execPath, [
    join(here, 'run_verifier.mjs'), '--app', path, '--out', resultFile, '--seed', seed, '--no-shots',
  ], { cwd: here, stdio: ['ignore', 'inherit', 'inherit'], timeout: 240000, windowsHide: true })
  if (result.error || result.signal || !existsSync(resultFile)) throw new Error('Verifier did not finish for ' + name)
  const report = JSON.parse(readFileSync(resultFile, 'utf8'))
  const expectedExit = Object.keys(expectedFailures).length ? 1 : 0
  const checks = Array.from({ length: 7 }, (_, i) => {
    const id = 'TC-0' + (i + 1)
    const row = report.cases[i]
    const expected = expectedFailures[id] ?? 'PASS'
    return row?.id === id && row.launches > 0 &&
      (expected === 'PASS' ? row.status === 'PASS' : row.status === 'FAIL' && row.rule === expected) &&
      Object.values(row.events).every(n => n === 0)
  })
  const matched = report.cleanupErrors?.length === 0 && report.seed === seed && report.cases.length === 7 && checks.every(Boolean) &&
    result.status === expectedExit && report.status === (expectedExit === 0 ? 'PASS' : 'FAIL') &&
    report.passed === 7 - Object.keys(expectedFailures).length
  audit.samples.push({
    name, expectedFailures, expectedExit, exit: result.status, matched,
    typecheck: 0, build: 0, report,
  })
  console.log('AUDIT ' + name + ' | exit=' + result.status + ' | ' + (matched ? 'MATCH' : 'MISMATCH'))
}

console.log((values.mutations ? 'Mutation audit' : 'Five-app audit') + ' | seed=' + seed)
try {
  for (const [name, path, expected] of plan) {
    if (dirname(path) === scratch && !existsSync(join(reference, 'node_modules/electron/path.txt'))) npm(reference, 'ci')
    examine(name, path, expected)
  }
  const names = audit.samples.filter(s => s.exit === 0).map(s => s.name)
  if (audit.samples.some(s => s.report.status === 'ERROR' || ![0, 1].includes(s.exit))) {
    audit.status = 'ERROR'
  } else {
    audit.status = audit.samples.length === plan.length && audit.samples.every(s => s.matched) &&
      isDeepStrictEqual(names, values.mutations ? [] : ['reference', 'alt_reference']) ? 'PASS' : 'FAIL'
  }
} catch (error) {
  if (process.env.VAULTLINK_DEBUG === '1') console.error(error)
  audit.failure = 'Cannot complete installation, build or execution for sample ' + (audit.samples.length + 1)
  console.error(audit.failure + '. Set VAULTLINK_DEBUG=1 for local diagnostics.')
} finally {
  try {
    for (const [, path] of plan) {
      if (dirname(path) !== scratch) continue
      const link = join(path, 'node_modules')
      if (lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) unlinkSync(link)
    }
    await removeScratch(base, scratch, 'audit-')
  } catch (error) {
    audit.cleanupError = diagnostic(error)
    console.error('Audit cleanup failure | ' + audit.cleanupError)
    audit.status = 'ERROR'
  }
  audit.finished = new Date().toISOString()
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, JSON.stringify(audit, null, 2) + '\n')
}
console.log('AUDIT ' + audit.status + ' | ' + audit.samples.filter(s => s.matched).length + '/' + plan.length + ' matched | ' + basename(out))
process.exitCode = audit.status === 'PASS' ? 0 : audit.status === 'FAIL' ? 1 : 2
