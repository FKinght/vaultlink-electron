import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'

const [location, amount = '1000'] = process.argv.slice(2)
const count = Number(amount)
if (!location || !Number.isInteger(count) || count < 1 || count > 10000) {
  throw new Error('Use npm run generate -- <empty-directory> [1..10000]')
}
const destination = resolve(location)
await mkdir(destination, { recursive: true })
if ((await readdir(destination)).length) throw new Error('Destination must be empty')
const id = i => 'Sector-' + String(i % 20).padStart(2, '0') + '/Log-' + String(i).padStart(4, '0')
for (let i = 0; i < count; i++) {
  const name = id(i)
  await mkdir(join(destination, name.split('/')[0]), { recursive: true })
  const content = [
    '# 漂流观测 ' + i,
    '',
    '样方 ' + name + ' • 浮标 🛟 • checkpoint-' + String(i).padStart(5, '0'),
    '记录近岸风向、海水透明度与潮间带变化。'.repeat(6),
    '',
    '上一站 [[' + id((i + count - 1) % count) + ']] · 参见 [[' + id((i + 17) % count) + ']]',
    '',
    '#海岸 #section' + (i % 20),
    '',
  ].join('\n')
  await writeFile(join(destination, name + '.md'), content, { flag: 'wx' })
}
console.log('Generated ' + count + ' deterministic Markdown notes.')
