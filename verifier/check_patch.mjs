import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { diagnostic, removeScratch } from './lifecycle.mjs'

const here = import.meta.dirname
const base = join(here, '.local')
const { values } = parseArgs({ options: {
  out: { type: 'string' }, seed: { type: 'string' }, offline: { type: 'boolean' },
} })
const out = resolve(values.out ?? join(here, 'reports/patch_pass.json'))
const initial = resolve(here, '../workspace')
const reference = resolve(here, '../reference')
const patch = join(reference, 'solution.patch')
const ignored = new Set(['.git', 'dist', 'node_modules', '.local', '.vaultlink', '.vaultlink-bench'])
mkdirSync(base, { recursive: true })
const copy = mkdtempSync(join(realpathSync(base), 'patched-'))

function run(command, args, label) {
  const npmOnWindows = command === 'npm' && process.platform === 'win32'
  const result = spawnSync(npmOnWindows ? process.env.ComSpec ?? 'cmd.exe' : command,
    npmOnWindows ? ['/d', '/c', 'npm', ...args] : args, {
      cwd: copy, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true, timeout: 300000,
    })
  if (result.error) throw result.error
  assert.equal(result.status, 0, label + ' failed')
  console.log(label + ' | exit=0')
}

function manifest(root, prefix = '') {
  const paths = []
  for (const entry of readdirSync(join(root, prefix), { withFileTypes: true })) {
    if (!prefix && (ignored.has(entry.name) || (root === reference && entry.name === 'solution.patch'))) continue
    const file = prefix + entry.name
    if (entry.isDirectory()) paths.push(...manifest(root, file + '/'))
    else {
      assert.ok(entry.isFile(), 'Non-regular entry in clean copy')
      paths.push(file)
    }
  }
  return paths.sort()
}

try {
  const files = manifest(initial)
  for (const path of files) cpSync(join(initial, path), join(copy, path))
  run('git', ['init', '--quiet', '-b', 'patch-check'], 'git init (isolated workspace copy)')
  const apply = ['-c', 'core.autocrlf=false', 'apply', '--whitespace=error-all']
  run('git', [...apply, '--check', patch], 'git apply --check')
  run('git', [...apply, patch], 'git apply')
  const expected = manifest(reference)
  assert.deepEqual(manifest(copy), expected)
  for (const path of expected) {
    assert.ok(readFileSync(join(copy, path)).equals(readFileSync(join(reference, path))), 'Byte mismatch for ' + path)
  }
  console.log('Patched tree matches reference | ' + expected.length + ' files byte-for-byte')
  const install = values.offline ? ['ci', '--offline'] : ['ci']
  run('npm', install, 'npm ' + install.join(' '))
  run('npm', ['run', 'typecheck'], 'npm run typecheck')
  run('npm', ['run', 'build'], 'npm run build')
  const args = [join(here, 'run_verifier.mjs'), '--app', copy, '--out', out, '--no-shots']
  if (values.seed) args.push('--seed', values.seed)
  run(process.execPath, args, 'Patched workspace verifier')
  const result = JSON.parse(readFileSync(out, 'utf8'))
  assert.equal(result.status, 'PASS')
  assert.equal(result.passed, 7)
} catch (error) {
  if (process.env.VAULTLINK_DEBUG === '1') console.error(error)
  console.error('Patch, build or verification failed | ' + diagnostic(error))
  process.exitCode = error.code === 'ERR_ASSERTION' && error.actual === 1 ? 1 : 2
} finally {
  try {
    await removeScratch(base, copy, 'patched-')
  } catch (error) {
    console.error('Patch cleanup failure | ' + diagnostic(error))
    process.exitCode = 2
  }
}
