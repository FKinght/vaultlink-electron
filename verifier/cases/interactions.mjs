import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { disk, fileMap, seedFiles } from '../fixtures/vaults.mjs'
import { by, check, editing, editorLayout, elapsed, exitWith, item, requestClose, same, select, text, until } from '../support.mjs'

export async function autosave({ root, launch, seed, metrics, shot }) {
  const names = Array.from({ length: 5 }, (_, i) => 'Switch/Page-' + (i + 1) + '-' + seed)
  const untouched = 'Switch/Untouched'
  const initial = Object.fromEntries([...names, untouched].map(id => [id, 'Original ' + id + '\n']))
  const expected = { ...initial }
  seedFiles(root, initial)
  const { page } = await launch()
  await select(page, names[0])
  await editing(page)
  await editorLayout(page, metrics)
  const start = performance.now()
  const switches = []
  for (const [i, id] of names.entries()) {
    const field = by(page, 'editor')
    check(await field.inputValue() === initial[id], 'switch-open', 'New selection displayed another buffer')
    const text = 'Revision ' + i + ' · ' + seed + ' 🐋\n#sheet' + i
    const lap = performance.now()
    await field.fill('Discard this version ' + i)
    await field.fill(text)
    await field.pressSequentially('ABC')
    expected[id] = text + 'ABC'
    await select(page, names[i + 1] ?? untouched)
    switches.push(elapsed(lap))
    await editorLayout(page, metrics)
  }
  metrics.fiveEditsMs = elapsed(start)
  metrics.slowestSwitchMs = Math.max(...switches)
  check(metrics.slowestSwitchMs < 1000, 'switch-speed', 'Test host could not switch within the debounce interval')
  // A stable disk image matters: an early correct write can still be undone
  // by stale timers, so observe beyond the full autosave interval.
  await delay(1350)
  await until(async () => same(await disk(root), fileMap(expected)), 1600)
  const actual = await disk(root)
  metrics.correctFiles = Object.entries(fileMap(expected)).filter(([key, value]) => actual[key] === value).length
  metrics.sentinelIntact = actual[untouched + '.md'] === initial[untouched]
  check(same(actual, fileMap(expected)), 'autosave-isolation', 'Saved documents or untouched sentinel differ')
  await select(page, names[2])
  await editorLayout(page, metrics)
  check(await by(page, 'editor').inputValue() === expected[names[2]], 'autosave-buffer', 'Returning to a note showed stale text')
  await shot(page, 'autosave')
  const { page: cold } = await launch()
  await select(cold, names[4])
  check(await (await editing(cold)).inputValue() === expected[names[4]] && same(await disk(root), actual),
    'autosave-cold', 'Restart changed or lost one of the five edits')
}

async function beginTag(page, tag) {
  await by(page, 'add-tag').click()
  await by(page, 'tag-input').fill(tag)
}

async function sync(metrics, key, operation, observed) {
  const start = performance.now()
  await operation()
  const ready = await until(observed, Math.max(0, 500 - elapsed(start)))
  metrics[key] = elapsed(start)
  check(ready && metrics[key] < 500, 'window-sync', key + ' did not converge in under 500 ms')
}

