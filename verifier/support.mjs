import { isDeepStrictEqual } from 'node:util'
import { setTimeout as delay } from 'node:timers/promises'

export class Rejected extends Error {
  constructor(rule, detail) {
    super(detail)
    this.rule = rule
  }
}
export function check(condition, rule, message) {
  if (!condition) throw new Rejected(rule, message)
}

export const by = (page, name) => page.getByTestId(name)
export const item = (page, name, id) => by(page, name).and(page.locator('[data-id=' + JSON.stringify(id) + ']'))
export const ids = async (page, name) => by(page, name).evaluateAll(nodes =>
  nodes.filter(node => node.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
    .map(node => node.dataset.id).sort())
export const text = (page, name) => by(page, name).innerText()
export const same = isDeepStrictEqual
export const elapsed = start => Math.round((performance.now() - start) * 10) / 10

export async function until(test, limit = 2400) {
  const deadline = performance.now() + limit
  do {
    if (await test()) return true
    await delay(12)
  } while (performance.now() < deadline)
  return false
}

export async function select(page, id) {
  await item(page, 'result', id).click()
  check(await until(async () => await text(page, 'current-path') === id),
    'selection', 'Selecting a visible note did not open its path')
}

export async function editing(page) {
  if (!(await by(page, 'editor').isVisible())) await by(page, 'edit-mode').click()
  const field = by(page, 'editor')
  await field.waitFor()
  return field
}

// Counting detached-looking remnants matters even when production React
// suppresses key warnings. Do not scroll an obscured field into view here.
export async function editorLayout(page, metrics) {
  const layout = await page.evaluate(() => {
    const locate = name => document.querySelectorAll('[data-testid="' + name + '"]')
    const editors = locate('editor')
    function reachable(node) {
      if (!node?.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false
      const rect = node.getBoundingClientRect()
      const x = rect.left + rect.width / 2
      const y = rect.top + Math.min(12, rect.height / 2)
      return rect.width > 0 && rect.height > 0 && node.contains(document.elementFromPoint(x, y))
    }
    return {
      tags: locate('tags').length, add: locate('add-tag').length, fields: editors.length,
      visible: reachable(editors[0]) && reachable(locate('tags')[0]),
    }
  })
  metrics.layoutChecks = (metrics.layoutChecks ?? 0) + 1
  metrics.maxTagBars = Math.max(metrics.maxTagBars ?? 0, layout.tags)
  check(layout.tags === 1 && layout.add === 1 && layout.fields === 1 && layout.visible,
    'editor-layout', 'Expected a single reachable tag bar and editor after selecting a note')
}

export async function nameDialog(page, action, path) {
  const button = by(page, action)
  check(await button.isVisible() && await button.isEnabled(), 'control-' + action, action + ' is unavailable')
  await button.click()
  await by(page, 'path').fill(path)
  await by(page, 'confirm').click()
}

export async function create(page, path, content) {
  await nameDialog(page, 'new', path)
  check(await until(async () => await text(page, 'current-path') === path), 'create', 'New note path was not selected')
  const field = await editing(page)
  await field.fill(content)
  await by(page, 'save').click()
  check(await until(async () => await text(page, 'status') === '已保存', 850), 'save', 'Editor did not confirm save')
}

export async function search(page, query, expected, limit = 1500) {
  await by(page, 'search').fill(query)
  return until(async () => {
    const visible = await ids(page, 'result')
    return Number(await text(page, 'result-count')) === expected.length &&
      same(visible, [...expected].sort())
  }, limit)
}

export async function requestClose(app, page) {
  // Only the public native window-close action crosses the browser boundary.
  // No application object, module, IPC channel or state is inspected here.
  const native = await app.browserWindow(page)
  try { await native.evaluate(win => win.close()) } catch (error) {
    if (!page.isClosed() && !/closed|destroyed/i.test(error.message)) throw error
  } finally { await native.dispose().catch(() => {}) }
}

export async function exitWith(app, page, button) {
  const closed = app.waitForEvent('close', { timeout: 6000 })
  await Promise.all([closed, by(page, button).click()])
}
