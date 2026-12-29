// Exercise the verifier's file oracle while an independent writer publishes
// new generations of the same note. No application code is imported.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setImmediate as tick, setTimeout as delay } from 'node:timers/promises'
import { isMainThread, Worker, workerData } from 'node:worker_threads'
import { disk } from './fixtures/vaults.mjs'
import { removeScratch } from './lifecycle.mjs'

const rounds = 2000
const filename = 'active.md'
const tmp = '.swap.tmp'
const generation = i => 'revision-' + i + '\n' + '潮汐'.repeat(40) + '\n'

if (!isMainThread) {
  const source = join(workerData, tmp)
  const target = join(workerData, filename)
  for (let i = 1; i <= rounds; i++) {
    writeFileSync(source, generation(i), { flag: 'wx' })
    for (let attempt = 0; ; attempt++) {
      try {
        renameSync(source, target)
        break
      } catch (error) {
        if (attempt >= 5 || !['EPERM', 'EBUSY'].includes(error.code)) throw error
        await delay(4 * 2 ** attempt)
      }
    }
  }
} else {
  const base = join(import.meta.dirname, '.local')
  mkdirSync(base, { recursive: true })
  const root = mkdtempSync(join(realpathSync(base), 'snapshot-'))
  let worker
  try {
    writeFileSync(join(root, filename), generation(0))
    worker = new Worker(new URL(import.meta.url), { workerData: root })
    let done = false
    let problem
    worker.on('error', error => { problem = error })
    worker.on('exit', code => {
      if (code) problem ??= new Error('Writer exited with code ' + code)
      done = true
    })
    let reads = 0
    let observedTemps = 0
    while (!done) {
      const state = await disk(root)
      const note = state[filename]
      const index = Number(/^revision-(\d+)\n/.exec(note)?.[1])
      assert.ok(index >= 0 && index <= rounds && note === generation(index), 'Partial note observed')
      if (Object.hasOwn(state, tmp)) observedTemps++
      reads++
      await tick()
    }
    if (problem) throw problem
    assert.deepEqual(await disk(root), { [filename]: generation(rounds) })
    writeFileSync(join(root, tmp), 'abandoned', { flag: 'wx' })
    assert.ok(Object.hasOwn(await disk(root), tmp), 'Leftover temporary file went unnoticed')
    await assert.rejects(disk(join(root, 'absent')), { code: 'ENOENT' })
    console.log('Snapshot stress PASS | publications=' + rounds + ' | scans=' + reads +
      ' | temporary names seen=' + observedTemps + ' | complete notes | leftover detected | persistent ENOENT surfaced')
  } finally {
    await worker?.terminate()
    await removeScratch(base, root, 'snapshot-')
  }
}
