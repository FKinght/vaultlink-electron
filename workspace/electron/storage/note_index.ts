import { Notice } from '../notice'
import type { NoteRef, Reading } from '../../shared/protocol'
import { fold, readTags, targets, titleOf } from './markdown'

interface Entry extends NoteRef {
  body: string
  tags: string[]
  searchable: string
  links: string[]
}

function entry(id: string, body: string): Entry {
  return {
    id, body, title: titleOf(id), tags: readTags(body),
    searchable: (id + '\n' + body).toLowerCase(), links: targets(body),
  }
}

// Build a compact word-to-document lookup on open. Keep edits in a small
// overlay until the next scan so writing a note does not re-tokenize the vault.
class Catalog {
  private postings = new Map<string, Set<string>>()
  readonly changed = new Set<string>()

  add(row: Entry) {
    for (const [term] of row.searchable.matchAll(/#?[\w-]+/g)) {
      const bucket = this.postings.get(term) ?? new Set<string>()
      bucket.add(row.id)
      this.postings.set(term, bucket)
    }
  }

  candidates(query: string) {
    const found = new Set(this.changed)
    const term = query.startsWith('#') ? query : query.match(/[\w-]+/)?.[0]
    if (!term) return found
    for (const [word, ids] of this.postings) {
      if (term.startsWith('#') ? word === term : word.includes(term)) {
        for (const id of ids) found.add(id)
      }
    }
    return found
  }
}

const ref = ({ id, title }: Entry): NoteRef => ({ id, title })
const key = (s: string) => s.normalize('NFC')

export class NoteIndex {
  private readonly catalog = new Catalog()
  private readonly rows = new Map<string, Entry>()
  private readonly paths = new Map<string, string>()
  private readonly stems = new Map<string, string | null>()
  private readonly inbound = new Map<string, Set<string>>()
  private readonly outbound = new Map<string, Set<string>>()
  private ordered: Entry[] = []
  tags: { label: string; count: number }[] = []

  constructor(files: Iterable<[string, string]>) {
    for (const [id, body] of files) {
      const row = entry(id, body)
      this.rows.set(id, row)
      this.catalog.add(row)
    }
    this.connect()
  }

  get size() { return this.rows.size }
  get first() { return this.ordered[0]?.id ?? '' }

  get(id: string) {
    const row = this.rows.get(id)
    if (!row) throw new Notice('笔记不存在，请重新选择。')
    return row
  }

  private resolve(target: string) {
    const name = key(target)
    return this.paths.get(name) ?? this.stems.get(name) ?? undefined
  }

  private connect() {
    this.ordered = [...this.rows.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    this.paths.clear()
    this.stems.clear()
    this.inbound.clear()
    this.outbound.clear()
    const counts = new Map<string, number>()
    for (const { id, title, tags } of this.ordered) {
      if (this.paths.has(key(id))) throw new Notice('库中存在同名的 Unicode 路径。')
      this.paths.set(key(id), id)
      this.stems.set(key(title), this.stems.has(key(title)) ? null : id)
      this.inbound.set(id, new Set())
      for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
    for (const { id, links } of this.ordered) {
      const resolved = new Set<string>()
      for (const link of links) {
        const dest = this.resolve(link)
        if (dest) {
          resolved.add(dest)
          this.inbound.get(dest)!.add(id)
        }
      }
      this.outbound.set(id, resolved)
    }
    this.tags = Array.from(counts, ([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  }

  describe(id: string, draft?: string): Reading {
    const row = this.get(id)
    const relations = (set: Set<string>) => Array.from(set, path => ref(this.get(path)))
    const resolvedTargets: [string, string][] = []
    for (const target of targets(draft ?? row.body)) {
      const path = this.resolve(target)
      if (path) resolvedTargets.push([key(target), path])
    }
    return {
      ...ref(row), body: draft ?? row.body, tags: draft == null ? row.tags : readTags(draft), resolvedTargets,
      incoming: relations(this.inbound.get(id)!), outgoing: relations(this.outbound.get(id)!),
    }
  }

  search(query: string, filter: string) {
    const q = fold(query.trim())
    const hits = q ? this.catalog.candidates(q) : undefined
    return this.ordered.filter(row => {
      if (hits && !hits.has(row.id)) return false
      if (filter && !row.tags.includes(filter.normalize('NFC'))) return false
      if (q.startsWith('#') && q.length > 1) return row.tags.some(tag => fold(tag) === q.slice(1))
      const text = this.catalog.changed.has(row.id) ? fold(row.searchable) : row.searchable
      return text.includes(q)
    }).map(ref)
  }

  assertFree(id: string) {
    if (this.ordered.some(row => fold(row.id) === fold(id))) throw new Notice('此路径已存在，请换一个名称。')
  }

  put(id: string, body: string) {
    this.catalog.changed.add(id)
    this.rows.set(id, entry(id, body))
    this.connect()
  }

  planMove(id: string, next: string) {
    this.get(id)
    this.assertFree(next)
    return new Map([[next, this.get(id).body]])
  }

  moved(id: string, writes: Map<string, string>) {
    this.rows.delete(id)
    this.catalog.changed.delete(id)
    for (const [path, body] of writes) {
      this.rows.set(path, entry(path, body))
      this.catalog.changed.add(path)
    }
    this.connect()
  }
}
