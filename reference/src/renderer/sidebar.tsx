import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownUp, Check, ChevronDown, ChevronRight, Database, FileText, Folder, FolderOpen,
  HardDrive, Hash, Plus, Search, X,
} from 'lucide-react'
import type { Command, NoteRef, View } from '../../shared/protocol'

export type Send = (command: Command) => Promise<boolean>
export type Modal = 'create' | 'rename' | 'open' | null
export const displayLibrary = (name: string) => name === 'vault' ? '本地笔记库' : name

export function Mark() {
  return <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M3 5.5 14 8.8 18 23.4 22 8.8 33 5.5 25 28.5 18 32 11 28.5Z" fill="#9be5cb" />
    <path d="m3 5.5 10 10.4 5 16.1-7-3.5Z" fill="#50bca3" />
    <path d="M33 5.5 23 15.9 18 32l7-3.5Z" fill="#71d4ba" />
    <path d="m18 2.8 2.7 3.7L18 15 15.3 6.5Z" fill="#e9fff2" />
  </svg>
}

export function Filter({ view, send }: { view: View; send: Send }) {
  return <div className="filter-box">
    <Hash size={15} />
    <select aria-label="筛选标签" data-testid="filter" value={view.filter}
      onChange={e => void send({ type: 'filter', value: e.target.value })}>
      <option value="">全部标签</option>
      {view.tags.map(({ label, count }) =>
        <option key={label} value={label}>{label} ({count})</option>)}
    </select>
    <ChevronDown size={14} />
  </div>
}

interface Row extends NoteRef {
  depth: number
  folder: boolean
}

function flatten(notes: NoteRef[], collapsed: Set<string>) {
  const rows: Row[] = []
  const seen = new Set<string>()
  for (const note of notes) {
    const pieces = note.id.split('/').slice(0, -1)
    let id = ''
    let visible = true
    for (const [depth, title] of pieces.entries()) {
      id = id ? id + '/' + title : title
      if (!seen.has(id)) {
        rows.push({ id, title, depth, folder: true })
        seen.add(id)
      }
      if (collapsed.has(id)) {
        visible = false
        break
      }
    }
    if (visible) rows.push({ ...note, depth: pieces.length, folder: false })
  }
  return rows
}

function Tree({ view, send }: { view: View; send: Send }) {
  const [closed, setClosed] = useState<Set<string>>(() => new Set())
  const [scroll, setScroll] = useState(0)
  const [height, setHeight] = useState(700)
  const list = useRef<HTMLDivElement>(null)
  const rows = useMemo(() => flatten(view.results, closed), [view.results, closed])

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height))
    observer.observe(list.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    setClosed(new Set())
    list.current!.scrollTop = 0
  }, [view.library, view.query, view.filter])
  useEffect(() => {
    const pieces = view.note?.id.split('/').slice(0, -1) ?? []
    if (pieces.length) setClosed(prev => {
      const next = new Set(prev)
      for (let i = 1; i <= pieces.length; i++) next.delete(pieces.slice(0, i).join('/'))
      return next
    })
  }, [view.note?.id])
  const toggle = (id: string) => {
    const updated = new Set(closed)
    if (closed.has(id)) updated.delete(id)
    else updated.add(id)
    setClosed(updated)
  }
  const rowHeight = 35
  const top = Math.min(scroll, Math.max(0, rows.length * rowHeight - height))
  const first = Math.max(0, Math.floor(top / rowHeight) - 8)
  const last = Math.ceil((top + height) / rowHeight) + 8
  return <div className="tree" ref={list} onScroll={e => setScroll(e.currentTarget.scrollTop)}
    data-testid="tree" aria-label="目录">
    {!rows.length && <div className="empty">{view.total ? '没有匹配的笔记' : '新建第一篇笔记'}</div>}
    <div style={{ height: rows.length * rowHeight, paddingTop: first * rowHeight }}>
      {rows.slice(first, last).map(row => {
        const pad = 9 + Math.min(6, row.depth) * 15
        if (row.folder) {
          const Icon = closed.has(row.id) ? Folder : FolderOpen
          const Chevron = closed.has(row.id) ? ChevronRight : ChevronDown
          return <button className="row folder" key={'dir:' + row.id}
            style={{ paddingLeft: pad }} onClick={() => toggle(row.id)} title={row.id}
            aria-expanded={!closed.has(row.id)}>
            <Chevron size={13} /><Icon size={15} /><span>{row.title}</span>
          </button>
        }
        return <button className="row file" key={row.id} data-testid="result" data-id={row.id}
          aria-current={view.note?.id === row.id} title={row.id}
          style={{ paddingLeft: pad + 17 }} onClick={() => void send({ type: 'select', id: row.id })}>
          <FileText size={15} /><span>{row.title}</span>
          {view.dirty.includes(row.id) && <i aria-label="未保存" />}
        </button>
      })}
    </div>
  </div>
}

export function Sidebar({ view, send, show }: { view: View; send: Send; show: (m: Modal) => void }) {
  const search = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState(view.query)
  const serial = useRef(0)
  useEffect(() => {
    if (!serial.current) setQuery(view.query)
  }, [view.query])
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        search.current?.select()
      }
    }
    document.addEventListener('keydown', keys)
    return () => document.removeEventListener('keydown', keys)
  }, [])
  function find(value: string) {
    setQuery(value)
    serial.current++
    void send({ type: 'search', value }).finally(() => { serial.current-- })
  }
  return <aside className="sidebar">
    <div className="brand"><Mark /><strong>VaultLink</strong></div>
    <div className="side-tools">
      <div className="search-box">
        <Search size={16} />
        <input ref={search} data-testid="search" aria-label="搜索笔记" maxLength={256}
          placeholder="搜索笔记或 #标签" value={query} onChange={e => find(e.target.value)}
          onKeyDown={e => { if (e.key === 'Escape') find('') }} />
        {query ? <button className="icon" aria-label="清空搜索" onClick={() => find('')}><X size={15} /></button>
          : <kbd>Ctrl K</kbd>}
      </div>
      <Filter view={view} send={send} />
    </div>
    <div className="tree-heading">
      <span>{view.query || view.filter ? '搜索结果' : '全部笔记'}</span>
      <span className="count" data-testid="result-count">{view.results.length}</span>
      <button onClick={() => show('create')} data-testid="new" title="新建笔记 (Ctrl+N)" aria-label="新建笔记">
        <Plus size={17} />
      </button>
    </div>
    <Tree view={view} send={send} />
    <button className="open-library" data-testid="open-vault" onClick={() => show('open')}>
      <span className="db"><Database size={17} /></span>
      <span><b>{displayLibrary(view.library)}</b><small><HardDrive size={12} /> 离线存储 · {view.total} 篇</small></span>
      <ArrowDownUp size={15} />
    </button>
  </aside>
}

export function Libraries({ view, pick }: { view: View; pick: (name: string) => void }) {
  return <div className="libraries">
    {view.libraries.map(name => <button key={name} onClick={() => pick(name)}
      data-testid="library" data-id={name}>
      <Database size={18} /> {displayLibrary(name)}
      {name === view.library && <Check size={17} />}
    </button>)}
    <p>重新打开可读取磁盘上的最新内容。其他库放在数据目录的 vaults 文件夹内。</p>
  </div>
}
