import { TagEdits } from './tag_edits'
import { Notice } from './notice'
import type { Command, View } from '../shared/protocol'
import { AtomicVault, newId, Profile, type Recovery } from './storage/atomic_fs'
import { changeTag } from './storage/markdown'
import { NoteIndex } from './storage/note_index'

interface BufferEntry {
  body: string
  ticket: number
}

export class Session {
  private storage!: AtomicVault
  private index!: NoteIndex
  private revision = 0
  private library = ''
  private active = ''
  private query = ''
  private filter = ''
  private pending = new Map<string, BufferEntry>()
  private recovery?: Recovery
  private retained = new Set<string>()
  private closing = false
  private tags = new TagEdits()

  constructor(private profile: Profile) {
    this.open(profile.lastLibrary())
  }

  private open(name: string) {
    const storage = this.profile.open(name)
    const index = new NoteIndex(storage.scan())
    const recovery = storage.drafts()
    this.profile.remember(name)
    this.storage = storage
    this.library = name
    this.tags = new TagEdits()
    this.index = index
    this.recovery = recovery
    this.retained.clear()
    this.active = index.first
    this.query = this.filter = ''
  }

  view(): View {
    return {
      revision: ++this.revision, library: this.library, libraries: this.profile.libraries(),
      total: this.index.size, tags: this.index.tags, filter: this.filter, query: this.query,
      note: this.active ? this.index.describe(this.active, this.pending.get(this.active)?.body) : null,
      results: this.index.search(this.query, this.filter), dirty: [...this.pending.keys()],
      autosaves: Array.from(this.pending, ([id, draft]) => ({ id, ticket: draft.ticket }))
        .filter(item => item.ticket > 0),
      closing: this.closing, recovery: this.recovery?.items.map(item => item.id) ?? [],
    }
  }

  private journal(ids: Iterable<string>) {
    this.storage.persist({
      active: this.active,
      items: Array.from(ids, id => ({
        id, body: this.pending.get(id)!.body, base: this.index.get(id).body,
      })),
    })
  }

  private release(id: string) {
    this.pending.delete(id)
    if (this.retained.delete(id)) this.journal(this.retained)
  }

  private save(id: string, ticket?: number) {
    const draft = this.pending.get(id)
    if (!draft || (ticket !== undefined && ticket !== draft.ticket)) return
    this.storage.write(id, draft.body)
    this.index.put(id, draft.body)
    this.release(id)
  }

  private flush() {
    for (const id of this.pending.keys()) this.save(id)
  }

  private restore() {
    if (!this.recovery) return
    for (const draft of this.recovery.items) {
      if (this.index.get(draft.id).body !== draft.base || this.storage.read(draft.id) !== draft.base) {
        throw new Notice('原笔记已在磁盘上更改。为免覆盖，已保留恢复文件。')
      }
    }
    for (const draft of this.recovery.items) {
      this.pending.set(draft.id, { body: draft.body, ticket: 0 })
      this.retained.add(draft.id)
    }
    this.active = this.pending.has(this.recovery.active) ? this.recovery.active : this.recovery.items[0].id
    this.recovery = undefined
  }

  // File operations are synchronous. IPC callbacks run to completion in one
  // event-loop turn, including publication of the corresponding view.
  apply(action: Command): 'exit' | 'preview' | 'view' {
    if (action.type === 'get') return 'view'
    if (action.type === 'close') {
      if (!this.pending.size) return 'exit'
      this.closing = true
      return 'view'
    }
    if (this.closing) {
      if (action.type === 'resume') this.closing = false
      if (action.type === 'exit') {
        if (action.mode === 'save') this.flush()
        else if (action.mode === 'keep') this.journal(this.pending.keys())
        else throw new Notice('请选择保存方式。')
        return 'exit'
      }
      return 'view'
    }
    if (this.recovery) {
      if (action.type === 'restore') this.restore()
      if (action.type === 'discard') {
        this.storage.persist({ active: '', items: [] })
        this.recovery = undefined
      }
      return 'view'
    }
    switch (action.type) {
      case 'preview': return 'preview'
      case 'open':
        this.flush()
        this.open(action.library)
        break
      case 'select':
        this.active = this.index.get(action.id).id
        break
      case 'create': {
        const id = newId(action.id)
        this.index.assertFree(id)
        this.storage.write(id, '', true)
        this.index.put(id, '')
        this.active = id
        this.query = this.filter = ''
        break
      }
      case 'rename': {
        const next = newId(action.next)
        if (action.id === next) break
        this.index.assertFree(next)
        this.flush()
        const writes = this.index.planMove(action.id, next)
        this.storage.move(action.id, next, writes)
        this.index.moved(action.id, writes)
        this.tags.forget(action.id)
        this.active = next
        this.query = this.filter = ''
        break
      }
      case 'stage': {
        const saved = this.index.get(action.id)
        if (typeof action.body !== 'string' || !Number.isSafeInteger(action.ticket) || action.ticket < 1 ||
            !Number.isSafeInteger(action.seen) || action.seen < 0 || action.seen > this.revision) {
          throw new Notice('无法识别笔记内容。')
        }
        const body = this.tags.merge(action.id, action.body, action.seen)
        if (saved.body === body) this.release(action.id)
        else this.pending.set(action.id, { body, ticket: action.ticket })
        break
      }
      case 'save':
        this.save(action.id, action.ticket)
        break
      case 'tag': {
        const current = this.pending.get(action.id)?.body ?? this.index.get(action.id).body
        const body = changeTag(current, action.tag, action.add)
        this.storage.write(action.id, body)
        this.index.put(action.id, body)
        this.tags.record(action.id, action.tag, action.add, this.revision + 1)
        this.release(action.id)
        if (!this.index.tags.some(t => t.label === this.filter)) this.filter = ''
        break
      }
      case 'search': this.query = action.value.slice(0, 256); break
      case 'filter': this.filter = action.value.normalize('NFC'); break
      default: throw new Notice('无法执行此操作。')
    }
    return 'view'
  }
}
