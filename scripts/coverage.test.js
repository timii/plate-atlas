import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { codeCoverage, countCoverage } from '../src/components/map/coverage.js'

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
      for (const group of details.examples ?? []) {
        for (const image of group.images) {
          if (image.areaCode) assert.ok(codes.includes(image.areaCode), key + '/' + image.areaCode)
        }
      }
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
    const coverage = codeCoverage(details, country, layers)
    const counts = countCoverage(coverage)
    assert.equal(counts.boundary + counts.marker, direct.size, key)
    assert.equal(
      Object.values(counts).reduce((a, b) => a + b, 0),
      details.entries.filter((entry) => entry.kind !== 'reference').length,
      key,
    )
    total += coverage.size
    located += direct.size
  }
  t.diagnostic(
    `${total} codes, ${located} located, ${groupsSeen} groups, ${blanks} unassigned outlines`,
  )
  // Investigate losses before updating these floors. A new unverified outline may be intentional.
  assert.ok(total >= 6592 && located >= 6479 && groupsSeen >= 102 && blanks <= 48)
})

test('Russian-issued codes retain their history and leave the Ukrainian series intact', () => {
  const regions = read('maps/rus').shapes
  assert.deepEqual(
    regions.filter((s) => s.codes.includes('82')).map((s) => s.id),
    ['RUS-283'],
  )
  assert.deepEqual(regions.find((s) => s.id === 'RUS-5482').codes, ['92'])
  assert.ok(regions.some((s) => s.codes.includes('41')))
  const entries = read('countries/en/rus').entries
  assert.match(entries.find((e) => e.code === '82').name, /Crimea, Ukraine.*Koryak/)
  assert.match(entries.find((e) => e.code === '92').name, /Sevastopol, Ukraine/)
  const ukraine = read('maps/ua').shapes.flatMap((s) => s.codes)
  for (const code of ['AK', 'MA', 'TK', 'MK', 'CH', 'IH', 'OH', 'PH'])
    assert.ok(ukraine.includes(code))
})

test('shared series and town references do not imply district-wide coverage', () => {
  const libya = read('maps/lar')
  assert.ok(libya.outline && libya.shapes.every((s) => !s.path))
  const locations = new Map(libya.shapes.map((s) => [s.codes[0], s.name]))
  assert.equal(locations.size, read('countries/en/lar').entries.length)
  assert.equal(locations.get('11'), 'Brak')
  assert.equal(locations.get('37'), 'Tiji')
  assert.equal(locations.get('45'), 'Jarjar Ummah')
  assert.equal(locations.get('55'), 'Tamsan')
  const towns = read('maps/bh').shapes.filter((s) => !s.path)
  assert.equal(towns.length, 8)
  assert.equal(towns.find((s) => s.codes.includes('SE')).id, '3581143')
  assert.equal(towns.find((s) => s.codes.includes('SP')).id, '3581164')
  const shared = read('maps/n').shapes.filter((s) => s.codes.includes('BL'))
  assert.deepEqual(
    shared.map((s) => s.name),
    ['Asker', 'Bærum'],
  )
  assert.deepEqual(shared[0].codes, shared[1].codes)
  assert.equal(shared[0].codes.length, 13)
  const delhi = read('subregions/ind').DL.shapes
  assert.equal(delhi.length, 13)
  assert.deepEqual(delhi.find((s) => s.name === 'Rohini').codes, ['DL-11', 'DL-13'])
  assert.deepEqual(delhi.find((s) => s.name === 'Burari').codes, ['DL-12'])
  assert.deepEqual(
    delhi.filter((s) => s.codes.includes('DL-02')).map((s) => s.name),
    ['Jam Nagar House', 'Kirby Place'],
  )
  assert.ok(!delhi.some((s) => ['Vasant Vihar', 'Surajmal Vihar'].includes(s.name)))
  assert.equal(delhi.find((s) => s.codes.includes('DL-11')).name, 'Rohini')
})

