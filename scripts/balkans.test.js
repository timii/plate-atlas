import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
const map = (key) => read('../src/data/maps/' + key + '.json').shapes

test('registration areas use distinct source units and one merged shape per code', () => {
  for (const [key, count] of Object.entries({ slo: 58, srb: 145, nmk: 84, hr: 558 })) {
    const groups = read('./maps/' + key + '.json')
    const units = Object.values(groups).flat()
    const shapes = map(key)
    const entries = read('../src/data/countries/en/' + key + '.json').entries
    const codes = entries.map((entry) => entry.code).sort()
    assert.equal(units.length, count, key)
    assert.equal(new Set(units).size, count, key)
    assert.deepEqual(Object.keys(groups).sort(), codes, key)
    assert.deepEqual(shapes.flatMap((s) => s.codes).sort(), codes, key)
    assert.deepEqual(
      shapes
        .filter((s) => !s.codes.length)
        .map((s) => s.name)
        .sort(),
      key === 'hr' ? ['Općina Gunja', 'Općina Vrbanja'] : [],
      key,
    )
  }
})

test('the source groups respect administrative transfers and separate local codes', () => {
  const slo = read('./maps/slo.json')
  assert.ok(slo.KP.includes('Piran'))
  assert.ok(slo.LJ.includes('Cerknica'))
  assert.deepEqual(slo.PO, ['Postojna'])
  const srb = read('./maps/srb.json')
  assert.deepEqual(srb.PT, ['Petrovac-na-Mlavi Municipality'])
  assert.ok(srb.NS.includes('Backi Petrovac Municipality'))
  const nmk = read('./maps/nmk.json')
  assert.equal(nmk.SK.length, 17)
  assert.equal(nmk.KI.length, 5)
  assert.deepEqual(nmk.PE, ['MKD-3007'])
  const hr = read('./maps/hr.json')
  assert.ok(hr.RI.includes('41942358B45790635822188')) // Krk
  assert.ok(hr.ŠI.includes('41942358B73644152682265')) // Kornat
})
