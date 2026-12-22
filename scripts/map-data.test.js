import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const read = (file) =>
  JSON.parse(readFileSync(new URL('../src/data/' + file, import.meta.url), 'utf8'))
const world = read('maps/world.json')
const countries = read('current-license-plates.json').countries.map(({ code }) =>
  code.toLowerCase().replace(/\?$/, ''),
)

test('each country has one world map target', () => {
  assert.deepEqual(world.shapes.flatMap((shape) => shape.codes).sort(), [...countries].sort())
})

test('regional boundaries reference existing plate codes', () => {
  for (const file of readdirSync(new URL('../src/data/maps/', import.meta.url))) {
    if (file === 'world.json') continue

    assert.ok(countries.includes(file.slice(0, -5)), file)
    const entries = read('countries/en/' + file).entries
    const codes = new Set(entries.map((area) => area.code))
    const { shapes, width, height, outline } = read('maps/' + file)
    assert.ok(
      shapes.some((shape) => shape.codes.length || shape.prefix),
      file,
    )

    for (const shape of shapes) {
      if (outline) {
        assert.equal(shape.path, undefined, file)
        assert.ok(shape.name && shape.codes.length, file)
      } else {
        assert.match(shape.path, /^M[\d MZ]+Z$/, file)
        if (!shape.codes.length && !shape.prefix) assert.ok(shape.name, file)
      }
      assert.ok(shape.x >= 0 && shape.x <= width && shape.y >= 0 && shape.y <= height, file)
      if (shape.prefix) {
        assert.ok(
          entries.some((area) => area.code.startsWith(shape.prefix)),
          file,
        )
        assert.equal(shape.codes.length, 0, file)
      }
      for (const code of shape.codes) assert.ok(codes.has(code), file + ' / ' + code)
    }
  }
})

test('province outlines do not stand in for local issuing areas', () => {
  const mapped = read('maps/ri.json').shapes.flatMap((shape) => shape.codes)
  assert.ok(mapped.includes('DK'))
  // Banten shares its cities with the Jakarta registration area.
  for (const code of ['A', 'M', 'L', 'AE']) assert.ok(!mapped.includes(code))
  assert.ok(read('maps/cn.json').shapes.every((shape) => shape.prefix && !shape.codes.length))
})

test('every country with regional codes has a regional lookup', () => {
  const keys = countries.filter((key) =>
    Array.isArray(read('countries/en/' + key + '.json').entries),
  )
  const locations = []
  for (const key of keys) {
    const layer = read('maps/' + key + '.json')
    if (layer.outline) {
      assert.match(layer.outline, /^M[\d MZ]+Z$/)
      locations.push(key)
    }
  }
  assert.deepEqual(locations.sort(), ['ci', 'gr', 'n', 'nam', 'rl', 'uk'])
  assert.ok(read('countries/en/ci.json').entries.every((e) => e.kind === 'historical'))
})

test('German city exceptions, shared districts and special plates remain distinct', () => {
  const { shapes, borders } = read('maps/d.json')
  const districts = JSON.parse(readFileSync(new URL('./maps/districts.json', import.meta.url)))
  assert.match(borders, /^M/)
  assert.equal(shapes.length, Object.keys(districts).length)
  assert.equal(new Set(shapes.map((s) => s.id)).size, shapes.length)
  for (const s of shapes) {
    assert.ok(s.state && s.name && s.primary)
    assert.equal(s.primary, s.codes[0])
    assert.deepEqual(s.codes, districts[s.id])
  }
  const ids = (code) =>
    shapes
      .filter((s) => s.codes.includes(code))
      .map((s) => s.id)
      .sort()
  for (const entry of read('countries/en/d.json').entries) {
    assert.equal(ids(entry.code).length === 0, entry.kind === 'special', entry.code)
  }
  assert.deepEqual(ids('OS'), ['03404', '03459'])
  assert.deepEqual(ids('H'), ['03241'])
  for (const code of ['LDK', 'DIL', 'WZ']) assert.deepEqual(ids(code), ['06532'])
  assert.deepEqual(ids('DD'), ['14612'])
  assert.deepEqual(ids('EF'), ['16051'])
  assert.deepEqual(ids('NB'), ['13071107'])
  assert.deepEqual(ids('MSE'), ['13071'])
  assert.deepEqual(ids('HGW'), ['13075039'])
  assert.deepEqual(ids('VG'), ['13075'])
})

test('jurisdictions and additional matches use the expected place identifiers', () => {
  for (const key of ['bht', 'j', 'hr']) {
    const assigned = read('maps/' + key + '.json').shapes.flatMap((s) => s.codes)
    assert.deepEqual(
      assigned.sort(),
      read('countries/en/' + key + '.json')
        .entries.map((e) => e.code)
        .sort(),
    )
  }
  const codes = (key, id) => read('maps/' + key + '.json').shapes.find((s) => s.id === id).codes
  assert.deepEqual(codes('afg', 'AFG-1753'), ['DYK'])
  assert.deepEqual(codes('kh', 'KHM-1787'), ['KAMPONG SPEU'])
  assert.deepEqual(codes('vn', 'VNM-497'), ['39', '60'])
  assert.deepEqual(codes('vn', 'VNM-451'), ['97'])
  assert.deepEqual(codes('vn', 'VNM-461'), ['89'])
})