test('a local series can differ from its parent and a grouping need not claim an issuing border', () => {
  for (const [key, parent, code] of [
    ['ind', 'MH', 'MH-12'],
    ['ind', 'KL', 'KL-15'],
    ['ind', 'DL', 'DL-13'],
    ['mya', 'YGN', 'YGN-38'],
    ['nep', 'SUDURPASHCHIM', 'SUDURPASHCHIM 01'],
    ['nep', 'BAGMATI', 'BAGMATI 02'],
    ['sn', 'DK', 'DK 01'],
    ['wan', 'FEDERAL CAPITAL TERRITORY', 'ABC'],
    ['wan', 'LAGOS', 'KJA'],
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

test('Greek islands and split prefectures use separate towns and keep special series off the map', () => {
  const { shapes } = read('maps/gr')
  const towns = (code) => shapes.filter((s) => s.codes.includes(code)).map((s) => s.name)
  assert.deepEqual(towns('ΑΧ'), ['Patras'])
  for (const code of ['ΖΕ', 'ΖΙ', 'ΖΟ']) assert.deepEqual(towns(code), ['Athens'])
  assert.deepEqual(towns('NX'), ['Thessaloniki'])
  assert.deepEqual(towns('ΚΧ'), ['Kos'])
  assert.deepEqual(towns('ΡΚ'), ['Rhodes'])
  assert.deepEqual(towns('ΜΗ'), ['Myrina'])
  assert.deepEqual(towns('ΜΤ'), ['Mytilene'])
  assert.deepEqual(towns('ΜΕ'), ['Messolonghi'])
  assert.deepEqual(towns('ΑΙ'), ['Agrinio'])
  const special = read('countries/en/gr').entries.filter((e) => !towns(e.code).length)
  assert.deepEqual(
    special.map((e) => e.code),
    ['EK', 'ΙΑ', 'ΝΧ', 'ΤΑ'],
  )
  assert.ok(special.every((e) => e.kind === 'special'))
})

test('local towns stay within their group and do not claim registration boundaries', () => {
  const towns = (key, group, code) =>
    read('subregions/' + key)
      [group].shapes.filter((s) => !s.path && s.codes.includes(code))
      .map((s) => s.name)
  assert.deepEqual(towns('ind', 'KL', 'KL-05'), ['Kottayam'])
  assert.deepEqual(towns('ind', 'KL', 'KL-15'), [])
  assert.deepEqual(towns('ind', 'KL', 'KL-77'), ['Perambra'])
  assert.deepEqual(towns('ind', 'KL', 'KL-07'), ['Kakkanad'])
  assert.deepEqual(towns('nep', 'KOSHI', 'KOSHI 01'), ['Birtamod'])
  assert.deepEqual(towns('nep', 'SUDURPASHCHIM', 'SUDURPASHCHIM 03'), ['Dipayal'])
  assert.deepEqual(towns('ps', 'L', 'N'), ['Yatta'])
  assert.deepEqual(towns('wan', 'RIVERS', 'NCH'), ['Ogale'])
  assert.equal(new Set(read('subregions/wan').RIVERS.shapes.flatMap((s) => s.codes)).size, 23)
  assert.deepEqual(towns('ind', 'MH', 'MH-48'), ['Virar'])
  assert.deepEqual(towns('wan', 'LAGOS', 'KJA'), ['Ikeja'])
  assert.deepEqual(towns('wan', 'LAGOS', 'EKY'), ['Ikoyi'])
  assert.deepEqual(towns('wan', 'LAGOS', 'KTU'), [])
  assert.deepEqual(towns('wan', 'LAGOS', 'AGL'), ['Ajegunle'])
  assert.deepEqual(towns('wan', 'LAGOS', 'KSF'), ['Ojota'])
  assert.deepEqual(towns('wan', 'LAGOS', 'JJJ'), ['Ojo'])
  assert.deepEqual(towns('wan', 'FEDERAL CAPITAL TERRITORY', 'ABC'), ['Abuja'])
  assert.deepEqual(towns('mgl', 'УА', 'НА'), ['Nalaikh'])
  assert.deepEqual(towns('mgl', 'УА', 'БН'), ['Baganuur'])
  assert.deepEqual(towns('ri', 'IDN-1233', 'M'), ['Bangkalan', 'Sampang', 'Pamekasan', 'Sumenep'])
  assert.deepEqual(towns('ri', 'IDN-1233', 'L'), ['Surabaya'])
})

test('only documented Myanmar townships are selectable inside the regional outline', () => {
  const layers = read('subregions/mya')
  const entries = read('countries/en/mya').entries
  const townships = {}
  assert.equal(Object.keys(layers).length, 15)
  for (const [prefix, layer] of Object.entries(layers)) {
    assert.ok(layer.outline && layer.frame.length === 4)
    for (const shape of layer.shapes) {
      const [code] = shape.codes
      assert.equal(shape.codes.length, 1)
      assert.ok(code.startsWith(prefix + '-'))
      assert.ok(!townships[code])
      assert.ok(entries.find((e) => e.code === code).alias)
      townships[code] = shape.name
    }
  }
  assert.deepEqual(townships, {
    'AYY-5': 'Pathein',
    'BGO-2': 'Taungoo',
    'CHN-9': 'Hakha',
    'KCN-16': 'Myitkyina',
    'KYH-7': 'Loikaw',
    'KYN-4': 'Hpa-An',
    'MDY-17': 'Patheingyi',
    'MDY-18': 'Amarapura',
    'MGY-12': 'Magway',
    'MON-4': 'Mawlamyine',
    'NPW-1': 'Za Bu Thi Ri',
    'RKE-5': 'Sittwe',
    'SGG-28': 'Monywa',
    'SHN-18': 'Taunggyi',
    'TNI-3': 'Dawei',
    'YGN-13': 'Dagon Myothit (North)',
    'YGN-38': 'Dagon',
  })
})

test('Senegal decree codes share a region with directory variants and leave departments open', () => {
  const regions = read('maps/sn')
  const details = read('countries/en/sn')
  for (const [code, variant] of [
    ['DL', 'DB'],
    ['KF', 'KA'],
    ['KG', 'KE'],
    ['SD', 'SE'],
  ]) {
    const shape = regions.shapes.find((s) => s.codes.includes(variant))
    assert.deepEqual(shape.codes, [code, variant])
  }
  const coverage = codeCoverage(details, regions, {})
  for (const code of ['DK 01', 'DK 04']) assert.equal(coverage.get(code), 'parent')
})

test('coverage distinguishes missing geography from references and special plates', () => {
  const report = (key) =>
    codeCoverage(
      read('countries/en/' + key),
      read('maps/' + key),
      subregions.includes(key) ? read('subregions/' + key) : {},
    )
  assert.equal(report('uk').has('NF'), false)
  const france = report('f')
  assert.equal(france.size, 101)
  assert.equal(france.has('989'), false)
  for (const code of ['YGN-9', 'YGN-22', 'YGN-36', 'YGN-41', 'YGN-44'])
    assert.equal(report('mya').get(code), 'parent')
  const india = report('ind')
  assert.equal(india.get('DL'), 'boundary')
  assert.equal(india.get('DL-11'), 'marker')
  assert.equal(india.get('KL-15'), 'special')
  assert.equal(india.get('KL-77'), 'marker')
  assert.equal(report('a').get('FB'), 'historical')
  assert.equal(report('n').get('EL'), 'special')
  assert.equal(report('n').get('BL'), 'marker')
  assert.equal(report('lar').get('11'), 'marker')
  assert.equal(report('ma').get('89'), 'unresolved')
  assert.equal(countCoverage(report('nep'), read('countries/en/nep').groups.KOSHI).marker, 6)
})
