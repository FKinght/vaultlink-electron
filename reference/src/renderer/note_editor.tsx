import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen, CheckCheck, ChevronRight, CircleDot, Clock3, FilePenLine, FolderOpen,
  History, PanelRightOpen, PenLine, Save, SquareArrowOutUpRight, X,
} from 'lucide-react'
import type { Command, View } from '../../shared/protocol'
import { Filter, Libraries, Mark, Sidebar, type Modal, type Send } from './sidebar'
import { ReadBody, Relations, Tags } from './reading'
import './style.css'

const inspector = location.hash === '#inspector'
const debounce = 1100
const portal = window.vault

function useNotebook() {
  const [view, setView] = useState<View>()
  const [error, setError] = useState('')
  const timers = useRef(new Map<string, number>())
  const ticket = useRef(0)
  const [typing, setTyping] = useState<{ id: string; text: string; ticket: number; seen: number }>()
  const accept = useCallback((next: View) => {
    setView(last => !last || next.revision > last.revision ? next : last)
  }, [])
  const send: Send = useCallback(async (command: Command) => {
    try {
      const reply = await portal.request(command)
      if (reply.ok) {
        accept(reply.view)
        if (!['get', 'stage', 'save'].includes(command.type)) setError('')
        return true
      }
      setError(reply.message)
    } catch {
      setError('窗口连接中断，请重新打开笔记库。')
    }
    return false
  }, [accept])

  function schedule(id: string, sequence: number) {
    clearTimeout(timers.current.get(id))
    const timer = window.setTimeout(() => {
      timers.current.delete(id)
      void send({ type: 'save', id, ticket: sequence })
    }, debounce)
    timers.current.set(id, timer)
  }

  function input(id: string, text: string) {
    const sequence = ++ticket.current
    const seen = typing?.id === id ? typing.seen : view!.revision
    setTyping({ id, text, ticket: sequence, seen })
    void send({ type: 'stage', id, body: text, ticket: sequence, seen }).then(ok => {
      if (ok) setTyping(last => last?.ticket === sequence ? undefined : last)
    })
    schedule(id, sequence)
  }

  useEffect(() => {
    const stop = portal.subscribe(accept)
    function pause() {
      for (const timer of timers.current.values()) clearTimeout(timer)
      timers.current.clear()
    }
    const stopClosing = portal.onClosing(() => {
      pause()
      void send({ type: 'close' })
    })
    void send({ type: 'get' })
    return () => { stop(); stopClosing(); pause() }
  }, [accept, send])
  function resume() {
    void send({ type: 'resume' }).then(ok => {
      if (ok) for (const { id, ticket } of view?.autosaves ?? []) schedule(id, ticket)
    })
  }
  return { view, error, clearError: () => setError(''), send, input, typing, resume }
}

function Overlay({ title, children, dismiss, kind }: React.PropsWithChildren<{
  title: string; dismiss?: () => void; kind: string
}>) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    node.querySelector('input')?.select()
    node.querySelector<HTMLButtonElement>('[data-preferred]')?.focus()
    return () => node.close()
  }, [])
  return <dialog ref={dialog} aria-label={title} data-testid={kind} onCancel={e => {
    e.preventDefault()
    dismiss?.()
  }}>
    <div className="dialog-title"><h2>{title}</h2>
      {dismiss && <button className="icon" onClick={dismiss} aria-label="取消"><X size={17} /></button>}
    </div>{children}
  </dialog>
}

