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
      if (!shape.path) {
        assert.ok(outline || shapes.some((s) => s.path), file)
        assert.ok(
          !shapes.some((s) => s.path && s.codes.some((code) => shape.codes.includes(code))),
          file,
        )
        assert.equal(shape.path, undefined, file)
        assert.ok(shape.name && shape.codes.length, file)
      } else {
        assert.ok(!outline, file)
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
  assert.deepEqual(locations.sort(), [
    'al',
    'bru',
    'ci',
    'gr',
    'lar',
    'n',
    'nam',
    'rks',
    'rl',
    's',
    'uk',
  ])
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
})

test('Polish cities and counties are separate, with no guessed Warsaw or historical borders', () => {
  const regions = read('subregions/pl.json')
  const { groups, entries } = read('countries/en/pl.json')
  const parents = read('maps/pl.json').shapes.map((shape) => shape.codes[0])
  assert.deepEqual(Object.keys(regions).sort(), parents.sort())
  const assigned = new Map()
  for (const [prefix, layer] of Object.entries(regions)) {
    for (const shape of layer.shapes) {
      assert.match(shape.path, /^M[\d MZ]+Z$/)
      if (!shape.codes.length) assert.ok(shape.name)
      for (const code of shape.codes) {
        assert.ok(groups[prefix].includes(code), code)
        assert.ok(!assigned.has(code), code)
        assigned.set(code, shape.id)
      }
    }
  }
  assert.equal(assigned.get('KR'), '1261')
  assert.equal(assigned.get('KRA'), '1206')
  const warsaw = regions.W.shapes.find((shape) => shape.id === '1465')
  assert.equal(warsaw.city, 'Warsaw')
  assert.deepEqual(warsaw.codes, 'WA WB WD WE WF WH WI WJ WK WN WT WU WW WX WY AE'.split(' '))
  assert.equal(assigned.size, 439)
  const local = entries.filter((e) => e.code.length > 1)
  for (const code of warsaw.codes)
    assert.ok(
      local.some((e) => e.code === code && e.name.includes('Warsaw')),
      code,
    )
  assert.deepEqual(
    local
      .map((e) => e.code)
      .filter((code) => !assigned.has(code))
      .sort(),
    ['STY'],
  )
})

test('shared registration zones distinguish Lima and Callao from Jakarta town markers', () => {
  const shape = (key, id) => read('maps/' + key + '.json').shapes.find((s) => s.id === id)
  assert.deepEqual(shape('rcb', 'COG-4855').codes, ['4'])
  assert.deepEqual(shape('ri', 'IDN-1227').codes, [])
  assert.deepEqual(shape('ri', 'IDN-1227').related, ['B'])
  assert.deepEqual(
    read('maps/ri.json')
      .shapes.filter((s) => s.codes.includes('B'))
      .map((s) => s.name),
    ['Jakarta', 'Tangerang', 'South Tangerang', 'Bekasi', 'Depok'],
  )
  for (const id of ['PER-591', 'PER-587', 'PER-3505'])
    assert.deepEqual(shape('pe', id).codes, ['A', 'B', 'C', 'D', 'F'])
})

test('Locality layers contain town markers only, and Chinese codes have a single parent', () => {
  for (const key of ['mal', 'za']) {
    const entries = read('countries/en/' + key + '.json').entries
    for (const [prefix, layer] of Object.entries(read('subregions/' + key + '.json'))) {
      assert.ok(read('maps/' + key + '.json').shapes.some((s) => s.codes.includes(prefix)))
      assert.match(layer.outline, /^M[\d MZ]+Z$/)
      for (const s of layer.shapes) {
        assert.ok(s.name && s.codes.length && !s.path)
        assert.ok(s.x >= 0 && s.x <= layer.width && s.y >= 0 && s.y <= layer.height)
        for (const code of s.codes) {
          const area = entries.find((e) => e.code === code)
          assert.ok(area && (area.name.includes(s.name) || area.alias?.includes(s.name)), code)
          assert.ok(key === 'mal' ? code.startsWith(prefix) : area.name.includes('(Western Cape'))
        }
      }
    }
  }
  const provinces = read('maps/cn.json').shapes
  for (const entry of read('countries/en/cn.json').entries) {
    assert.equal(provinces.filter((p) => entry.code.startsWith(p.prefix)).length, 1)
  }
})

test('city markers keep capital codes separate from the surrounding regions', () => {
  for (const [country, name, codes] of [
    ['bh', 'Belmopan', ['BMP']],
    ['tm', 'Ashgabat', ['AG']],
    [
      'ir',
      'Tehran',
      read('countries/en/ir.json')
        .entries.filter((e) => e.name.startsWith('Tehran City'))
        .map((e) => e.code),
    ],
  ]) {
    const { shapes } = read('maps/' + country + '.json')
    const marker = shapes.find((s) => s.name === name)
    assert.ok(marker && !marker.path, name)
    assert.deepEqual(marker.codes, codes)
    assert.ok(shapes.some((s) => s.path))
    assert.ok(!shapes.some((s) => s.path && s.codes.some((code) => codes.includes(code))))
    if (country === 'ir') {
      assert.equal(marker.city, name)
      assert.equal(marker.codes.length, 14)
    }
  }
})

test('Naypyidaw has its own territory separate from Mandalay', () => {
  const { shapes } = read('maps/mya.json')
  assert.equal(shapes.length, 15)
  assert.deepEqual(shapes.find((s) => s.id === '13')?.codes, ['MDY'])
  const territory = shapes.find((s) => s.codes.includes('NPW'))
  assert.ok(territory?.path)
  assert.deepEqual(territory.codes, ['NPW'])
  assert.ok(shapes.some((s) => s.codes.includes('MDY') && s.path !== territory.path))
})

test('Norwegian nationwide electric vehicle codes do not point to Oslo or another town', () => {
  const { shapes } = read('maps/n.json')
  const { entries } = read('countries/en/n.json')
  const oslo = shapes.find((s) => s.name === 'Oslo')
  assert.deepEqual(
    oslo.codes,
    entries.filter((e) => e.name === 'Oslo').map((e) => e.code),
  )
  assert.equal(oslo.codes.length, 20)
  const special = entries.filter((e) => e.kind === 'special')
  assert.equal(special.length, 23)
  assert.equal(special.filter((e) => e.name.startsWith('Electric')).length, 20)
  for (const entry of special) {
    assert.match(entry.name, /nationwide/)
    assert.ok(!shapes.some((s) => s.codes.includes(entry.code)))
  }
})
