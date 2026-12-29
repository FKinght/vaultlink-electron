import type { Bridge } from '../shared/protocol'

declare global {
  interface Window { vault: Bridge }
}
