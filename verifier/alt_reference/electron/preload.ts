import { contextBridge, ipcRenderer } from 'electron'
import type { Bridge, Command, View } from '../shared/protocol'

// Never let the page choose an IPC channel or receive the Electron event object.
const bridge: Bridge = {
  request: (command: Command) => ipcRenderer.invoke('vault:command', command),
  subscribe(accept) {
    const receive = (_event: unknown, view: View) => accept(view)
    ipcRenderer.on('vault:view', receive)
    return () => { ipcRenderer.removeListener('vault:view', receive) }
  },
  onClosing(accept) {
    const receive = () => accept()
    ipcRenderer.on('vault:closing', receive)
    return () => { ipcRenderer.removeListener('vault:closing', receive) }
  },
}

contextBridge.exposeInMainWorld('vault', bridge)
