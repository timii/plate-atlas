import { fileURLToPath, URL } from 'node:url'
import { compactMaps } from './scripts/maps/compact'
import { plateAssets } from './scripts/plateAssets'
import { readFileSync, readdirSync } from 'node:fs'
import { version } from './package.json'
import type { Plugin } from 'vite'
import areaAliases from './src/data/area-aliases.json'
import { stateLabel } from './src/utils/germanStates'
import type { MapShape } from './src/components/map/layers'
import type { ICountryDetailCodesWithFormat, ICountryDetailCode } from './src/models/country.model'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { pwaManifest, pwaStaticAssetIgnores, pwaStaticAssetPatterns } from './src/pwa/cachePolicy'

// Keep geographic paths and example photos out of the worldwide search index.
function plateIndex(): Plugin {
  const id = 'virtual:plate-index'
  const places = 'virtual:plate-places'
  return {
    name: 'plate-index',
    resolveId(source) {
      if (source === id || source === places) return '\0' + source
    },
    load(source) {
      if (source !== '\0' + id && source !== '\0' + places) return
      const directory = new URL('./src/data/', import.meta.url)
      const read = (file: string) => {
        const path = fileURLToPath(new URL(file, directory))
        this.addWatchFile(path)
        return JSON.parse(readFileSync(path, 'utf8'))
      }
      const index: Record<string, ICountryDetailCode[]> = {}
      const aliases: Record<string, Record<string, string[]>> = areaAliases
      const names: Record<string, Record<string, { short?: string; local: string }>> = {}
      for (const file of readdirSync(new URL('maps/', directory))) {
        if (!file.endsWith('.json') || file === 'world.json') continue
        const key = file.slice(0, -5)
        const { entries, groups }: ICountryDetailCodesWithFormat = read('countries/en/' + file)
        if (source === '\0' + id) {
          index[key] = entries
          continue
        }

        // share only searchable map labels with detail pages, without importing boundaries
        const { shapes }: { shapes: MapShape[] } = read('maps/' + file)
        for (const entry of entries) {
          const matches = shapes.filter(
            (shape) =>
              shape.codes.includes(entry.code) ||
              (!shape.codes.length &&
                groups?.[shape.prefix ?? shape.id ?? '']?.includes(entry.code)),
          )
          const short = matches[0]?.short
          const labels = new Set(
            matches.flatMap((shape) =>
              [shape.name, shape.state && stateLabel(shape.state)].filter(
                (name) => name && name !== entry.name,
              ),
            ),
          )
          for (const [label, codes] of Object.entries(aliases[key] ?? {})) {
            if (codes.includes(entry.code)) labels.add(label)
          }
          if (short || labels.size) {
            names[key] ??= {}
            names[key][entry.code] = { short, local: [...labels].join(' ') }
          }
        }
      }
      return 'export default ' + JSON.stringify(source === '\0' + id ? index : names)
    },
  }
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
    },
    build: {
      rollupOptions: {
        output: {
          // combine small directories while keeping large map updates independent
          manualChunks(id, { getModuleInfo }) {
            const match = id.match(/\/src\/data\/(countries\/en|maps|subregions)\/([^/]+)\.json$/)
            if (!match || match[2] === 'world') return
            const [, directory, code] = match
            if (directory !== 'countries/en' && (getModuleInfo(id)?.code?.length ?? 0) > 32000)
              return
            return (directory === 'countries/en' ? 'details-' : 'regions-') + code[0]
          },
        },
      },
    },
    plugins: [
      plateAssets(),
      compactMaps(),
      plateIndex(),
      vue(),
      vueDevTools(),
      tailwindcss(),
      VitePWA({
        // the app controls when a downloaded update takes over
        registerType: 'prompt',
        injectRegister: false,
        manifest: pwaManifest,
        strategies: 'injectManifest',
        srcDir: 'src/pwa',
        filename: 'sw.ts',
        injectManifest: {
          globIgnores: pwaStaticAssetIgnores,
          globPatterns: pwaStaticAssetPatterns,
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
