import assert from 'node:assert/strict'
import { test } from 'vitest'
import { readDirectory, readMap } from './data'
import { config } from './maps/config'

const map = (key: string) => readMap(key).shapes

test('registration areas use distinct source units and one merged shape per code', () => {
  for (const [key, count] of [
    ['slo', 58],
    ['srb', 145],
    ['nmk', 84],
    ['hr', 558],
  ] as const) {
    const groups = config(key)
    const units = Object.values(groups).flat()
    const shapes = map(key)
    const entries = readDirectory(key).entries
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
  const slo = config('slo')
  assert.ok(slo.KP.includes('Piran'))
  assert.ok(slo.LJ.includes('Cerknica'))
  assert.deepEqual(slo.PO, ['Postojna'])
  const srb = config('srb')
  assert.deepEqual(srb.PT, ['Petrovac-na-Mlavi Municipality'])
  assert.ok(srb.NS.includes('Backi Petrovac Municipality'))
  const nmk = config('nmk')
  assert.equal(nmk.SK.length, 17)
  assert.equal(nmk.KI.length, 5)
  assert.deepEqual(nmk.PE, ['MKD-3007'])
  const hr = config('hr')
  assert.ok(hr.RI.includes('41942358B45790635822188')) // Krk
  assert.ok(hr.ŠI.includes('41942358B73644152682265')) // Kornat
})
