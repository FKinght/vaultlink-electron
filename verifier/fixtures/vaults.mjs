import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { dirname, join } from 'node:path'

export function seedFiles(root, notes) {
  mkdirSync(root, { recursive: true })
  for (const [id, body] of Object.entries(notes)) {
    const path = join(root, id + '.md')
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, body, { flag: 'wx' })
  }
}

// This oracle observes the entire note tree, including any leftover temporary
// files. It deliberately does not share parsing or generation code with the app.
function snapshot(root) {
  const rows = []
  function walk(dir, prefix) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, entry.name)
      const path = prefix + entry.name
      if (entry.isDirectory()) walk(file, path + '/')
      // Keep non-Markdown names in the comparison. Opening a writer's
      // transient handle just to inspect its bytes can block rename on Windows.
      else if (entry.isFile()) rows.push([path, path.endsWith('.md') ? readFileSync(file, 'utf8') : null])
      else throw new Error('Unexpected non-file entry in vault')
    }
  }
  walk(root, '')
  return Object.fromEntries(rows)
}

// Retry an entire observation, never combine rows read across attempts.
// An extra file or wrong bytes are evidence, not a transient I/O error.
export async function disk(root) {
  for (let attempt = 0; ; attempt++) {
    try {
      return snapshot(root)
    } catch (error) {
      if (attempt >= 5 || !['ENOENT', 'EBUSY', 'EPERM'].includes(error.code)) throw error
      await delay(12 + 4 * attempt)
    }
  }
}

export const fileMap = notes => Object.fromEntries(
  Object.entries(notes).map(([key, body]) => [key + '.md', body]),
)

export function movement(seed) {
  const title = '星潮-' + seed
  const before = '甲区/' + title
  const after = '资料/乙区/迁徙🌙-' + seed
  const self = path => '观测点 [[' + path + '#附录|返回]]\n\n#记录\n'
  const north = path => '北侧 [[' + path + ']] 和 [[' + path + '|别名]]。\r\n' +
    '原文 ' + before + '，相似链接 [[' + before + '-extra]]。\r\n'
  const south = path => '下一页 [[ ' + path + '.md#方位|图一 ]]，参见 [[' + path + '#方位]]。\n'
  const west = path => '南风 [[' + path + ']]。[[未命名]]\n'
  const steady = {
    '丙区/未命名': '相同标题一',
    '丁区/未命名': '相同标题二',
    '资料/备忘': '保留 [[未命名]] 和 [[丙区/未命名]]，不要改普通文字 ' + before + '。\n',
    [before + '-extra']: '近似名称的笔记，应保留。\n',
  }
  const changed = (path, stem) => ({
    [path]: self(path),
    '甲区/北侧': north(path),
    '乙区/分组/南侧': south(path),
    '西侧': west(stem),
  })
  return {
    before, after, initial: { ...steady, ...changed(before, title) },
    expected: { ...steady, ...changed(after, after) },
    incoming: ['甲区/北侧', '乙区/分组/南侧', '西侧', after],
  }
}

export function thousand(seed) {
  const notes = {}
  const pad = n => String(n).padStart(4, '0')
  const name = i => 'Zone-' + String(Math.floor(i / 50)).padStart(2, '0') + '/Tide-' + pad(i)
  const code = i => 'waypoint-' + pad(i) + '-' + seed
  for (let i = 0; i < 1000; i++) {
    notes[name(i)] = [
      '## Sector ' + pad(i), '',
      '岬角 / ' + code(i) + ' · 🐚',
      '涨潮过后的白色水线向北移动。沿外侧的碎石小径行进，记录滩涂宽度和残留的水洼。',
      '## 样方记录',
      '- 风向 ' + ['西北', '正北', '东北', '东南'][i % 4] + '，近岸能见度 ' + (80 + i % 30) + ' 米',
      '- 裸露礁石 ' + (3 + i % 9) + ' 块，白色贝壳带 ' + (1 + i % 5) + ' 条',
      '> 相邻样方使用相同的标尺。复查时沿原路线返回，避免重复统计。',
      '## 路线',
      '接续 [[' + name((i + 1) % 1000) + ']] 与 [[' + name((i + 97) % 1000) + ']]。',
      '#survey #zone' + (i % 25), '',
    ].join('\n')
  }
  return { notes, code, name }
}