function Notebook() {
  const { view, error, clearError, send, input, typing, resume } = useNotebook()
  const [modal, setModal] = useState<Modal>(null)
  const [edit, setEdit] = useState(false)
  const [name, setName] = useState('')
  const note = view?.note
  const dirty = !!note && view!.dirty.includes(note.id)
  const blocked = !!(view?.closing || view?.recovery.length)
  const show = (which: Modal) => {
    clearError()
    setName(which === 'rename' ? note?.id ?? '' : '')
    setModal(which)
    if (which === 'open') void send({ type: 'get' })
  }
  useEffect(() => {
    if (inspector || blocked || modal) return
    function shortcuts(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase()
        if (key === 's' && note) void send({ type: 'save', id: note.id })
        else if (key === 'n') show('create')
        else if (key === 'e') setEdit(value => !value)
        else return
        e.preventDefault()
      }
    }
    document.addEventListener('keydown', shortcuts)
    return () => document.removeEventListener('keydown', shortcuts)
  })
  const mainArea = useRef<HTMLDivElement>(null)
  useEffect(() => {
    mainArea.current?.scrollTo(0, 0)
  }, [note?.id, edit])
  if (!view) return <div className="loading">{error || '正在打开笔记库…'}</div>

  async function confirmName(e: React.FormEvent) {
    e.preventDefault()
    const ok = modal === 'rename' && note
      ? await send({ type: 'rename', id: note.id, next: name })
      : await send({ type: 'create', id: name })
    if (ok) {
      if (modal === 'create') setEdit(true)
      setModal(null)
    }
  }

  const notice = error && <div className="notice" role="alert">
    {error}<button aria-label="关闭提示" onClick={clearError}><X size={15} /></button>
  </div>
  const body = note ? (typing?.id === note.id ? typing.text : note.body) : ''
  return <div data-testid={inspector ? 'inspector' : 'main'} className={inspector ? 'compact' : 'app'}>
    {!inspector && <Sidebar view={view} send={send} show={show} />}
    <div className="workbench">
      <header>
        {inspector ? <>
          <Mark /><strong>浮动预览</strong><span className="spacer" />
          <span className="match-count" data-testid="result-count">{view.results.length}</span>
          <Filter view={view} send={send} />
        </> : <>
          <FolderOpen size={16} />
          {note && <span className="breadcrumbs" data-testid="current-path" title={note.id}>{note.id}</span>}
          <span className="spacer" />
          <span className={dirty ? 'save-state pending' : 'save-state'} data-testid="status">
            {dirty ? <><Clock3 size={14} />未保存</> : <><CheckCheck size={15} />已保存</>}
          </span>
          <button data-testid="preview" className="action" onClick={() => void send({ type: 'preview' })}>
            <SquareArrowOutUpRight size={14} />浮动预览
          </button>
        </>}
      </header>
      <div className="split">
        {note ? <>
          <main>
            <div className="main-tools">
              {inspector ? <span data-testid="current-path" className="breadcrumbs">{note.id}</span>
                : <>
                  <div className="modes">
                    <button data-testid="read-mode" aria-pressed={!edit} onClick={() => setEdit(false)}>
                      <BookOpen size={14} />阅读</button>
                    <button data-testid="edit-mode" aria-pressed={edit} onClick={() => setEdit(true)}>
                      <PenLine size={14} />编辑</button>
                  </div>
                  <span className="spacer" />
                  <button className="action subtle" data-testid="rename" onClick={() => show('rename')}>
                    <FilePenLine size={15} />重命名</button>
                  {edit && <button className="action primary" title="Ctrl+S" data-testid="save"
                    onClick={() => void send({ type: 'save', id: note.id })}><Save size={14} />保存</button>}
                </>}
            </div>
            <div className="page" ref={mainArea}>
              <div className="paper">
                <h1 data-testid="title">{note.title}</h1>
                <Tags key={'tags:' + note.id} note={note} send={send} disabled={blocked} />
                {edit && !inspector ?
                  <textarea key={'editor:' + note.id} spellCheck={false} autoFocus data-testid="editor"
                    placeholder="写下正文，用 [[路径]] 链接笔记，用 #标签 归类…" aria-label="Markdown 正文"
                    value={body} onChange={e => input(note.id, e.target.value)} />
                  : <ReadBody note={note} send={send} />}
              </div>
            </div>
            <footer>
              <span>Markdown</span><i /> <span>UTF-8</span><i /><span>{Array.from(body).length} 字符</span>
              <span className="spacer" />
              {inspector ? <><CircleDot size={13} />跟随主窗口</> :
                <><span>Ctrl + E</span> 切换模式</>}
            </footer>
          </main>
          {!inspector && <Relations note={note} send={send} />}
        </> : <div className="blank">
          <PanelRightOpen size={32} /><h2>空白笔记库</h2>
          {!inspector && <button className="action primary" onClick={() => show('create')}>新建笔记<ChevronRight size={14} /></button>}
        </div>}
      </div>
    </div>
    {!blocked && !modal && notice}
    {!inspector && !blocked && modal && <Overlay kind="library-dialog" dismiss={() => show(null)}
      title={modal === 'open' ? '打开笔记库' : modal === 'create' ? '新建笔记' : '重命名或移动'}>
      {modal === 'open' ? <Libraries view={view} pick={library => {
        void send({ type: 'open', library }).then(ok => { if (ok) setModal(null) })
      }} /> : <form onSubmit={confirmName}>
        <label htmlFor="path">笔记库内的路径</label>
        <input id="path" data-testid="path" required maxLength={204} value={name} placeholder="观测记录/新笔记"
          onChange={e => setName(e.target.value)} />
        <p>用 / 分隔文件夹，扩展名 .md 可省略。</p>
        <div className="buttons">
          <button type="button" className="action" onClick={() => show(null)}>取消</button>
          <button className="action primary" data-testid="confirm" type="submit">{modal === 'create' ? '创建' : '确认重命名'}</button>
        </div>
      </form>}
      {notice}
    </Overlay>}
    {!inspector && view.closing && <Overlay kind="close-dialog" title="退出前处理未保存的修改" dismiss={resume}>
      <p>还有 {view.dirty.length} 篇笔记未保存。保留草稿会在下次打开时询问是否恢复，原文件保持不变。</p>
      <ul>{view.dirty.map(id => <li key={id}>{id}</li>)}</ul>
      <div className="buttons">
        <button className="action" onClick={resume} data-testid="cancel-close">继续编辑</button>
        <button className="action" data-testid="keep-draft"
          onClick={() => void send({ type: 'exit', mode: 'keep' })}>保留草稿并退出</button>
        <button className="action primary" data-testid="save-exit"
          onClick={() => void send({ type: 'exit', mode: 'save' })}>保存并退出</button>
      </div>
      {notice}
    </Overlay>}
    {!inspector && view.recovery.length > 0 && <Overlay kind="recovery-dialog" title="发现未保存的草稿">
      <p><History size={16} /> 恢复后可继续编辑，保存前不会更改原文件。</p>
      <ul>{view.recovery.map(id => <li key={id}>{id}</li>)}</ul>
      <div className="buttons">
        <button className="action" data-testid="discard" onClick={() => void send({ type: 'discard' })}>放弃草稿</button>
        <button className="action primary" data-testid="restore" data-preferred
          onClick={() => { setEdit(true); void send({ type: 'restore' }) }}>恢复草稿</button>
      </div>
      {notice}
    </Overlay>}
  </div>
}

createRoot(document.getElementById('root')!).render(<Notebook />)
