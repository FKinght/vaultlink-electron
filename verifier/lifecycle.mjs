import { execFile } from 'node:child_process'
import { lstat, realpath, rm } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'

const execute = promisify(execFile)

export function own(app) {
  const child = app.process()
  const exited = new Promise(resolve => {
    if (child.exitCode !== null || child.signalCode) resolve(true)
    else child.once('exit', () => resolve(true))
  })
  return { app, child, exited }
}

function within(promise, milliseconds) {
  return Promise.race([
    promise.then(() => true, () => false),
    delay(milliseconds, false, { ref: false }),
  ])
}

async function forceTree(child) {
  const pid = child.pid
  if (child.exitCode !== null || child.signalCode) return
  if (!Number.isSafeInteger(pid) || pid <= 1 || pid === process.pid) throw new Error('Invalid test PID')
  if (process.platform === 'win32') {
    const kill = join(process.env.SystemRoot, 'System32', 'taskkill.exe')
    await execute(kill, ['/PID', String(pid), '/T', '/F'], { timeout: 5000, windowsHide: true })
  } else {
    // A negative PID is safe only if this launch heads its own process group.
    const group = await execute('ps', ['-o', 'pgid=', '-p', String(pid)], { timeout: 1500 })
    if (child.exitCode !== null || child.signalCode) return
    if (Number(group.stdout.trim()) === pid) process.kill(-pid, 'SIGKILL')
    else child.kill('SIGKILL')
  }
}

// Only after the case has failed may cleanup bypass its unsaved-change dialog.
// Normal cold starts must still complete a graceful close.
export async function stopOwned(handle, failed) {
  const { app, child, exited } = handle
  if (child.exitCode !== null || child.signalCode) return
  if (failed) {
    // Destroy only native windows owned by our Electron launch. This leaves
    // Chromium a chance to release files and shut down its subprocesses.
    const destroy = async () => {
      for (const page of app.windows()) {
        if (page.isClosed()) continue
        const native = await app.browserWindow(page)
        try { await native.evaluate(win => win.destroy()) }
        finally { await native.dispose().catch(() => {}) }
      }
    }
    await within(destroy(), 700)
    if (await within(exited, 1000)) return
  } else {
    const closed = await within(Promise.all([app.close(), exited]), 4000)
    if (closed || await within(exited, 150)) return
  }
  try {
    await forceTree(child)
  } catch (error) {
    if (!await within(exited, 500)) throw error
  }
  if (!await within(exited, 3500)) throw new Error('Test process did not exit')
  if (!failed) throw new Error('Graceful shutdown timed out')
}

export async function removeScratch(base, path, prefix) {
  const parent = await realpath(base)
  const full = await realpath(path)
  if (dirname(full) !== parent || !basename(full).startsWith(prefix) || (await lstat(path)).isSymbolicLink()) {
    throw new Error('Refusing to clean outside the test directory')
  }
  for (const ms of [0, 50, 100, 200, 350, 600, 1000, 1600, 2000]) {
    if (ms) await delay(ms)
    try {
      await rm(full, { recursive: true, force: true })
      return
    } catch (error) {
      if (!['EPERM', 'EBUSY', 'ENOTEMPTY', 'EACCES'].includes(error.code) || ms === 2000) throw error
    }
  }
}

export function diagnostic(error) {
  const name = ['TypeError', 'RangeError', 'TimeoutError', 'SyntaxError'].includes(error?.name)
    ? error.name : 'Error'
  const code = /^E[A-Z]{2,18}$/.test(error?.code) ? ' (' + error.code + ')' : ''
  return name + code
}
