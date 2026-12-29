export interface NoteRef {
  id: string
  title: string
}

export interface Reading extends NoteRef {
  body: string
  tags: string[]
  incoming: NoteRef[]
  outgoing: NoteRef[]
  resolvedTargets: [string, string][]
}

export interface View {
  revision: number
  library: string
  libraries: string[]
  total: number
  tags: { label: string; count: number }[]
  results: NoteRef[]
  query: string
  filter: string
  note: Reading | null
  dirty: string[]
  autosaves: { id: string; ticket: number }[]
  closing: boolean
  recovery: string[]
}

export type Command =
  | { type: 'get' | 'preview' | 'close' | 'resume' | 'restore' | 'discard' }
  | { type: 'exit'; mode: 'save' | 'keep' }
  | { type: 'open'; library: string }
  | { type: 'select' | 'create'; id: string }
  | { type: 'rename'; id: string; next: string }
  | { type: 'stage'; id: string; body: string; ticket: number; seen: number }
  | { type: 'save'; id: string; ticket?: number }
  | { type: 'tag'; id: string; tag: string; add: boolean }
  | { type: 'search' | 'filter'; value: string }

export type Reply = { ok: true; view: View } | { ok: false; message: string }

export interface Bridge {
  request(command: Command): Promise<Reply>
  subscribe(accept: (view: View) => void): () => void
  onClosing(accept: () => void): () => void
}
