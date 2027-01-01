import assert from 'node:assert/strict'
import { test } from 'vitest'
import { continentLayer, type MapLayer } from '../../src/components/map/layers'
import { normalizeCountryCode } from '../../src/utils/favoriteStorage'
import { files, overview, readLayers, readMap } from '../data'
import { compactLayer } from './compact'

function paths(layer: MapLayer) {
  return [layer.outline, layer.borders, ...layer.shapes.map((shape) => shape.path)]
}

// decode each ring independently so closing one never moves the next anchor
function expand(path: string) {
  return path.replace(/M(\d+) (\d+)l([-\d ]+)/g, (_, x: string, y: string, line: string) => {
    const offsets = line.split(' ').map(Number)
    const points = [Number(x), Number(y)]
    for (const delta of offsets) points.push(points[points.length - 2] + delta)
    return 'M' + points.join(' ')
  })
}

test('map compression preserves every vertex, ring and border', () => {
  const layers = [
    ...files('maps').map(readMap),
    ...files('subregions').flatMap((key) => Object.values(readLayers(key))),
  ]
  for (const layer of layers) {
    const before = paths(layer)
    compactLayer(layer)
    const after = paths(layer)
    for (const [index, path] of after.entries()) {
      if (path)
        assert.ok(expand(path) === before[index], 'coordinate mismatch in ' + path.slice(0, 40))
    }
  }
})

test('the Pacific projection can still shift every absolute coordinate', () => {
  const keys = new Set(
    overview()
      .countries.filter((c) => c.continent === 'Oceania')
      .map((c) => normalizeCountryCode(c.code)),
  )
  const world = readMap('world')
  const before = continentLayer(world, 'Oceania', keys)
  compactLayer(world, true)
  assert.deepEqual(continentLayer(world, 'Oceania', keys).shapes, before.shapes)
  assert.ok(world.shapes.some((shape) => shape.path?.includes('l')))
})
