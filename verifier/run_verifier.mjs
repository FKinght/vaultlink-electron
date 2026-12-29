import { _electron } from 'playwright'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { setTimeout as delay } from 'node:timers/promises'
import { cases } from './cases.mjs'
import { by, check, elapsed, Rejected } from './support.mjs'

const { values } = parseArgs({ options: {
  app: { type: 'string' }, out: { type: 'string' },
  seed: { type: 'string' }, 'no-shots': { type: 'boolean', default: false },
} })
if (!values.app || !values.out) throw new Error('Usage: node run_verifier.mjs --app <built-app> --out <report.json> [--seed <8 hex digits>] [--no-shots]')
const seed = values.seed ?? randomBytes(4).toString('hex')
if (!/^[0-9a-f]{8}$/.test(seed)) throw new Error('Expected 8 lowercase hex digits for --seed')
const target = resolve(values.app)
const out = resolve(values.out)
const shots = join(dirname(out), 'screenshots')
const executableRoot = join(target, 'node_modules', 'electron')
const executablePath = join(executableRoot, 'dist', readFileSync(join(executableRoot, 'path.txt'), 'utf8').trim())
if (!existsSync(executablePath)) throw new Error('Run npm ci in the app before verification.')
const version = readFileSync(join(executableRoot, 'dist', 'version'), 'utf8').trim()
const base = join(import.meta.dirname, '.local')
mkdirSync(base, { recursive: true })
const run = mkdtempSync(join(realpathSync(base), 'run-'))
mkdirSync(dirname(out), { recursive: true })
const report = {
  schema: 1, seed, started: new Date().toISOString(),
  runtime: { node: process.version, platform: process.platform, arch: process.arch, electron: version,
    playwright: JSON.parse(readFileSync(join(import.meta.dirname, 'node_modules/playwright/package.json'))).version },
  cases: [], passed: 0, status: 'ERROR',
}

function environment(profile) {
  const env = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (/^(SystemRoot|windir|ComSpec|PATH|PATHEXT|SystemDrive|ProgramData|ProgramFiles.*|CommonProgramFiles.*|NUMBER_OF_PROCESSORS|PROCESSOR_ARCHITECTURE|DISPLAY|XAUTHORITY|XDG_RUNTIME_DIR|WAYLAND_DISPLAY|LANG|LC_ALL)$/i.test(key)) {
      env[key] = value
    }
  }
  const local = join(profile, 'runtime')
  mkdirSync(local, { recursive: true })
  for (const key of ['HOME', 'USERPROFILE', 'TEMP', 'TMP', 'TMPDIR', 'APPDATA', 'LOCALAPPDATA']) env[key] = local
  env.VAULTLINK_USER_DATA = profile
  return env
}

async function one({ id, label, exercise }) {
  const profile = join(run, id)
  const root = join(profile, 'vault')
  const metrics = {}
  const screenshots = []
  const events = { consoleErrors: 0, pageErrors: 0, externalRequests: 0, crashes: 0 }
  const observed = new WeakSet()
  const start = performance.now()
  let current
  let launches = 0

  function observe(page) {
    if (observed.has(page)) return
    observed.add(page)
    page.setDefaultTimeout(3200)
    page.on('crash', () => { events.crashes++ })
    page.on('websocket', ws => { if (/^wss?:/i.test(ws.url())) events.externalRequests++ })
  }

  async function stop() {
    if (!current) return
    const { app, child, ended } = current
    current = undefined
    if (ended || child.exitCode !== null || child.signalCode) return
    const closed = app.close().then(() => true, () => false)
    const ok = await Promise.race([closed, delay(4000, false, { ref: false })])
    if (!ok && child.exitCode === null) {
      child.kill()
      throw new Error('Application failed to terminate cleanly')
    }
  }

  async function launch() {
    await stop()
    const app = await _electron.launch({
      executablePath, args: [target], cwd: target, env: environment(profile), timeout: 15000,
    })
    const handle = { app, child: app.process(), ended: false }
    current = handle
    app.once('close', () => { handle.ended = true })
    launches++
    const browser = app.context()
    browser.on('console', msg => { if (msg.type() === 'error') events.consoleErrors++ })
    browser.on('weberror', () => { events.pageErrors++ })
    browser.on('request', request => { if (/^https?:/i.test(request.url())) events.externalRequests++ })
    app.on('console', msg => { if (msg.type() === 'error') events.consoleErrors++ })
    app.on('window', observe)
    const page = await app.firstWindow({ timeout: 12000 })
    observe(page)
    await by(page, 'main').waitFor({ state: 'visible', timeout: 12000 })
    return { page, app }
  }

  async function shot(page, name) {
    if (values['no-shots']) return
    const filename = basename(out, '.json') + '-' + id + '-' + name + '.png'
    mkdirSync(shots, { recursive: true })
    await page.screenshot({ path: join(shots, filename), animations: 'disabled', caret: 'hide', timeout: 4000 })
    screenshots.push('screenshots/' + filename)
  }

  let problem
  try {
    await exercise({ profile, root, seed, launch, shot, metrics })
  } catch (error) { problem = error }
  try { await stop() } catch (error) { problem = error }
  const faults = Object.values(events).reduce((sum, n) => sum + n, 0)
  if (faults) problem = new Rejected('runtime', 'Unexpected errors, crashes or external requests')
  const status = !problem ? 'PASS' : problem instanceof Rejected ? 'FAIL' : 'ERROR'
  const row = { id, label, status, launches, durationMs: elapsed(start), metrics, events, screenshots }
  if (problem) {
    // A Playwright stack can disclose an absolute profile path. Only contracted
    // assertion messages belong in portable evidence.
    row.rule = problem.rule ?? 'infrastructure'
    row.reason = problem instanceof Rejected ? problem.message : 'Unclassified ' + problem.name + ' during verification'
    if (process.env.VAULTLINK_DEBUG === '1') console.error(problem.stack)
  }
  report.cases.push(row)
  if (status === 'PASS') report.passed++
  console.log([id, status, label, row.durationMs + 'ms', JSON.stringify(metrics),
    row.rule && '[' + row.rule + '] ' + row.reason].filter(Boolean).join(' | '))
}

console.log('VaultLink | seed=' + seed + ' | Electron ' + version + ' | Playwright ' + report.runtime.playwright)
try {
  for (const test of cases) await one(test)
  check(report.cases.length === 7, 'coverage', 'Missing test')
  report.status = report.cases.some(row => row.status === 'ERROR') ? 'ERROR' : report.passed === 7 ? 'PASS' : 'FAIL'
} finally {
  report.finished = new Date().toISOString()
  writeFileSync(out, JSON.stringify(report, null, 2) + '\n')
  if (dirname(realpathSync(run)) !== realpathSync(base) || !basename(run).startsWith('run-')) {
    throw new Error('Refusing to clean an unexpected directory')
  }
  rmSync(run, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(report.status + ' | ' + report.passed + '/7 | ' + basename(out))
process.exitCode = report.status === 'PASS' ? 0 : report.status === 'FAIL' ? 1 : 2
