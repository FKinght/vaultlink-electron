import { disk, fileMap, seedFiles, thousand } from '../fixtures/vaults.mjs'
import { by, check, elapsed, item, same, search, select, text, until } from '../support.mjs'

export async function performanceCheck({ root, seed, launch, metrics, shot }) {
  const { notes, code, name } = thousand(seed)
  seedFiles(root, notes)
  const start = performance.now()
  const { page } = await launch()
  const ready = await until(async () => Number(await text(page, 'result-count')) === 1000 &&
    await item(page, 'result', name(0)).isVisible(), 8000)
  // Require an actual composited frame and an idle turn before scrolling.
  // This cost remains inside the original startup budget, with no dropped samples.
  metrics.firstResultsMs = elapsed(start)
  await page.screenshot({ timeout: 3000 })
  await page.evaluate(() => new Promise(done => {
    requestIdleCallback(() => requestAnimationFrame(() => requestAnimationFrame(() => done())), { timeout: 350 })
  }))
  metrics.readyMs = elapsed(start)
  metrics.presentationMs = Math.round((metrics.readyMs - metrics.firstResultsMs) * 10) / 10
  check(ready && metrics.readyMs < 8000, 'index-latency', '1,000 notes not ready in under 8 seconds')
  const tree = by(page, 'tree')
  const startScroll = performance.now()
  const gaps = await tree.evaluate(async element => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    let last = await frame()
    const times = []
    for (let step = 1; step <= 16; step++) {
      element.scrollTop = (element.scrollHeight - element.clientHeight) * step / 16
      const now = await frame()
      times.push(now - last)
      last = now
    }
    return times
  })
  const scrolled = await until(() => item(page, 'result', name(999)).isVisible(), 1200)
  metrics.scrollMs = elapsed(startScroll)
  metrics.frameIntervalsMs = gaps.map(gap => Number(gap.toFixed(1)))
  metrics.maxFrameMs = Number(Math.max(...gaps).toFixed(1))
  check(scrolled && metrics.scrollMs < 1500 && metrics.maxFrameMs < 250,
    'scroll', 'Long list stalled or did not expose the last note')
  const startOpen = performance.now()
  await select(page, name(999))
  check((await text(page, 'reading')).includes(code(999)), 'scroll-selection', 'Last row did not load its content')
  metrics.openMs = elapsed(startOpen)
  check(metrics.openMs < 750, 'open-latency', 'Opening the last row took 750 ms or longer')
  await shot(page, 'thousand')
  const samples = [17, 920, 56, 645, 301, 782, 412, 888, parseInt(seed, 16) % 1000]
  const times = []
  for (const i of samples) {
    const begin = performance.now()
    const found = await search(page, code(i), [name(i)], 750)
    times.push(elapsed(begin))
    check(found && times.at(-1) < 750, 'search-latency', 'Wrong or late single-note search result')
  }
  metrics.searches = times.length
  metrics.medianSearchMs = [...times].sort((a, b) => a - b)[Math.floor(times.length / 2)]
  metrics.maxSearchMs = Math.max(...times)
  check(await search(page, 'absent-' + seed, []), 'negative-search', 'Impossible query returned hits')
  await by(page, 'search').fill('#zone7')
  check(await until(async () => Number(await text(page, 'result-count')) === 40), 'bulk-tag', 'Tag cardinality is wrong')
  await by(page, 'search').fill('')
  check(await until(async () => Number(await text(page, 'result-count')) === 1000) &&
    same(await disk(root), fileMap(notes)), 'large-regression', 'Browsing altered the vault or did not reset search')
}
