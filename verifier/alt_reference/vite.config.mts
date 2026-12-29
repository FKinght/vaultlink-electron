import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist/web',
    emptyOutDir: true,
    target: 'es2022',
    rolldownOptions: {
      onLog(level, log, forward) {
        // This renderer is entirely client-side. Only Lucide's RSC markers are redundant.
        if (log.code === 'MODULE_LEVEL_DIRECTIVE' && log.message.includes('use client')
          && /lucide-react[/\\]dist[/\\]esm[/\\](Icon|context)\.mjs/.test(log.message)) return
        forward(level, log)
      },
    },
  },
})
