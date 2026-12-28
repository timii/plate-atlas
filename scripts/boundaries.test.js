import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (file) =>
  JSON.parse(readFileSync(new URL('../src/data/' + file + '.json', import.meta.url), 'utf8'))

// Apply the SVG even-odd rule so city enclaves are excluded from surrounding regions.
function contains(path, x, y) {
  let inside = false
  for (const ring of path.match(/M[\d ]+Z/g)) {
    const points = ring.slice(1, -1).split(' ').map(Number)
    for (let i = 2; i < points.length; i += 2) {
      const [x0, y0, x1, y1] = points.slice(i - 2, i + 2)
      if (y0 > y !== y1 > y && x < x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)) inside = !inside
    }
  }
  return inside
}

test('updated outlines contain their regional seats and exclude separate cities', () => {
  // GeoNames city centers projected into the committed map coordinate systems.
  const seats = {
    dz: { '01': [1621, 2028], 49: [1723, 1722], 51: [2657, 586], 56: [3513, 2758] },
    rmm: { BKO: [1035, 3133], MNK: [3551, 2296], DTZ: [2254, 2527], BGA: [2094, 2693] },
    kz: {
      '01': [2445, 623],
      '02': [2981, 1783],
      17: [2264, 1920],
      18: [3308, 734],
      19: [3124, 1525],
      20: [2079, 1118],
    },
  }
  for (const [country, locations] of Object.entries(seats)) {
    const { shapes } = read('maps/' + country)
    const { entries } = read('countries/en/' + country)
    assert.deepEqual(shapes.flatMap((s) => s.codes).sort(), entries.map((e) => e.code).sort())
    for (const [code, [x, y]] of Object.entries(locations)) {
      const matches = shapes.filter((s) => contains(s.path, x, y))
      assert.deepEqual(
        matches.map((s) => s.codes[0]),
        [code],
        country + '/' + code,
      )
    }
  }
})

test('France places five overseas department insets below the 96 metropolitan departments', () => {
  const { shapes, width, height } = read('maps/f')
  const insets = shapes.slice(96)
  assert.deepEqual(
    insets.flatMap((s) => s.codes),
    ['971', '972', '973', '974', '976'],
  )
  for (const [index, shape] of insets.entries()) {
    assert.ok(contains(shape.path, shape.x, shape.y))
    for (const [, x, y] of shape.path.matchAll(/(\d+) (\d+)/g)) {
      assert.equal(Math.floor((x * insets.length) / width), index)
      assert.ok(y > 4000 && y <= height)
    }
  }
})

test('Ambergris Caye includes the San Pedro marker within Belize District', () => {
  const { shapes } = read('maps/bh')
  const marker = shapes.find((shape) => shape.codes.includes('SP'))
  const district = shapes.find((shape) => shape.codes.includes('BZ'))
  assert.equal(marker.id, '3581164')
  assert.ok(contains(district.path, marker.x, marker.y))
})
