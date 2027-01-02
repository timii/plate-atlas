import assert from 'node:assert/strict'
import { test } from 'vitest'
import { readDirectory, readLayers, readMap, legacyCodes, required } from './data'
import { config } from './maps/config'

// Apply the SVG even-odd rule so city enclaves are excluded from surrounding regions.
function contains(path: string | undefined, x: number, y: number) {
  assert.ok(path)
  let inside = false
  for (const ring of required(path.match(/M[\d ]+Z/g))) {
    const points = ring.slice(1, -1).split(' ').map(Number)
    // Z closes the ring even when the file omits a repeated first vertex.
    for (let i = 0; i < points.length; i += 2) {
      const x0 = points[(i + points.length - 2) % points.length],
        y0 = points[(i + points.length - 1) % points.length]
      const x1 = points[i],
        y1 = points[i + 1]
      if (y0 > y !== y1 > y && x < x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)) inside = !inside
    }
  }
  return inside
}

test('Nakhchivan distinguishes the former republic series from city and district codes', () => {
  const areas = readMap('az').shapes.filter((shape) => shape.codes.includes('85'))
  assert.deepEqual(areas.map((shape) => shape.codes[0]).sort(), [
    '67',
    '68',
    '69',
    '71',
    '72',
    '73',
    '74',
    '75',
  ])
  assert.deepEqual(areas.find((shape) => shape.codes.includes('70'))?.codes, ['75', '70', '85'])
  for (const code of ['70', '85'])
    assert.equal(
      required(readDirectory('az').entries.find((entry) => entry.code === code)).kind,
      'historical',
    )
})

test('the capital layer includes Baganuur as a separate exclave in both views', () => {
  const { УА: local } = readLayers('mgl')
  const district = local.shapes.find((s) => s.codes.includes('БН'))
  assert.ok(district)
  assert.ok(contains(local.outline, district.x, district.y))
  const capital = readMap('mgl').shapes.find((s) => s.codes.includes('УА'))
  assert.ok(capital)
  assert.equal(capital.path?.match(/M/g)?.length, 3)
})

test('the 2026 Sardinian stickers follow the plate decree, including SU instead of statistical CI', () => {
  const provinces = readMap('i').shapes
  assert.equal(provinces.length, 110)
  const expected = {
    'ITA-5375': 'OT',
    'ITA-5377': 'OG',
    'ITA-5372': 'VS',
    'ITA-5371': 'SU',
    46: 'Roma',
  }
  for (const [id, code] of Object.entries(expected)) {
    assert.deepEqual(provinces.find((s) => s.id === id)?.codes, [code])
  }
})

test('district seats stay in the correct registration areas across boundary revisions', () => {
  for (const [key, x, y, codes] of [
    ['az', 1214, 2105, ['41']], // Lachin, mislabeled Lankaran in Natural Earth
    ['az', 2786, 2930, ['42']],
    ['mw', 636, 285, ['KA']], // Karonga, mislabeled Chitipa
    ['mw', 303, 166, ['CP']],
    ['eth', 2436, 1506, ['HR (ሐረ)']],
    ['tj', 1166, 495, ['02', '06']],
    ['yv', 1696, 1356, ['W']],
    ['kg', 1293, 1348, ['02']],
    ['kh', 2508, 2143, ['TBOUNG KHMUM']],
    ['kh', 2361, 2080, ['KAMPONG CHAM']],
    ['gh', 810, 2226, ['BT']],
    ['gh', 572, 2381, ['BR', 'BW']],
    ['gh', 455, 2715, []], // Goaso in Ahafo, outside the two Bono regions
    ['png', 452, 1103, ['T']],
    ['png', 826, 1116, ['JWK']],
    ['wag', 186, 507, ['KM']],
    ['wag', 314, 498, ['BJL']],
    ['yar', 3837, 2058, ['22']],
    ['ua', 1855, 645, ['AA', 'KA', 'TT', 'KK']],
    ['ua', 2649, 2488, ['AK', 'MA', 'TK', 'MK']],
    ['ua', 2518, 2605, ['CH', 'IH', 'OH', 'PH']],
    ['ua', 417, 852, ['BC', 'HC', 'CC', 'EC']],
  ] as const) {
    const matches = readMap(key).shapes.filter((s) => s.path && contains(s.path, x, y))
    assert.deepEqual(
      matches.map((s) => s.codes),
      [codes],
      key + ' / ' + x + ' ' + y,
    )
  }
})

test('former Brong-Ahafo registrations are searchable without claiming a modern extent', () => {
  const ba = readDirectory('gh').entries.find((entry) => entry.code === 'BA')
  assert.ok(ba)
  assert.equal(ba.kind, 'historical')
  assert.match(required(ba.alias), /Techiman/)
  assert.ok(!readMap('gh').shapes.some((shape) => shape.codes.includes('BA')))
})

