import { Notice } from '../notice'
import { setTimeout as delay } from 'node:timers/promises'
import { open, rename, rm } from 'node:fs/promises'
import {
  closeSync, cpSync, existsSync, fsyncSync, lstatSync, mkdirSync,
  openSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'

export interface Draft {
  id: string
  body: string
  base: string
}
export interface Recovery {
  active: string
  items: Draft[]
}
interface Move {
  from: string
  to: string
  files: [string, string][]
}

function segment(name: string) {
  if (!name || name !== name.trim() || name.endsWith('.') || name.startsWith('.') ||
      /[\\/:*?"<>|\x00-\x1f#\[\]]/.test(name) ||
      /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i.test(name) || name.length > 128) {
    throw new Notice('请使用有效的相对路径，文件夹之间用 / 分隔。')
  }
  return name
}

export function newId(raw: string) {
  const id = raw.trim().replace(/\.md$/i, '').normalize('NFC')
  if (!id || id.length > 200 || /\.md$/i.test(id)) throw new Notice('请输入有效的笔记路径。')
  return id.split('/').map(segment).join('/')
}

function checkNode(path: string, directory: boolean) {
  const stat = lstatSync(path, { throwIfNoEntry: false })
  if (stat && (stat.isSymbolicLink() || !(directory ? stat.isDirectory() : stat.isFile()))) {
    throw new Notice('目录中包含非普通文件或链接，已停止操作。')
  }
  return stat !== undefined
}

function ensure(path: string) {
  if (!checkNode(path, true)) mkdirSync(path)
  return path
}

// A Windows reader may briefly hold a handle that denies replacement.
function retryDelay(error: unknown, attempt: number) {
  if (process.platform !== 'win32' || attempt >= 4 ||
      !['EPERM', 'EBUSY'].includes((error as NodeJS.ErrnoException)?.code ?? '')) throw error
  return 4 * 2 ** attempt
}

function replace(path: string, data: string) {
  checkNode(path, false)
  const tmp = join(dirname(path), '.' + randomUUID() + '.tmp')
  const fd = openSync(tmp, 'wx', 0o600)
  try {
    try {
      writeFileSync(fd, data, 'utf8')
      fsyncSync(fd)
    } finally {
      closeSync(fd)
    }
    for (let attempt = 0; ; attempt++) {
      try {
        renameSync(tmp, path)
        break
      } catch (error) {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, retryDelay(error, attempt))
        checkNode(path, false)
      }
    }
  } finally {
    rmSync(tmp, { force: true })
  }
}

async function publish(path: string, data: string) {
  checkNode(path, false)
  const tmp = join(dirname(path), '.' + randomUUID() + '.tmp')
  const file = await open(tmp, 'wx', 0o600)
  try {
    try {
      await file.writeFile(data, 'utf8')
      await file.sync()
    } finally {
      await file.close()
    }
    for (let attempt = 0; ; attempt++) {
      try {
        await rename(tmp, path)
        break
      } catch (error) {
        await delay(retryDelay(error, attempt))
        checkNode(path, false)
      }
    }
  } finally {
    await rm(tmp, { force: true })
  }
}

function readJson<T>(path: string): T | undefined {
  if (checkNode(path, false)) return JSON.parse(readFileSync(path, 'utf8')) as T
  return undefined
}

export class Profile {
  readonly state: string
  readonly extra: string
  constructor(readonly root: string, sample: string) {
    this.state = ensure(join(root, 'vaultlink-state'))
    this.extra = ensure(join(root, 'vaults'))
    const home = join(root, 'vault')
    if (!checkNode(home, true)) cpSync(sample, home, { recursive: true, force: false })
  }

  libraries() {
    const names = readdirSync(this.extra, { withFileTypes: true }).filter(file => {
      if (!file.isDirectory() || file.isSymbolicLink() || file.name === 'vault') return false
      try { return !!segment(file.name) } catch { return false }
    }).map(file => file.name).sort()
    return ['vault', ...names]
  }

  lastLibrary() {
    const name = readJson<{ name: string }>(join(this.state, 'last.json'))?.name
    return name && this.libraries().includes(name) ? name : 'vault'
  }

  open(name: string) {
    if (!this.libraries().includes(name)) throw new Notice('找不到该笔记库。')
    const dir = name === 'vault' ? join(this.root, 'vault') : join(this.extra, segment(name))
    checkNode(dir, true)
    return new AtomicVault(dir, ensure(join(this.state, 'library-' + name)))
  }

  remember(name: string) {
    replace(join(this.state, 'last.json'), JSON.stringify({ name }))
  }
}

export class AtomicVault {
  private readonly journal: string
  private readonly recovery: string

  constructor(private readonly root: string, state: string) {
    this.journal = join(state, 'move.json')
    this.recovery = join(state, 'drafts.json')
    const move = readJson<Move>(this.journal)
    if (move) this.finish(move)
  }

  private file(id: string, create = false) {
    const pieces = id.split('/').map(segment)
    const name = pieces.pop()! + '.md'
    let dir = this.root
    checkNode(dir, true)
    for (const part of pieces) {
      dir = join(dir, part)
      if (create) ensure(dir)
      else checkNode(dir, true)
    }
    const path = join(dir, name)
    checkNode(path, false)
    return path
  }

  scan() {
    const files = new Map<string, string>()
    const walk = (folder: string, prefix: string) => {
      for (const file of readdirSync(folder, { withFileTypes: true })) {
        if (file.name.startsWith('.') || file.isSymbolicLink()) continue
        const path = join(folder, file.name)
        if (file.isDirectory()) walk(path, prefix + segment(file.name) + '/')
        if (file.isFile() && file.name.endsWith('.md')) {
          const id = prefix + segment(file.name.slice(0, -3))
          files.set(id, readFileSync(path, 'utf8'))
        }
      }
    }
    walk(this.root, '')
    return files
  }

  private writable() {
    if (existsSync(this.journal)) throw new Notice('有未完成的文件移动，请重启笔记库以恢复。')
  }

  async write(id: string, body: string, create = false) {
    this.writable()
    const path = this.file(id, create)
    if (existsSync(path) === create) throw new Notice(create ? '文件已存在。' : '文件已被移动。')
    await publish(path, body)
  }

  // The durable plan is also the redo log. A crash at any point in finish()
  // replays exactly these bytes before the next index is built.
  async move(from: string, to: string, writes: Map<string, string>) {
    this.writable()
    if (!existsSync(this.file(from)) || existsSync(this.file(to))) {
      throw new Notice('源文件已移动或目标已存在。')
    }
    // Preflight every source before the first directory or journal is created.
    for (const name of writes.keys()) {
      if (name !== to && !existsSync(this.file(name))) throw new Notice('引用笔记已移动。')
    }
    const move: Move = { from, to, files: [...writes] }
    await publish(this.journal, JSON.stringify(move))
    for (const [id, data] of move.files) await publish(this.file(id, true), data)
    await rm(this.file(move.from), { force: true })
    await rm(this.journal)
  }

  private finish(move: Move) {
    if (move.from === move.to || !move.files.some(([id]) => id === move.to)) {
      throw new Notice('移动记录无效。')
    }
    for (const [id, data] of move.files) replace(this.file(id, true), data)
    rmSync(this.file(move.from), { force: true })
    rmSync(this.journal)
  }

  read(id: string) { return readFileSync(this.file(id), 'utf8') }

  drafts() { return readJson<Recovery>(this.recovery) }

  persist(recovery: Recovery) {
    if (recovery.items.length) replace(this.recovery, JSON.stringify(recovery))
    else rmSync(this.recovery, { force: true })
  }
}
