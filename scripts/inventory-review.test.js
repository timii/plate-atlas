import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { galleryStatus, inventoryFor, sourceNotes } from './maps/inventory.js'

const data = (file) =>
  JSON.parse(readFileSync(new URL('../src/data/' + file + '.json', import.meta.url), 'utf8'))
const details = (key) => data('countries/en/' + key)

test('each gallery has a screening result and each source note resolves', () => {
  const keys = data('current-license-plates').countries.map(({ code }) =>
    code.toLowerCase().replace(/\?$/, ''),
  )
  const galleries = keys.filter((key) => Array.isArray(details(key)))
  assert.deepEqual([...galleryStatus.keys()].sort(), galleries.sort())
  for (const [key, file] of sourceNotes) {
    assert.ok(keys.includes(key) && !galleryStatus.has(key), key)
    assert.ok(existsSync(new URL('maps/' + file, import.meta.url)), key)
  }
})

test('office coverage measures parents separately from individual registrations', () => {
  for (const [key, groups, local, missing] of [
    ['ind', 5, 299, 31],
    ['wan', 5, 94, 32],
    ['nep', 4, 13, 3],
    ['mya', 15, 22, 0],
  ]) {
    const report = inventoryFor(key, details(key))
    assert.ok(report.source)
    assert.equal(report.groups, groups, key)
    assert.equal(report.local, local, key)
    assert.equal(report.scope.missing.length, missing, key)
    assert.equal(report.scope.parents, groups + missing)
    assert.equal(report.ordinary, report.scope.parents + local)
  }
})

test('ordinary series are indexed under the correct parent and located once', () => {
  for (const [key, parent, size] of [
    ['ind', 'RJ', 64],
    ['ind', 'TN', 87],
    ['wan', 'OGUN', 16],
    ['wan', 'OYO', 29],
    ['nep', 'BAGMATI', 2],
    ['nep', 'MADHESH', 1],
  ]) {
    const codes = details(key).groups[parent]
    const markers = data('subregions/' + key)[parent].shapes
    assert.equal(codes.length, size, parent)
    assert.deepEqual(markers.flatMap((s) => s.codes).sort(), [...codes].sort(), parent)
    if (key === 'ind') {
      for (const code of codes) {
        const entry = details(key).entries.find((e) => e.code === code)
        assert.equal(entry.alias, code.replace('-', ''))
      }
    }
  }
  const india = data('subregions/ind')
  const town = (code) => india.RJ.shapes.find((s) => s.codes.includes(code))
  assert.equal(town('RJ-51').id, '1256706')
  assert.equal(town('RJ-52').id, '1256705')
  assert.deepEqual(town('RJ-14').codes, ['RJ-14', 'RJ-45', 'RJ-59', 'RJ-60'])
  assert.equal(india.TN.shapes.find((s) => s.codes.includes('TN-97')).id, '1278454')
  assert.ok(!details('wan').groups.OYO.includes('NRK'))
})

test('island states use printed names, retain example links and omit unsupported series', () => {
  for (const [key, count] of [
    ['fsm', 4],
    ['pw', 15],
  ]) {
    const { entries, examples } = details(key)
    const layer = data('maps/' + key)
    const codes = entries.map((e) => e.code).sort()
    assert.equal(codes.length, count)
    assert.deepEqual(layer.shapes.flatMap((s) => s.codes).sort(), codes)
    assert.deepEqual(examples.map((g) => g.images[0].areaCode).sort(), codes)
    for (const group of examples) {
      assert.ok(
        group.images.every((image) => group.category.toUpperCase().includes(image.areaCode)),
      )
    }
  }
  assert.deepEqual(data('maps/pw').shapes.find((s) => s.id === 'PW-050').codes, [])
})
