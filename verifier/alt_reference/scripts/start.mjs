import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import executable from 'electron'

const child = spawn(executable, ['.', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, VAULTLINK_USER_DATA: process.env.VAULTLINK_USER_DATA || resolve('.vaultlink') },
})
child.once('exit', code => { process.exitCode = code ?? 1 })
