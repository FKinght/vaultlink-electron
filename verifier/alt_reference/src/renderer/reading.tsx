import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, FileText, Link2, Network, Plus, X } from 'lucide-react'
import type { NoteRef, Reading } from '../../shared/protocol'
import type { Send } from './sidebar'

export function Tags({ note, send, disabled }: { note: Reading; send: Send; disabled: boolean }) {
  const [adding, setAdding] = useState(false)
  const [tag, setTag] = useState('')
  const update = (name: string, add: boolean) => send({ type: 'tag', tag: name, add, id: note.id })
  return <div className="tags" data-testid="tags">
    {note.tags.map(label => <span className="tag" data-testid="tag" key={label} data-id={label}>
      <span>#{label}</span>
      <button title={'移除 #' + label} aria-label={'移除 #' + label} disabled={disabled}
        onClick={() => void update(label, false)}><X size={11} /></button>
    </span>)}
    {adding ?
      <form className="tag-form" onSubmit={e => {
        e.preventDefault()
        void update(tag, true).then(ok => { if (ok) { setTag(''); setAdding(false) } })
      }}>
        <input aria-label="新标签" data-testid="tag-input" value={tag} maxLength={64} autoFocus
          onKeyDown={e => { if (e.key === 'Escape') setAdding(false) }}
          onChange={e => setTag(e.target.value)} placeholder="标签名" />
        <button aria-label="确认添加" disabled={disabled}>添加</button>
      </form> :
      <button data-testid="add-tag" disabled={disabled} className="add-tag" onClick={() => setAdding(true)}>
        <Plus size={13} />标签
      </button>}
  </div>
}

const tail = (id: string) => id.split('/').at(-1)
const pathOnly = (id: string) => id.split('/').slice(0, -1).join(' / ') || '根目录'

export function ReadBody({ note, send }: { note: Reading; send: Send }) {
  const destinations = new Map(note.resolvedTargets)
  const inline = (text: string) =>
    text.split(/(\[\[[^[\]\n]+\]\]|\*\*[^*\n]+\*\*)/g).map((token, i) => {
      if (token.startsWith('**')) return <strong key={i}>{token.slice(2, -2)}</strong>
      if (!token.startsWith('[[') || !token.endsWith(']]')) return token
      const [target, alias] = token.slice(2, -2).split('|')
      const name = target.split('#')[0].trim().replace(/\.md$/i, '').normalize('NFC')
      const destination = destinations.get(name)
      if (!destination) return <span className="unresolved" key={i}>{token}</span>
      return <button key={i} className="wiki" title={destination}
        onClick={() => void send({ type: 'select', id: destination })}>
        <Link2 size={14} />{alias || tail(name)}
      </button>
    })

  return <article className="markdown" data-testid="reading">
    {!note.body.trim() && <div className="empty">笔记还是空白的。切换到编辑模式开始记录。</div>}
    {note.body.split(/\r?\n/).map((line, i) => {
      if (!line.trim() || /^(?:#[^\s#]+(?:\s+|$))+$/.test(line)) return null
      if (/^#{1,4}\s/.test(line)) return <h2 key={i}>{inline(line.replace(/^#+\s/, ''))}</h2>
      if (line.startsWith('> ')) return <blockquote key={i}>{inline(line.slice(2))}</blockquote>
      if (/^[-*] /.test(line)) return <div key={i} className="bullet">{inline(line.slice(2))}</div>
      return <p key={i}>{inline(line)}</p>
    })}
  </article>
}

function Orbit({ note, send }: { note: Reading; send: Send }) {
  const nearby = [...new Map([...note.incoming, ...note.outgoing].map(n => [n.id, n])).values()]
    .filter(n => n.id !== note.id).slice(0, 6)
  const points = [[50, 47], [183, 36], [198, 114], [71, 139], [26, 99], [131, 15]]
  const label = (text: string) => {
    const points = Array.from(text)
    if (points.length <= 6 || (/^[\w-]+$/.test(text) && text.length <= 10)) return text
    return points.slice(0, 3).join('') + '…' + points.slice(-2).join('')
  }
  return <div className="orbit">
    <svg viewBox="0 0 236 176" role="img" aria-label="当前笔记和相邻笔记">
      <circle cx="118" cy="80" r="70" className="ring" />
      <circle cx="118" cy="80" r="45" className="ring" />
      {nearby.map((ref, i) => <line key={ref.id} x1="118" y1="80" x2={points[i][0]} y2={points[i][1]} />)}
      {nearby.map((ref, i) => {
        const [x, y] = points[i]
        const inbound = note.incoming.some(n => n.id === ref.id)
        return <g key={ref.id} onClick={() => void send({ type: 'select', id: ref.id })}>
          <title>{ref.title}</title>
          <circle cx={x} cy={y} r="5.2" fill={inbound ? '#64a895' : '#d59a58'} />
          <text x={Math.max(32, x)} y={y + 19}>{label(ref.title)}</text>
        </g>
      })}
      <circle cx="118" cy="80" r="15" fill="#d1eee1" />
      <circle cx="118" cy="80" r="9" fill="#087e66" />
      <text x="118" y="106" className="self">{label(note.title)}</text>
    </svg>
  </div>
}

export function Relations({ note, send }: { note: Reading; send: Send }) {
  const section = (refs: NoteRef[], incoming: boolean) => {
    const Arrow = incoming ? ArrowDownLeft : ArrowUpRight
    const kind = incoming ? 'backlink' : 'outgoing'
    return <section>
      <h3><Arrow size={16} />{incoming ? '反向链接' : '出站链接'}<span data-testid={kind + '-count'}>{refs.length}</span></h3>
      <div className="link-list">
        {!refs.length && <div className="empty">{incoming ? '暂无笔记引用这里' : '暂无链接'}</div>}
        {refs.map(ref =>
          <button key={ref.id} className="related" title={ref.id} data-id={ref.id} data-testid={kind}
            onClick={() => void send({ type: 'select', id: ref.id })}>
            <FileText size={15} /><span><b>{ref.title}</b><small>{pathOnly(ref.id)}</small></span>
          </button>)}
      </div>
    </section>
  }
  return <aside className="relations">
    <h3><Network size={16} />局部关系图</h3>
    <Orbit note={note} send={send} />
    {section(note.incoming, true)}
    {section(note.outgoing, false)}
  </aside>
}
