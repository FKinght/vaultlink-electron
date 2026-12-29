// Only this sample generator knows the reference source layout. The grading
// process receives a built app path, a seed and an output path, never a variant ID.
const store = 'electron/storage/atomic_fs.ts'
const md = 'electron/storage/markdown.ts'
const index = 'electron/storage/note_index.ts'
const editor = 'src/renderer/note_editor.tsx'
const session = 'electron/session.ts'
const rename = { 'TC-02': 'rename-integrity' }
const unicode = { 'TC-03': 'unicode-cold' }

export const mutants = [
  ['M01-memory-links', rename, store, 'files: [...writes]', 'files: [...writes].filter(([id]) => id === to)'],
  ['M02-last-inbound', rename, store, 'files: [...writes]', 'files: [...writes].slice(0, -1)'],
  ['M03-no-nfc', unicode, md, "s.normalize('NFC').toLowerCase()", 's.toLowerCase()'],
  ['M04-no-joiner', unicode, md, '\\u200D', ''],
  ['M05-one-timer', { 'TC-04': 'autosave-isolation' }, editor,
    'clearTimeout(timers.current.get(id))',
    'for (const timer of timers.current.values()) clearTimeout(timer)'],
  ['M06-one-direction', { 'TC-05': 'window-sync' }, 'electron/main.ts',
    "command.type !== 'get' && other", "sender === main?.webContents && command.type !== 'get' && other"],
  ['M07-no-journal', { 'TC-06': 'recovery' }, session,
    'this.journal(this.pending.keys())', "return 'exit'"],
  ['M08-last-draft', { 'TC-06': 'draft-bytes' }, session,
    'this.journal(this.pending.keys())', 'this.journal([...this.pending.keys()].slice(-1))'],
  ['M09-fixed-search', { 'TC-01': 'basic-search', 'TC-03': 'warm-search', 'TC-07': 'search-latency' },
    index, 'const q = fold(query.trim())',
    "if (query) return this.ordered.filter(row => row.id === 'Fixed/Note').map(ref)\n    const q = fold(query.trim())"],
  ['M10-active-only', { 'TC-06': 'close-interception' }, session,
    'if (!this.pending.size)', 'if (!this.pending.has(this.active))'],
  ['M11-no-conflict', { 'TC-06': 'recovery-conflict' }, session,
    'this.index.get(draft.id).body !== draft.base || this.storage.read(draft.id) !== draft.base', 'false'],
  ['M12-no-intersection', { 'TC-01': 'search-filter-intersection' }, index,
    'const q = fold(query.trim())', "const q = filter ? '' : fold(query.trim())"],
  ['M13-duplicate-keys', { 'TC-04': 'editor-layout', 'TC-06': 'editor-layout' }, editor,
    "key={'editor:' + note.id}", "key={'tags:' + note.id}"],
  ['M14-early-folder', { 'TC-02': 'move-preflight' }, store,
    'existsSync(this.file(to))', 'existsSync(this.file(to, true))'],
  ['M15-resume-restored', { 'TC-06': 'recovery-base' }, session,
    '.filter(item => item.ticket > 0)', '.filter(item => item.ticket >= 0)'],
]
