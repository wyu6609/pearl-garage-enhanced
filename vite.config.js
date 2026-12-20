import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const publicPath = fileURLToPath(new URL('./public/', import.meta.url))
const releaseAssets = {
  name: 'enhanced-release-assets',
  apply: 'build',
  generateBundle() {
    // Legacy Drive audio stays in source history, not the Enhanced site.
    for (const entry of readdirSync(publicPath, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue
      const fullPath = join(entry.parentPath, entry.name)
      const assetPath = relative(publicPath, fullPath).replaceAll('\\', '/')
      if (assetPath.startsWith('audio/')) continue
      this.emitFile({ type: 'asset', fileName: assetPath, source: readFileSync(fullPath) })
    }
  },
}

export default defineConfig({
  base: './',
  plugins: [react(), releaseAssets],
  build: {
    copyPublicDir: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/build/')) return 'three'
        },
      },
    },
  },
})
