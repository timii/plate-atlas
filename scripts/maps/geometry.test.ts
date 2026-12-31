import assert from 'node:assert/strict'
import { test } from 'vitest'
import { project, townLayer, type MappedArea } from './geometry'

function district(id: string, west: number): MappedArea {
  return {
    type: 'Feature',
    properties: { id, codes: [id], state: id },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [west, 0],
          [west, 1],
          [west + 1, 1],
          [west + 1, 0],
          [west, 0],
        ],
      ],
    },
  }
}

test('projection merges adjacent parts of a district and preserves the state border', () => {
  const { layer } = project([district('A', 0), district('B', 2), district('A', 1)], 1)
  assert.deepEqual(
    layer.shapes.map((shape) => shape.codes),
    [['A'], ['B']],
  )
  assert.equal(layer.shapes[0].path?.match(/M/g)?.length, 1)
  assert.ok(layer.borders)
  assert.ok(layer.shapes[0].x < layer.shapes[1].x)
})

test('town markers share the outline projection and preserve leading zeros in IDs', () => {
  const layer = townLayer(district('A', 0), 'A', { Town: ['001', 0.25, 0.75, ['AB']] }, 1)
  assert.ok(layer.outline)
  assert.deepEqual(layer.shapes, [
    { id: '001', name: 'Town', codes: ['AB'], x: 1000, y: 1000, r: 0 },
  ])
})
