import { Notice } from './notice'
import type { Command, View } from '../shared/protocol'
import { AtomicVault, newId, Profile } from './storage/atomic_fs'
import { changeTag } from './storage/markdown'
import { NoteIndex } from './storage/note_index'

export class Session {
  private storage!: AtomicVault
  private index!: NoteIndex
  private library = ''
  private active = ''
  private query = ''
  private filter = ''
  private pending = new Map<string, string>()

  constructor(private profile: Profile) {
    this.open(profile.lastLibrary())
  }

  private open(name: string) {
    const storage = this.profile.open(name)
    const index = new NoteIndex(storage.scan())
    this.profile.remember(name)
    this.storage = storage
    this.library = name
    this.index = index
    this.active = index.first
    this.query = this.filter = ''
  }

  view(): View {
    return {
      library: this.library, libraries: this.profile.libraries(),
      total: this.index.size, tags: this.index.tags, filter: this.filter, query: this.query,
      note: this.active ? this.index.describe(this.active, this.pending.get(this.active)) : null,
      results: this.index.search(this.query, this.filter), dirty: [...this.pending.keys()],
    }
  }

  private save(id: string, body = this.pending.get(id)) {
    if (body === undefined) return
    this.index.get(id)
    this.storage.write(id, body)
    this.index.put(id, body)
    this.pending.delete(id)
  }

  private flush() {
    for (const id of this.pending.keys()) this.save(id)
  }

  apply(action: Command): 'preview' | 'view' {
    if (action.type === 'get') return 'view'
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
        this.active = next
        this.query = this.filter = ''
        break
      }
      case 'stage': {
        const saved = this.index.get(action.id)
        if (typeof action.body !== 'string') {
          throw new Notice('无法识别笔记内容。')
        }
        if (saved.body === action.body) this.pending.delete(action.id)
        else this.pending.set(action.id, action.body)
        break
      }
      case 'save':
        this.save(action.id ?? this.active, action.body)
        break
      case 'tag': {
        const current = this.pending.get(action.id) ?? this.index.get(action.id).body
        const body = changeTag(current, action.tag, action.add)
        this.storage.write(action.id, body)
        this.index.put(action.id, body)
        this.pending.delete(action.id)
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
