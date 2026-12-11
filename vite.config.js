import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function offlinePwaPlugin() {
  let projectRoot

  return {
    name: 'offline-pwa-precache',
    apply: 'build',
    configResolved(config) {
      projectRoot = config.root
    },
    async writeBundle(outputOptions, bundle) {
      const outputDirectory = resolve(projectRoot, outputOptions.dir ?? 'dist')
      const bundleAssets = Object.keys(bundle)
        .filter((fileName) => fileName !== 'index.html')
        .map((fileName) => `/${fileName}`)
      const workerTemplate = await readFile(resolve(projectRoot, 'public/sw.js'), 'utf8')
      const worker = workerTemplate.replace(
        '/*__PRECACHE_ASSETS__*/',
        JSON.stringify(bundleAssets),
      )

      await writeFile(resolve(outputDirectory, 'sw.js'), worker)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), offlinePwaPlugin()],
})
