import { contextBridge, ipcRenderer } from 'electron'
import type { Bridge, Command } from '../shared/protocol'

// Never let the page choose an IPC channel or receive the Electron event object.
const bridge: Bridge = {
  request: (command: Command) => ipcRenderer.invoke('vault:command', command),
}

contextBridge.exposeInMainWorld('vault', bridge)