test('Ukraine has four prefixes per area and all old spellings resolve to live codes', () => {
  const { shapes } = readMap('ua')
  const codes = new Set(shapes.flatMap((s) => s.codes))
  assert.equal(shapes.length, 27)
  assert.equal(codes.size, 108)
  assert.ok(shapes.every((s) => s.codes.length === 4))
  for (const [old, current] of Object.entries(legacyCodes())) {
    assert.ok(!codes.has(old) && codes.has(current), old)
  }
})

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
    const { shapes } = readMap(country)
    const { entries } = readDirectory(country)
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
  const { shapes, width, height } = readMap('f')
  const insets = shapes.slice(96)
  assert.deepEqual(
    insets.flatMap((s) => s.codes),
    ['971', '972', '973', '974', '976'],
  )
  for (const [index, shape] of insets.entries()) {
    assert.ok(contains(shape.path, shape.x, shape.y))
    assert.ok(shape.path)
    for (const [, x, y] of shape.path.matchAll(/(\d+) (\d+)/g)) {
      assert.equal(Math.floor((Number(x) * insets.length) / width), index)
      assert.ok(Number(y) > 4000 && Number(y) <= height)
    }
  }
})

test('Ambergris Caye includes the San Pedro marker within Belize District', () => {
  const { shapes } = readMap('bh')
  const marker = shapes.find((shape) => shape.codes.includes('SP'))
  const district = shapes.find((shape) => shape.codes.includes('BZ'))
  assert.ok(marker && district)
  assert.equal(marker.id, '3581164')
  assert.ok(contains(district.path, marker.x, marker.y))
})

test('Guinea and Peru keep the corrected passenger codes on the corresponding map regions', () => {
  const place = (key: string, code: string) =>
    required(readDirectory(key).entries.find((entry) => entry.code === code)).name
  assert.match(place('rg', '02'), /Conakry/)
  assert.match(place('rg', '05'), /Kindia/)
  // the capital occupies the small coastal enclave, separate from the surrounding Kindia region
  const capital = readMap('rg').shapes.reduce((a, b) => (a.r < b.r ? a : b))
  assert.deepEqual(capital.codes, ['02'])

  assert.match(place('pe', 'I'), /Ayacucho/)
  assert.match(place('pe', 'W'), /Huancavelica/)
  assert.match(place('pe', 'Y'), /^Ica /)
  const regions = readMap('pe').shapes
  const count = (code: string) => regions.filter((shape) => shape.codes.includes(code)).length
  assert.deepEqual(['I', 'W', 'Y'].map(count), [1, 4, 1])
})

test('Vietnam groups all 80 local prefixes into the 34 post-merger jurisdictions', () => {
  const regions = readMap('vn').shapes
  const codes = readDirectory('vn').entries
  const names = new Map(codes.map((e) => [e.code, e.name]))
  assert.equal(regions.length, 34)
  assert.equal(new Set(regions.map((s) => s.name)).size, 34)
  const local = codes.map((e) => e.code).filter((code) => code !== '80')
  assert.equal(local.length, 80)
  assert.deepEqual(regions.flatMap((s) => s.codes).sort(), local.sort())
  for (const region of regions) {
    for (const code of region.codes) assert.equal(required(names.get(code)), region.name)
  }

  const series = (id: string) => required(regions.find((s) => s.id === id)).codes
  assert.deepEqual(series('VNM-497'), ['60', '39', '93'])
  assert.deepEqual(series('VNM-452'), ['20', '97'])
  assert.deepEqual(series('VNM-461'), ['89', '17'])
  assert.deepEqual(series('VNM-498'), ['68', '67'])
  assert.deepEqual(series('VNM-501').slice(-2), ['61', '72'])
  assert.match(required(required(codes.find((e) => e.code === '61')).alias), /Bình Dương/)
  assert.equal(codes.filter((e) => e.alias).length, 29)
})

test('British office markers agree with DVLA memory tags and exclude reservations', () => {
  const markers = readMap('uk').shapes
  const codes = readDirectory('uk').entries
  const places = config('places').uk
  for (const marker of markers) {
    assert.deepEqual(marker.codes, places[required(marker.name)][3])
    assert.deepEqual(
      marker.codes,
      codes.filter((e) => e.name === marker.name).map((e) => e.code),
    )
  }
  const office = (code: string) => markers.find((s) => s.codes.includes(code))?.name
  for (const code of ['MN', 'NF']) assert.equal(office(code), undefined)
  assert.equal(office('HW'), 'Isle of Wight')
  assert.equal(codes.find((e) => e.code === 'HW')?.name, 'Isle of Wight')
  assert.equal(office('GW'), 'Brighton')
  assert.equal(office('YL'), 'Leeds')
  assert.equal(office('YU'), 'Beverley')
  assert.equal(office('YV'), 'Sheffield')
  assert.equal(office('KA'), 'Borehamwood')
  assert.equal(office('LK'), 'Borehamwood')
  assert.equal(office('RA'), 'Theale')
})

test('Austrian issuing areas split districts and keep partial airport municipalities unassigned', () => {
  const regions = readMap('a').shapes
  const byCode = (code: string) => regions.find((s) => s.codes.includes(code))
  for (const group of [
    ['LI', 'BA', 'GB'],
    ['LE', 'LN'],
    ['TU', 'KG'],
    ['BL', 'SW'],
  ]) {
    const paths = group.map((code) => required(byCode(code)?.path))
    assert.equal(new Set(paths).size, group.length)
  }
  assert.equal(byCode('E')?.path?.match(/M/g)?.length, 2)
  assert.equal(byCode('WU'), undefined)
  const split = regions.filter((s) => s.related)
  assert.deepEqual(split.map((s) => s.name).sort(), ['Fischamend', 'Klein-Neusiedl', 'Schwadorf'])
  for (const area of split) {
    assert.deepEqual(area.codes, [])
    assert.deepEqual(area.related, ['BL', 'SW'])
  }
})
