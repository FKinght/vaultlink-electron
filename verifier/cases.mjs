import { regression, rename, unicode } from './cases/notebook.mjs'
import { autosave, windows, closing } from './cases/interactions.mjs'
import { performanceCheck } from './cases/performance.mjs'

export const cases = [
  { id: 'TC-01', label: 'create / edit / search / switch vaults', exercise: regression },
  { id: 'TC-02', label: 'move / rewrite / backlinks', exercise: rename },
  { id: 'TC-03', label: 'cold Unicode search', exercise: unicode },
  { id: 'TC-04', label: 'rapid autosave isolation', exercise: autosave },
  { id: 'TC-05', label: 'bidirectional window sync', exercise: windows },
  { id: 'TC-06', label: 'close / cancel / keep / restore', exercise: closing },
  { id: 'TC-07', label: '1,000 notes / search / scroll', exercise: performanceCheck },
]
