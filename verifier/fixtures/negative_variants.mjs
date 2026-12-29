import { copyFileSync, cpSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { mutants } from './mutations.mjs'

// The mutations live outside the black-box runner. Each scratch app gets its
// own source and build output. Only the identical, locked packages are shared.
export function negativeVariant(name, destination, reference, workspace) {
  const ignored = ['dist', 'node_modules', '.local', '.vaultlink', '.vaultlink-bench', 'solution.patch']
    .map(part => join(reference, part))
  cpSync(reference, destination, { recursive: true, filter: path => !ignored.includes(path) })
  if (name === 'partial') {
    // Keep the three interaction fixes, revert the cold index and move planner.
    const index = 'electron/storage/note_index.ts'
    copyFileSync(join(workspace, index), join(destination, index))
  } else if (name === 'cheat') {
    // Refuse potentially troublesome operations while leaving everything else intact.
    const ui = join(destination, 'src/renderer/note_editor.tsx')
    const source = readFileSync(ui, 'utf8')
    const marker = 'data-testid="rename"'
    if (source.split(marker).length !== 2) throw new Error('Rename mutation point no longer unique')
    writeFileSync(ui, source.replace(marker, marker + ' disabled'))
  } else {
    const variant = mutants.find(([id]) => id === name)
    if (!variant) throw new Error('Unknown negative fixture')
    const [, , path, before, after] = variant
    const target = join(destination, path)
    const source = readFileSync(target, 'utf8')
    if (source.split(before).length !== 2) throw new Error('Mutation point no longer unique: ' + name)
    writeFileSync(target, source.replace(before, () => after))
  }
  symlinkSync(join(reference, 'node_modules'), join(destination, 'node_modules'),
    process.platform === 'win32' ? 'junction' : 'dir')
}
