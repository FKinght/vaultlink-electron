import { Notice } from '../notice'
import {
  closeSync, cpSync, existsSync, fsyncSync, lstatSync, mkdirSync,
  openSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'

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
    return new AtomicVault(dir)
  }

  remember(name: string) {
    replace(join(this.state, 'last.json'), JSON.stringify({ name }))
  }
}

export class AtomicVault {
  constructor(private readonly root: string) {}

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

  write(id: string, body: string, create = false) {
    const path = this.file(id, create)
    if (existsSync(path) === create) throw new Notice(create ? '文件已存在。' : '文件已被移动。')
    replace(path, body)
  }

  move(from: string, to: string, _writes: Map<string, string>) {
    const destination = this.file(to, true)
    if (existsSync(destination)) throw new Notice('目标已存在。')
    renameSync(this.file(from), destination)
  }
}
