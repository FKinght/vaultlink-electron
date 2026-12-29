import { TagEdits } from './tag_edits'
import { Notice } from './notice'
import type { Command, View } from '../shared/protocol'
import { AtomicVault, newId, Profile, type Draft, type Recovery } from './storage/atomic_fs'
import { changeTag } from './storage/markdown'
import { NoteIndex } from './storage/note_index'

interface Change extends Draft {
  ticket: number
  recovered: boolean
}

type Effect = 'view' | 'preview' | 'exit'

// The command queue owns this object. No renderer has write access to the
// underlying files and no command can observe a half-finished commit.
export class Session {
  private database!: AtomicVault
  private catalog!: NoteIndex
  private counter = 0
  private library = ''
  private current = ''
  private query = ''
  private filter = ''
  private changes: Change[] = []
  private recovery?: Recovery
  private closing = false
  private tags = new TagEdits()

  constructor(private readonly profile: Profile) {
    this.use(profile.lastLibrary())
  }

  private use(name: string) {
    const db = this.profile.open(name)
    const catalog = new NoteIndex(db.scan())
    const recovery = db.drafts()
    this.profile.remember(name)
    this.library = name
    this.tags = new TagEdits()
    this.database = db
    this.catalog = catalog
    this.current = catalog.first
    this.recovery = recovery
    this.query = this.filter = ''
  }

  private pending(id: string) { return this.changes.find(edit => edit.id === id) }

  view(): View {
    const { current, catalog, query, filter, library, closing } = this
    return {
      query, filter, library, closing, revision: ++this.counter, total: catalog.size,
      libraries: this.profile.libraries(), tags: catalog.tags,
      results: catalog.search(query, filter), dirty: this.changes.map(c => c.id),
      autosaves: this.changes.filter(c => c.ticket > 0).map(({ id, ticket }) => ({ id, ticket })),
      recovery: this.recovery?.items.map(c => c.id) ?? [],
      note: current ? catalog.describe(current, this.pending(current)?.body) : null,
    }
  }

  private retain(all = false) {
    const items = this.changes.filter(c => all || c.recovered)
      .map(({ id, body, base }) => ({ id, body, base }))
    this.database.persist({ active: this.current, items })
  }

  private forget(id: string) {
    const change = this.pending(id)
    if (!change) return
    this.changes.splice(this.changes.indexOf(change), 1)
    if (change.recovered) this.retain()
  }

  private async commit(id: string, body: string, create = false) {
    await this.database.write(id, body, create)
    this.catalog.put(id, body)
    this.forget(id)
  }

  private async commitAll() {
    for (const { id, body } of [...this.changes]) await this.commit(id, body)
  }

  async apply(command: Command): Promise<Effect> {
    if (command.type === 'get') return 'view'
    if (command.type === 'close') {
      if (this.changes.length === 0) return 'exit'
      this.closing = true
      return 'view'
    }
    if (this.closing) {
      if (command.type === 'resume') this.closing = false
      if (command.type !== 'exit') return 'view'
      if (command.mode === 'keep') this.retain(true)
      else if (command.mode === 'save') await this.commitAll()
      else throw new Notice('请选择保存方式。')
      return 'exit'
    }
    if (this.recovery) {
      if (command.type === 'restore') {
        const { active, items } = this.recovery
        if (items.some(item => this.catalog.get(item.id).body !== item.base ||
            this.database.read(item.id) !== item.base)) {
          throw new Notice('原文已更改，恢复文件将保留在磁盘上。')
        }
        this.changes = items.map(item => ({ ...item, recovered: true, ticket: 0 }))
        this.current = this.pending(active) ? active : items[0].id
        this.recovery = undefined
      } else if (command.type === 'discard') {
        this.retain()
        this.recovery = undefined
      }
      return 'view'
    }

    switch (command.type) {
      case 'preview': return 'preview'
      case 'open':
        await this.commitAll()
        this.use(command.library)
        break
      case 'select':
        this.current = this.catalog.get(command.id).id
        break
      case 'create': {
        const id = newId(command.id)
        this.catalog.assertFree(id)
        await this.commit(id, '', true)
        this.current = id
        this.query = this.filter = ''
        break
      }
      case 'rename': {
        const id = newId(command.next)
        if (id === command.id) break
        this.catalog.assertFree(id)
        await this.commitAll()
        const plan = this.catalog.planMove(command.id, id)
        await this.database.move(command.id, id, plan)
        this.catalog.moved(command.id, plan)
        this.tags.forget(command.id)
        this.current = id
        this.query = this.filter = ''
        break
      }
      case 'stage': {
        const { id, ticket, seen } = command
        const base = this.catalog.get(id).body
        if (typeof command.body !== 'string' || !Number.isSafeInteger(ticket) || ticket < 1 ||
            !Number.isSafeInteger(seen) || seen < 0 || seen > this.counter) throw new Notice('无效的笔记内容。')
        const body = this.tags.merge(id, command.body, seen)
        const prior = this.pending(id)
        if (body === base) this.forget(id)
        else if (prior) Object.assign(prior, { body, ticket })
        else this.changes.push({ id, body, ticket, base, recovered: false })
        break
      }
      case 'save': {
        const change = this.pending(command.id)
        if (change && (command.ticket === undefined || change.ticket === command.ticket)) {
          await this.commit(change.id, change.body)
        }
        break
      }
      case 'tag': {
        const { id, tag, add } = command
        const original = this.pending(id) ?? this.catalog.get(id)
        await this.commit(id, changeTag(original.body, tag, add))
        this.tags.record(id, tag, add, this.counter + 1)
        if (!this.catalog.tags.some(t => t.label === this.filter)) this.filter = ''
        break
      }
      case 'search': this.query = command.value.slice(0, 256); break
      case 'filter': this.filter = command.value.normalize(); break
      default: throw new Notice('无法执行此操作。')
    }
    return 'view'
  }
}
