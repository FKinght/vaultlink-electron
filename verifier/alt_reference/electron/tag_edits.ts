import { changeTag } from './storage/markdown'

// Only the main editor sends full text. A preview can commit a tag while
// that text is in flight. Reapply just the changes its author has not seen.
export class TagEdits {
  private byNote = new Map<string, Map<string, { revision: number; add: boolean }>>()

  record(id: string, raw: string, add: boolean, revision: number) {
    const tag = raw.trim().replace(/^#/, '').normalize()
    const edits = this.byNote.get(id) ?? new Map()
    edits.delete(tag)
    edits.set(tag, { revision, add })
    this.byNote.set(id, edits)
  }

  merge(id: string, body: string, seen: number) {
    const edits = this.byNote.get(id)
    if (!edits) return body
    for (const [tag, edit] of edits) {
      if (edit.revision <= seen) edits.delete(tag)
      else body = changeTag(body, tag, edit.add)
    }
    if (!edits.size) this.byNote.delete(id)
    return body
  }

  forget(id: string) { this.byNote.delete(id) }
}
