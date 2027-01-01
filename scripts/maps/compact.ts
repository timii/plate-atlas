import type { Plugin } from 'vite'
import type { LocalLayers, MapLayer } from '../../src/components/map/layers'
import { normalizeCountryCode } from '../../src/utils/favoriteStorage'
import { overview, readDetails } from '../data'

// keep every subpath anchor absolute and express the following vertices as relative lines
export function compactPath(path: string) {
  return path.replace(/M(\d+) (\d+)((?: \d+ \d+)+)/g, (_, x: string, y: string, points: string) => {
    const previous = [Number(x), Number(y)]
    const offsets = points
      .trim()
      .split(' ')
      .map((point, index) => {
        const axis = index % 2
        const delta = Number(point) - previous[axis]
        previous[axis] = Number(point)
        return delta
      })
    return 'M' + x + ' ' + y + 'l' + offsets.join(' ')
  })
}

const pacific = new Set(
  overview()
    .countries.filter((c) => c.continent === 'Oceania')
    .map((c) => normalizeCountryCode(c.code)),
)

export function compactLayer(layer: MapLayer, world = false) {
  if (layer.borders) layer.borders = compactPath(layer.borders)
  if (layer.outline) layer.outline = compactPath(layer.outline)
  for (const shape of layer.shapes) {
    // the Pacific projection shifts absolute x coordinates across the date line
    if (world && shape.codes.some((code) => pacific.has(code))) continue
    if (shape.path) shape.path = compactPath(shape.path)
  }
}

export function compactMaps(): Plugin {
  return {
    name: 'compact-map-paths',
    enforce: 'pre',
    transform(source, id) {
      const match = id.match(/\/src\/data\/(maps|subregions)\/([^/]+)\.json$/)
      if (!match) return
      const [, kind, code] = match
      if (kind === 'subregions') {
        const layers: LocalLayers = JSON.parse(source)
        for (const layer of Object.values(layers)) compactLayer(layer)
        return JSON.stringify(layers)
      }
      if (code !== 'world') {
        const details = readDetails(code)
        // contextLayer reads absolute coordinates to frame the selected parent
        if (!Array.isArray(details) && details.groups) return
      }
      const layer: MapLayer = JSON.parse(source)
      compactLayer(layer, code === 'world')
      return JSON.stringify(layer)
    },
  }
}
