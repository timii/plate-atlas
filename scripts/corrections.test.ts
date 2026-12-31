import assert from 'node:assert/strict'
import { test } from 'vitest'
import { readDirectory, readMap, required } from './data'
import { config } from './maps/config'

const shapes = (key: string) => readMap(key).shapes
const entries = (key: string) => readDirectory(key).entries

test('Guinea and Peru keep the corrected passenger codes on the corresponding map regions', () => {
  const place = (key: string, code: string) =>
    required(entries(key).find((entry) => entry.code === code)).name
  assert.match(place('rg', '02'), /Conakry/)
  assert.match(place('rg', '05'), /Kindia/)
  // the capital occupies the small coastal enclave, separate from the surrounding Kindia region
  const capital = shapes('rg').reduce((a, b) => (a.r < b.r ? a : b))
  assert.deepEqual(capital.codes, ['02'])

  assert.match(place('pe', 'I'), /Ayacucho/)
  assert.match(place('pe', 'W'), /Huancavelica/)
  assert.match(place('pe', 'Y'), /^Ica /)
  const regions = shapes('pe')
  const count = (code: string) => regions.filter((shape) => shape.codes.includes(code)).length
  assert.deepEqual(['I', 'W', 'Y'].map(count), [1, 4, 1])
})

test('Vietnam groups all 80 local prefixes into the 34 post-merger jurisdictions', () => {
  const regions = shapes('vn')
  const codes = entries('vn')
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
  const markers = shapes('uk')
  const codes = entries('uk')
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
  const regions = shapes('a')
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