export async function windows({ root, launch, seed, metrics, shot }) {
  const id = 'Bay/Lighthouse'
  const a = '潮声' + seed
  const b = 'wind' + seed
  seedFiles(root, {
    [id]: '#north #field\n\n暮色落下时，从栈桥望向北岬。海面上最后一束光恰好落在礁石与浅滩之间。\n\n' +
      '## 灯塔值守记录\n\n- 检查临水一侧的潮位标记\n- 从 [[Bay/Pier|栈桥]] 观察灯光位置\n\n' +
      '> 与下一班交换笔记前，再确认一次水线。\n',
    'Bay/Pier': 'Pier #north\n', 'Delta/Tower': 'Tower #field\n',
  })
  const { page, app } = await launch()
  await select(page, id)
  const opening = app.waitForEvent('window', { timeout: 4000 })
  await by(page, 'preview').click()
  const other = await opening
  await by(other, 'inspector').waitFor()
  check(other !== page && await text(other, 'current-path') === id,
    'preview', 'The new window is not following the selected note')
  const both = predicate => Promise.all([page, other].map(predicate)).then(v => v.every(Boolean))
  const sharedTag = (tag, present = true) => both(async p => (await item(p, 'tag', tag).isVisible()) === present)
  const sharedFilter = (value, count) => both(async p =>
    await by(p, 'filter').inputValue() === value && Number(await text(p, 'result-count')) === count)
  await beginTag(page, a)
  await sync(metrics, 'mainTagMs', () => by(page, 'tag-input').press('Enter'), () => sharedTag(a))
  await sync(metrics, 'previewFilterMs', () => by(other, 'filter').selectOption(a), () => sharedFilter(a, 1))
  check(await item(page, 'result', id).isVisible(), 'filter-selection', 'Filtered list contains the wrong note')
  await beginTag(other, b)
  await sync(metrics, 'previewTagMs', () => by(other, 'tag-input').press('Enter'), () => sharedTag(b))
  await sync(metrics, 'mainFilterMs', () => by(page, 'filter').selectOption('north'), () => sharedFilter('north', 2))
  await shot(page, 'shared')
  await shot(other, 'inspector')
  await sync(metrics, 'removeTagMs', () => item(other, 'tag', a).getByRole('button').click(), () => sharedTag(a, false))
  // Both windows edit metadata while the editor also owns an unsaved body.
  const field = await editing(page)
  const marker = '同步记录 ' + seed
  await field.fill(await field.inputValue() + '\n' + marker)
  await Promise.all([beginTag(page, '涌浪'), beginTag(other, '观测')])
  await sync(metrics, 'simultaneousMs', () => Promise.all([page, other].map(p => by(p, 'tag-input').press('Enter'))),
    async () => await sharedTag('涌浪') && await sharedTag('观测'))
  const saved = readFileSync(join(root, id + '.md'), 'utf8')
  check(saved.includes(marker) && saved.includes('#涌浪') && saved.includes('#观测') &&
    saved.includes('#' + b) && !saved.includes('#' + a) && saved.includes('#north #field'),
    'tag-persistence', 'Tag changes did not reach Markdown')
  const concurrent = '夜航' + seed
  const identifier = '观测编号 ' + seed
  await beginTag(other, concurrent)
  await field.press('Control+Home')
  await sync(metrics, 'textAndTagMs', () => Promise.all([
    by(other, 'tag-input').press('Enter'), page.keyboard.insertText(' ' + identifier + ' '),
  ]), async () => await sharedTag(concurrent) &&
    (await field.inputValue()).includes(identifier) && (await text(other, 'reading')).includes(identifier))
  await by(page, 'save').click()
  const merged = await field.inputValue()
  check(merged.includes(marker) && merged.includes('#' + concurrent) &&
    await until(async () => (await disk(root))[id + '.md'] === merged, 850),
  'concurrent-persistence', 'A simultaneous body or preview change was lost')
  await select(page, 'Bay/Pier')
  check(await until(async () => await text(other, 'current-path') === 'Bay/Pier', 500),
    'preview-selection', 'Preview did not follow the next note')
  await requestClose(app, other)
  check(await until(() => other.isClosed()) && !page.isClosed(), 'preview-close', 'Closing the preview ended the editor')
}

async function intercept(app, page) {
  await requestClose(app, page)
  const visible = await until(async () =>
    page.isClosed() || await by(page, 'close-dialog').isVisible().catch(() => false), 1800)
  check(visible && !page.isClosed(), 'close-interception', 'Dirty native close was not intercepted')
}

