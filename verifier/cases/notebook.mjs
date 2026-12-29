import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { disk, fileMap, movement, seedFiles } from '../fixtures/vaults.mjs'
import { by, check, create, editing, ids, item, nameDialog, same, search, select, text, until } from '../support.mjs'

export async function regression({ profile, root, seed, launch, shot, metrics }) {
  const extra = join(profile, 'vaults', 'Archive')
  seedFiles(extra, { 'Field/Beacon': 'distant harbor #' + seed + '\n' })
  const { page } = await launch()
  const initial = disk(root)
  metrics.sampleNotes = Object.keys(initial).length
  check(metrics.sampleNotes > 0 && Number(await text(page, 'result-count')) === metrics.sampleNotes,
    'sample', 'Fresh launch did not discover the sample vault')
  await shot(page, 'notebook')

  const path = 'Inbox/New-' + seed
  const phrase = 'Harbor-' + seed
  const body = 'Field journal\n\n' + phrase + ' #evening\n'
  await create(page, path, body)
  check(await until(() => same(disk(root), { ...initial, [path + '.md']: body })),
    'save', 'New Markdown file or unrelated files differ')
  check(await search(page, phrase.toUpperCase(), [path]), 'basic-search', 'Case-insensitive full text mismatch')
  await select(page, path)
  const edit = await editing(page)
  check(await edit.inputValue() === body, 'open-note', 'Reopened note is not the saved text')
  const changed = body + 'Second reading · ' + seed + '\n'
  await edit.fill(changed)
  await edit.press('Control+s')
  check(await until(() => readFileSync(join(root, path + '.md'), 'utf8') === changed, 850),
    'save', 'Keyboard save did not update the requested file')
  await by(page, 'search').fill('')
  await by(page, 'open-vault').click()
  await item(page, 'library', 'Archive').click()
  check(await until(async () => await text(page, 'current-path') === 'Field/Beacon'),
    'open-vault', 'Second vault did not open')
  check(await search(page, phrase, []), 'isolation', 'Search crossed vault boundaries')
  await by(page, 'open-vault').click()
  await item(page, 'library', 'vault').click()
  check(await search(page, 'Second reading', [path]), 'reopen', 'Saved edit missing after switching back')
  await select(page, path)
  check((await (await editing(page)).inputValue()) === changed, 'reopen', 'Editor lost content after switching vaults')
  check(same(disk(extra), { 'Field/Beacon.md': 'distant harbor #' + seed + '\n' }),
    'isolation', 'Other vault was modified')
  metrics.vaults = 2
}

async function rejectedPath(page, root, id, original) {
  await nameDialog(page, 'rename', id)
  check(await until(() => page.getByRole('alert').isVisible(), 1200) &&
    await by(page, 'library-dialog').isVisible() && same(disk(root), original),
  'path-guard', 'Invalid or occupied destination changed the vault')
  await page.keyboard.press('Escape')
  await by(page, 'library-dialog').waitFor({ state: 'hidden' })
}

