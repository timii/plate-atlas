import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (file) => JSON.parse(readFileSync(new URL(file + '.json', import.meta.url), 'utf8'))

test('Indonesian groups locate towns on the correct islands without assigning the whole province', () => {
  const layers = read('../src/data/subregions/ri')
  const provinces = read('../src/data/maps/ri').shapes
  for (const [id, code, name] of [
    ['IDN-1235', 'DH', 'Kupang'],
    ['IDN-1235', 'EB', 'Kalabahi'],
    ['IDN-1235', 'ED', 'Waingapu'],
    ['IDN-555', 'DR', 'Mataram'],
    ['IDN-555', 'EA', 'Bima'],
    ['IDN-1236', 'DD', 'Makassar'],
    ['IDN-1236', 'DP', 'Parepare'],
    ['IDN-1236', 'DW', 'Watampone'],
    ['IDN-513', 'DB', 'Manado'],
    ['IDN-513', 'DL', 'Tahuna'],
    ['IDN-381', 'BB', 'Gunungsitoli'],
    ['IDN-381', 'BK', 'Medan'],
    ['IDN-1226', 'A', 'Serang'],
    ['IDN-1185', 'KU', 'Tarakan'],
    ['IDN-558', 'PG', 'Wamena'],
    ['IDN-1933', 'PY', 'Sorong'],
  ]) {
    assert.deepEqual(provinces.find((s) => s.id === id).codes, [])
    const marker = layers[id].shapes.find((s) => s.name === name)
    assert.deepEqual(marker.codes, [code])
    assert.equal(marker.path, undefined)
  }
})

test('Moroccan district markers use distinct localities and keep unresolved codes searchable', () => {
  const layers = read('../src/data/subregions/ma')
  const points = Object.values(layers).flatMap((layer) => layer.shapes)
  const byCode = new Map(points.map((s) => [s.codes[0], s.name]))
  assert.equal(byCode.size, 17)
  assert.equal(byCode.get('20'), 'Meknès')
  assert.equal(byCode.get('83'), 'Ben Guerir')
  assert.equal(new Set(points.map((s) => s.id)).size, byCode.size)
  assert.equal(byCode.get('3'), 'Salé Al Jadida')
  assert.equal(byCode.get('6'), 'Casablanca Anfa')
  assert.equal(byCode.get('16'), 'Fès-Médina')
  assert.equal(byCode.get('28'), 'Sidi Youssef Ben Ali')
  const { entries } = read('../src/data/countries/en/ma')
  for (const code of ['12', '21']) {
    assert.equal(entries.find((entry) => entry.code === code).kind, 'historical')
    assert.ok(!byCode.has(code))
  }
})