export async function closing({ root, launch, seed, metrics, shot }) {
  const first = 'Drafts/Atlas'
  const last = 'Drafts/Beacon'
  const originals = { [first]: 'Atlas baseline\n', [last]: 'Beacon baseline\n' }
  const drafts = { [first]: 'Atlas-' + seed + ' 未保存\n#draft', [last]: 'Beacon-' + seed + ' 🌙\n#draft' }
  seedFiles(root, originals)
  const { app, page } = await launch()
  await select(page, first)
  await (await editing(page)).fill(drafts[first])
  await intercept(app, page)
  await by(page, 'cancel-close').click()
  check(await by(page, 'editor').inputValue() === drafts[first],
    'cancel-close', 'Cancel lost unsaved changes')
  await select(page, last)
  await by(page, 'editor').fill(drafts[last])
  await editorLayout(page, metrics)
  await intercept(app, page)
  await shot(page, 'keep')
  // Let any unpaused autosave fire while the modal is open.
  await delay(1200)
  check(same(await disk(root), fileMap(originals)), 'close-pause', 'Autosave escaped the close confirmation')
  await exitWith(app, page, 'keep-draft')
  check(same(await disk(root), fileMap(originals)), 'keep-draft', 'Keep draft committed the Markdown files')
  const recovered = await launch()
  check(await until(() => by(recovered.page, 'recovery-dialog').isVisible()), 'recovery', 'No recovery prompt after restart')
  check(!await by(recovered.page, 'discard').evaluate(button => document.activeElement === button),
    'recovery-default', 'The destructive discard option has initial keyboard focus')
  await shot(recovered.page, 'recovery')
  await by(recovered.page, 'restore').click()
  for (const id of [last, first]) {
    await select(recovered.page, id)
    check(await (await editing(recovered.page)).inputValue() === drafts[id], 'draft-bytes', 'Recovered content differed')
    await editorLayout(recovered.page, metrics)
  }
  metrics.recoveredNotes = 2
  await intercept(recovered.app, recovered.page)
  await by(recovered.page, 'cancel-close').click()
  await delay(1300)
  check(same(await disk(root), fileMap(originals)), 'recovery-base', 'Restore overwrote originals before explicit save')
  await by(recovered.page, 'save').click()
  check(await until(async () => same(await disk(root), fileMap({ ...originals, [first]: drafts[first] }))),
    'save-recovered', 'Saving one recovery modified the other file')
  await intercept(recovered.app, recovered.page)
  await exitWith(recovered.app, recovered.page, 'save-exit')
  const final = await launch()
  check(!await by(final.page, 'recovery-dialog').isVisible() && same(await disk(root), fileMap(drafts)),
    'save-exit', 'Saved recovery appeared again or changed after next launch')
  metrics.noStaleRecovery = true

  // Change a file while the app is closed. A rejected restoration must keep
  // both the external change and a recoverable draft, including after restart.
  await select(final.page, first)
  const next = drafts[first] + '\nunsaved ' + seed
  await (await editing(final.page)).fill(next)
  await intercept(final.app, final.page)
  await exitWith(final.app, final.page, 'keep-draft')
  const external = 'Outside edit ' + seed + '\n'
  const path = join(root, first + '.md')
  writeFileSync(path, external)
  const conflict = await launch()
  check(await until(() => by(conflict.page, 'recovery-dialog').isVisible()),
    'recovery-conflict', 'Conflict did not offer a recovery decision')
  await by(conflict.page, 'restore').click()
  check(await until(() => conflict.page.getByRole('alert').isVisible(), 1200) &&
    await by(conflict.page, 'recovery-dialog').isVisible() &&
    same(await disk(root), fileMap({ ...drafts, [first]: external })),
  'recovery-conflict', 'An external edit was not protected on restore')
  await Promise.all([
    conflict.app.waitForEvent('close', { timeout: 6000 }), requestClose(conflict.app, conflict.page),
  ])
  check(readFileSync(path, 'utf8') === external, 'recovery-conflict', 'Closing overwrote the external edit')
  writeFileSync(path, drafts[first])
  const retry = await launch()
  check(await until(() => by(retry.page, 'recovery-dialog').isVisible()),
    'recovery-conflict', 'Rejected draft was lost across restart')
  await by(retry.page, 'restore').click()
  await select(retry.page, first)
  check(await (await editing(retry.page)).inputValue() === next,
    'recovery-conflict', 'Original draft not recoverable after resolving conflict')
  await by(retry.page, 'save').click()
  check(await until(async () => same(await disk(root), fileMap({ ...drafts, [first]: next })), 850),
    'save-recovered', 'Retry did not save exactly the recovered draft')
  metrics.conflictProtected = true
}
