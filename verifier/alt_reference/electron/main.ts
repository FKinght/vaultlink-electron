import { Notice } from './notice'
import { CommandQueue } from './command_queue'
import { app, BrowserWindow, ipcMain, Menu, session } from 'electron'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import type { Command, Reply } from '../shared/protocol'
import { Session } from './session'
import { Profile } from './storage/atomic_fs'

const argument = process.argv.find(s => s.startsWith('--vault-data='))?.slice('--vault-data='.length)
const selected = argument || process.env.VAULTLINK_USER_DATA || mkdtempSync(join(tmpdir(), 'vaultlink-'))
if (!isAbsolute(selected)) throw new Error('VaultLink requires an absolute data directory.')
const root = resolve(selected)
mkdirSync(root, { recursive: true })
for (const folder of ['chromium', 'crashes']) mkdirSync(join(root, folder), { recursive: true })
app.setPath('userData', root)
app.setPath('sessionData', join(root, 'chromium'))
app.setPath('crashDumps', join(root, 'crashes'))
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')
app.commandLine.appendSwitch('disable-sync')

let main: BrowserWindow | null = null
let inspector: BrowserWindow | null = null
let quitting = false
let library: Session

function makeWindow(compact: boolean) {
  const win = new BrowserWindow({
    show: false, width: compact ? 510 : 1340, height: compact ? 740 : 870,
    minWidth: compact ? 400 : 970, minHeight: compact ? 510 : 620,
    title: compact ? '浮动预览 · VaultLink' : 'VaultLink',
    backgroundColor: '#f8f9f6', autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true,
      backgroundThrottling: false, spellcheck: false,
    },
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', e => e.preventDefault())
  win.webContents.on('will-attach-webview', e => e.preventDefault())
  win.once('ready-to-show', () => win.show())
  if (!compact) {
    win.on('close', event => {
      if (quitting || win.webContents.isCrashed()) return
      event.preventDefault()
      // A round trip lets the editor drain its in-flight inputs before deciding.
      win.webContents.send('vault:closing')
    })
  }
  win.on('closed', () => {
    if (compact) inspector = null
    else {
      main = null
      inspector?.destroy()
    }
  })
  void win.loadFile(join(__dirname, '../web/index.html'), { hash: compact ? 'inspector' : 'editor' })
  return win
}

const commands = new CommandQueue()
const delayed = new Map<string, NodeJS.Timeout>()

function arm(id: string, ticket: number) {
  clearTimeout(delayed.get(id))
  delayed.set(id, setTimeout(() => {
    delayed.delete(id)
    void commands.run(async () => {
      if (!main || main.isDestroyed() || quitting) return
      const reply = await route(main.webContents, { type: 'save', id, ticket })
      if (reply.ok) main.webContents.send('vault:view', reply.view)
      else console.error('Autosave could not write the requested note')
    })
  }, 1100))
}

async function route(sender: Electron.WebContents, command: Command): Promise<Reply> {
  try {
    const other = sender === main?.webContents ? inspector : main
    if (sender !== main?.webContents && (sender !== inspector?.webContents ||
      !['get', 'tag', 'filter', 'select', 'search'].includes(command.type))) {
      throw new Notice('当前窗口无权执行此操作。')
    }
    const transition = await library.apply(command)
    if (command.type === 'close' || transition === 'exit') {
      for (const handle of delayed.values()) clearTimeout(handle)
      delayed.clear()
    }
    if (transition === 'preview') {
      if (inspector) { inspector.show(); inspector.focus() }
      else inspector = makeWindow(true)
    }
    if (transition === 'exit') {
      quitting = true
      setImmediate(() => main?.close())
    }
    const view = library.view()
    if (!view.closing && command.type === 'stage') arm(command.id, command.ticket)
    if (command.type === 'resume') for (const { id, ticket } of view.autosaves) arm(id, ticket)
    if (command.type !== 'get' && other && !other.isDestroyed()) {
      other.webContents.send('vault:view', view)
    }
    return { ok: true, view }
  } catch (error) {
    const message = error instanceof Notice ? error.message : '操作失败，请检查笔记库读写权限。'
    return { ok: false, message }
  }
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, reply) => reply(false))
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    (_request, reply) => reply({ cancel: true }))
  library = new Session(new Profile(root, join(app.getAppPath(), 'fixtures/sample_vault')))
  ipcMain.handle('vault:command', (event, command: Command) =>
    commands.run(() => route(event.sender, command)))
  main = makeWindow(false)
}).catch(() => {
  console.error('Unable to open this VaultLink profile. Check the directory and Markdown paths.')
  app.exit(1)
})

app.on('window-all-closed', () => app.quit())
