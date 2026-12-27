import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const data = (file) => new URL('../src/data/' + file, import.meta.url)
const read = (file) => JSON.parse(readFileSync(data(file + '.json'), 'utf8'))
const files = (dir) => readdirSync(data(dir)).map((file) => file.replace(/\.json$/, ''))
const keys = read('current-license-plates').countries.map(({ code }) =>
  code.toLowerCase().replace(/\?$/, ''),
)
const subregions = files('subregions')

test('country index, examples and regional layers stay in sync', () => {
  assert.equal(new Set(keys).size, keys.length)
  assert.ok(keys.length >= 211)
  // These sources have no independent country route.
  assert.deepEqual(
    files('countries/en')
      .filter((k) => !keys.includes(k))
      .sort(),
    ['syr-aanes', 'syr-sig', 'syr-ssg'],
  )
  const mapped = files('maps').filter((k) => k !== 'world')
  for (const key of keys) {
    const details = read('countries/en/' + key)
    assert.equal(mapped.includes(key), !Array.isArray(details), key)
    if (Array.isArray(details)) {
      assert.ok(details.length && details.every((category) => category.images.length), key)
    } else {
      assert.ok(details.format && details.entries.length, key)
      const codes = details.entries.map((entry) => entry.code)
      assert.ok(
        codes.every((code) => typeof code === 'string' && code.trim()),
        key,
      )
      assert.equal(new Set(codes).size, codes.length, key)
    }
  }
  for (const key of subregions) assert.ok(mapped.includes(key), key)
})

test('each local code opens exactly one parent and each child shape belongs to that group', (t) => {
  let total = 0,
    located = 0,
    blanks = 0,
    groupsSeen = 0
  for (const key of keys) {
    const details = read('countries/en/' + key)
    if (Array.isArray(details)) continue
    const entries = new Set(details.entries.map((e) => e.code))
    const country = read('maps/' + key)
    const { shapes } = country
    const groups = details.groups ?? {}
    const layers = subregions.includes(key) ? read('subregions/' + key) : {}
    const root = new Set(shapes.flatMap((s) => s.codes))
    const children = new Set()
    const direct = new Set(root)
    for (const shape of shapes) {
      if (shape.prefix) assert.ok(Object.hasOwn(groups, shape.prefix), key)
      for (const code of shape.related ?? []) assert.ok(entries.has(code), key + '/' + code)
    }
    for (const [id, codes] of Object.entries(groups)) {
      const label = key + '/' + id
      const parents = shapes.filter((s) => (s.prefix ?? s.codes[0] ?? s.id) === id)
      assert.equal(parents.length, 1, label)
      assert.ok(parents[0].path && codes.length, label)
      for (const code of codes) {
        assert.ok(entries.has(code) && !root.has(code) && !children.has(code), label + '/' + code)
        children.add(code)
      }
      groupsSeen++
    }
    for (const [id, layer] of Object.entries(layers)) {
      const label = key + '/' + id
      assert.ok(Object.hasOwn(groups, id) && layer.shapes.length, label)
      for (const shape of layer.shapes) {
        for (const code of shape.codes) {
          assert.ok(groups[id].includes(code), label + '/' + code)
          direct.add(code)
        }
      }
    }
    for (const layer of [country, ...Object.values(layers)]) {
      const routes = new Set()
      for (const [i, shape] of layer.shapes.entries()) {
        const id = shape.id ?? shape.prefix ?? String(i)
        assert.ok(!routes.has(id), key + '/' + id)
        routes.add(id)
        assert.ok(
          shape.x >= 0 && shape.x <= layer.width && shape.y >= 0 && shape.y <= layer.height,
          key + '/' + id,
        )
        if (!shape.codes.length && !shape.prefix) blanks++
      }
    }
    total += entries.size
    located += direct.size
  }
  t.diagnostic(
    `${total} codes, ${located} located, ${groupsSeen} groups, ${blanks} unassigned outlines`,
  )
  // Investigate losses before updating these floors. A new unverified outline may be intentional.
  assert.ok(total >= 5937 && located >= 5352 && groupsSeen >= 71 && blanks <= 81)
})

test('a local series can differ from its parent and a grouping need not claim an issuing border', () => {
  for (const [key, parent, code] of [
    ['ind', 'MH', 'MH-12'],
    ['mya', 'YGN', 'YGN-38'],
    ['nep', 'SUDURPASHCHIM', 'SUDURPASHCHIM 01'],
    ['sn', 'DK', 'DK 01'],
    ['wan', 'FEDERAL CAPITAL TERRITORY', 'ABC'],
    ['mgl', 'УА', 'БН'],
    ['ma', '96644757B69656421663665', '72'],
    ['ri', 'IDN-1233', 'M'],
    ['za', 'WP', 'CCT'],
  ]) {
    assert.ok(read('countries/en/' + key).groups[parent].includes(code))
    assert.ok(!read('maps/' + key).shapes.some((s) => s.codes.includes(code)))
  }
  const { shapes } = read('subregions/ind').MH
  assert.equal(shapes.find((s) => s.codes.includes('MH-12')).name, 'Pune')
  assert.deepEqual(shapes.find((s) => s.name === 'Mumbai').codes, ['MH-01', 'MH-02', 'MH-03'])
  assert.ok(shapes.every((s) => !s.path))
})