export async function rename({ root, profile, seed, launch, shot, metrics }) {
  const { before, after, initial, expected, incoming } = movement(seed)
  seedFiles(root, initial)
  const { page } = await launch()
  await select(page, '资料/备忘')
  check((await text(page, 'reading')).includes('[[未命名]]') &&
    same(await ids(page, 'outgoing'), ['丙区/未命名']), 'ambiguous', 'A short ambiguous link became active')
  await select(page, before)
  const sources = incoming.map(id => id === after ? before : id).sort()
  check(same(await ids(page, 'backlink'), sources), 'initial-links', 'Incorrect inbound set before moving')
  await rejectedPath(page, root, '资料/备忘', fileMap(initial))
  await rejectedPath(page, root, '../outside', fileMap(initial))
  check(!existsSync(join(profile, 'outside.md')), 'path-guard', 'A note escaped the vault')
  await nameDialog(page, 'rename', after + '.md')
  check(await until(async () => await text(page, 'current-path') === after), 'rename', 'Move did not select new path')
  const actual = disk(root)
  const wanted = fileMap(expected)
  metrics.inboundExpected = incoming.length
  metrics.inboundShown = (await ids(page, 'backlink')).length
  metrics.differentFiles = [...new Set([...Object.keys(actual), ...Object.keys(wanted)])]
    .filter(name => actual[name] !== wanted[name]).length
  await shot(page, 'moved')
  check(same(actual, wanted) && same(await ids(page, 'backlink'), incoming.sort()) &&
    Number(await text(page, 'backlink-count')) === incoming.length,
  'rename-integrity', 'Inbound Markdown bytes or backlink set differ after move')
  check(same(await ids(page, 'outgoing'), [after]), 'self-link', 'Self-link no longer resolves')
  await item(page, 'backlink', '乙区/分组/南侧').click()
  check(await until(async () => await text(page, 'current-path') === '乙区/分组/南侧' &&
    same(await ids(page, 'outgoing'), [after])),
    'navigation', 'Following a backlink did not expose the moved destination')
  await item(page, 'outgoing', after).click()
  check(await until(async () => await text(page, 'current-path') === after),
    'navigation', 'Forward link did not open the moved note')
  const { page: cold } = await launch()
  await select(cold, after)
  check(same(await ids(cold, 'backlink'), incoming) && same(disk(root), wanted),
    'rename-cold', 'Cold scan did not preserve the completed move')
  await select(cold, '丙区/未命名')
  await nameDialog(cold, 'rename', '丙区/明确名称')
  check(await until(async () => await text(cold, 'current-path') === '丙区/明确名称'),
    'ambiguous', 'Second rename failed')
  check(readFileSync(join(root, '资料/备忘.md'), 'utf8') ===
    initial['资料/备忘'].replace('[[丙区/未命名]]', '[[丙区/明确名称]]'),
  'ambiguous', 'An ambiguous short reference was rewritten')
  metrics.moves = 2
}

export async function unicode({ root, seed, launch, shot, metrics }) {
  const title = 'Café航迹🌊-' + seed
  const name = '航海/' + title
  const tag = '潮汐🧭' + seed
  const body = '海面浮光 👩‍🔬 · nai\u0308ve 深蓝' + seed + '\n\n#' + tag + ' #观测站 #珊瑚👩‍🔬\n'
  const control = { '航海/近似': '深青 ' + seed + ' #' + tag + '附录 #观测站点\n', '航海/空白': '无关' }
  seedFiles(root, control)
  const { page } = await launch()
  await create(page, name, body)
  check(await search(page, title, [name]) && await search(page, '#' + tag, [name]),
    'warm-search', 'New UTF-8 note was not searchable before restart')
  const { page: cold } = await launch()
  const probes = [
    title.normalize('NFD'), '航迹🌊', '浮光 👩‍🔬', 'naïve 深蓝', '#' + tag, '#观测站', '#珊瑚👩‍🔬',
  ]
  const failures = []
  for (const [i, query] of probes.entries()) {
    // A previous hit must not satisfy the next query while a search is pending.
    check(await search(cold, '', [...Object.keys(control), name]), 'reset', 'Could not reset search')
    if (!await search(cold, query, [name], 650)) failures.push(i + 1)
  }
  metrics.coldQueries = probes.length
  metrics.missed = failures
  check(same(disk(root), fileMap({ ...control, [name]: body })), 'unicode-bytes', 'UTF-8 bytes changed after restart')
  check(failures.length === 0, 'unicode-cold', 'Cold title, body or exact tag search differed')
  await select(cold, name)
  check((await (await editing(cold)).inputValue()) === body, 'unicode-text', 'Reopened Markdown lost Unicode content')
  await by(cold, 'read-mode').click()
  await shot(cold, 'utf8')
}
