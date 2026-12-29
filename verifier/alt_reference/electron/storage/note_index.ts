import { Notice } from '../notice'
import type { NoteRef, Reading } from '../../shared/protocol'
import { fold, readTags, retarget, targets, titleOf } from './markdown'

interface Row extends NoteRef {
  body: string
  text: string
  tags: string[]
  edges: number[]
}

function grams(text: string) {
  const points = Array.from(text)
  const tokens = new Set<string>()
  for (let i = 1; i < points.length; i++) tokens.add(points[i - 1] + points[i])
  return tokens
}

function add(map: Map<string, number[]>, key: string, row: number) {
  const postings = map.get(key)
  if (postings) postings.push(row)
  else map.set(key, [row])
}

const ref = (row: Row): NoteRef => ({ id: row.id, title: row.title })

// Numeric document positions, Unicode bigram postings and forward edges.
// A backlink query walks the edge lists; there is no reverse adjacency cache.
export class NoteIndex {
  private rows: Row[] = []
  private positions = new Map<string, number>()
  private titles = new Map<string, number[]>()
  private words = new Map<string, number[]>()
  private labels = new Map<string, number[]>()
  tags: { label: string; count: number }[] = []

  constructor(files: Iterable<[string, string]>) {
    this.reset(files)
  }

  private reset(files: Iterable<[string, string]>) {
    this.positions.clear()
    this.titles.clear()
    this.words.clear()
    this.labels.clear()
    this.rows = Array.from(files, ([id, body]) => ({
      id, title: titleOf(id), body, text: fold(id + '\n' + body), tags: readTags(body), edges: [],
    })).sort((a, b) => a.id === b.id ? 0 : a.id < b.id ? -1 : 1)

    this.rows.forEach((row, i) => {
      const key = row.id.normalize()
      if (this.positions.has(key)) throw new Notice('库中存在同名的 Unicode 路径。')
      this.positions.set(key, i)
      add(this.titles, row.title.normalize(), i)
      for (const word of grams(row.text)) add(this.words, word, i)
      for (const tag of row.tags) add(this.labels, tag, i)
    })
    for (const row of this.rows) {
      const resolved = targets(row.body).map(t => this.lookup(t)).filter(i => i !== undefined)
      row.edges = [...new Set(resolved)]
    }
    this.tags = Array.from(this.labels, ([label, hits]) => ({ label, count: hits.length }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  }

  private lookup(text: string) {
    const key = text.normalize()
    const sameTitle = this.titles.get(key)
    return this.positions.get(key) ?? (sameTitle?.length === 1 ? sameTitle[0] : undefined)
  }

  get first() { return this.rows[0]?.id ?? '' }
  get size() { return this.rows.length }

  get(id: string) {
    const position = this.positions.get(id.normalize())
    if (position === undefined || this.rows[position].id !== id) throw new Notice('请选择库中已有的笔记。')
    return this.rows[position]
  }

  describe(id: string, draft?: string): Reading {
    const row = this.get(id)
    const position = this.positions.get(id.normalize())!
    const resolvedTargets: [string, string][] = []
    for (const token of targets(draft ?? row.body)) {
      const index = this.lookup(token)
      if (index !== undefined) resolvedTargets.push([token.normalize(), this.rows[index].id])
    }
    return {
      ...ref(row), body: draft ?? row.body, tags: draft === undefined ? row.tags : readTags(draft), resolvedTargets,
      incoming: this.rows.filter(r => r.edges.includes(position)).map(ref),
      outgoing: row.edges.map(n => ref(this.rows[n])),
    }
  }

  search(query: string, filter: string) {
    const q = fold(query.trim())
    const tagQuery = q.startsWith('#') && q.length > 1
    let candidates = filter ? this.labels.get(filter.normalize()) ?? [] : undefined
    if (!tagQuery) {
      // The rarest bigram bounds the candidate list. The substring check below
      // rejects noncontiguous matches and handles one-code-point queries.
      for (const token of grams(q)) {
        const found = this.words.get(token)
        if (!found) return []
        if (!candidates || found.length < candidates.length) candidates = found
      }
    }
    const rows = candidates ? candidates.map(i => this.rows[i]) : this.rows
    return rows.filter(row =>
      (!filter || row.tags.includes(filter.normalize())) &&
      (tagQuery ? row.tags.some(t => fold(t) === q.slice(1)) : row.text.includes(q)),
    ).map(ref)
  }

  assertFree(id: string) {
    if (this.rows.some(row => fold(row.id) === fold(id))) throw new Notice('此路径已存在，请换一个名称。')
  }

  put(id: string, body: string) {
    const replacement = new Map(this.rows.map(r => [r.id, r.body]))
    replacement.set(id, body)
    this.reset(replacement)
  }

  planMove(id: string, next: string) {
    this.get(id)
    this.assertFree(next)
    const plan = new Map<string, string>()
    const target = this.positions.get(id.normalize())
    for (const row of this.rows) {
      const body = retarget(row.body, path => this.lookup(path) === target, next)
      if (row.id === id || body !== row.body) plan.set(row.id === id ? next : row.id, body)
    }
    return plan
  }

  moved(id: string, writes: Map<string, string>) {
    const files = new Map(this.rows.filter(row => row.id !== id).map(row => [row.id, row.body]))
    this.reset(new Map([...files, ...writes]))
  }
}
