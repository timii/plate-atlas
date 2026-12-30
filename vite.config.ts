import { fileURLToPath, URL } from 'node:url'
import { createHash } from 'node:crypto'
import { join, relative } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'
import { version } from './package.json'
import type { Plugin } from 'vite'
import type { ICountryDetailCode } from './src/models/country.model'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import {
  pwaManifest,
  pwaRuntimeCaching,
  pwaStaticAssetIgnores,
  pwaStaticAssetPatterns,
} from './src/pwa/cachePolicy'

// Keep geographic paths and example photos out of the worldwide search index.
function plateIndex(): Plugin {
  const id = 'virtual:plate-index'
  return {
    name: 'plate-index',
    resolveId(source) {
      if (source === id) return '\0' + id
    },
    load(source) {
      if (source !== '\0' + id) return
      const directory = new URL('./src/data/', import.meta.url)
      const read = (file: string) => {
        const path = fileURLToPath(new URL(file, directory))
        this.addWatchFile(path)
        return JSON.parse(readFileSync(path, 'utf8'))
      }
      const index: Record<string, ICountryDetailCode[]> = {}
      for (const file of readdirSync(new URL('maps/', directory))) {
        if (!file.endsWith('.json') || file === 'world.json') continue
        const { entries }: { entries: ICountryDetailCode[] } = read('countries/en/' + file)
        const { shapes }: { shapes: { codes: string[]; name?: string; short?: string }[] } = read(
          'maps/' + file,
        )
        index[file.slice(0, -5)] = entries.map((entry) => {
          const matches = shapes.filter((shape) => shape.codes.includes(entry.code))
          const names = matches
            .map((shape) => shape.name)
            .filter((name) => name && name !== entry.name)
          return {
            ...entry,
            short: matches[0]?.short,
            local: names.length ? names.join(' ') : undefined,
          }
        })
      }
      return 'export default ' + JSON.stringify(index)
    },
  }
}

// give each offline photo a stable URL until its contents change
function detailImageRevisions() {
  const directory = fileURLToPath(new URL('./public/images/detail/', import.meta.url))
  const revisions: Record<string, string> = {}

  for (const file of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue
    const path = join(file.parentPath, file.name)
    const key = 'images/detail/' + relative(directory, path).replaceAll('\\', '/')
    revisions[key] = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 16)
  }

  return revisions
}

// keep local dev at root while production builds target GitHub Pages repo path
// https://vite.dev/config/
export default defineConfig(({ command }) => {
  const base = command === 'build' ? '/plate-atlas/' : '/'

  return {
    base,
    define: {
      __APP_VERSION__: JSON.stringify(version),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      __IMAGE_REVISIONS__: command === 'build' ? detailImageRevisions() : {},
    },
    plugins: [
      plateIndex(),
      vue(),
      vueDevTools(),
      tailwindcss(),
      VitePWA({
        // the app controls when a downloaded update takes over
        registerType: 'prompt',
        injectRegister: false,
        manifest: pwaManifest,
        workbox: {
          // register the update message handler synchronously when a waiting worker wakes
          inlineWorkboxRuntime: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          globIgnores: pwaStaticAssetIgnores,
          globPatterns: pwaStaticAssetPatterns,
          navigateFallback: `${base}index.html`,
          runtimeCaching: pwaRuntimeCaching,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
