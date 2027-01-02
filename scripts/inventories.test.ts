import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'vitest'
import { galleryStatus, inventoryFor, sourceNotes } from './maps/inventory'
import { normalizeCountryCode } from '../src/utils/favoriteStorage'
import { readDirectory, readDetails, readLayers, readMap, overview, required } from './data'

test('Kerala sub-offices keep their two-digit numbers and compact lookup aliases', () => {
  const { entries, groups } = readDirectory('ind')
  assert.ok(groups)
  const kerala = new Map(entries.map((entry) => [entry.code, entry]))
  const codes = Array.from({ length: 68 }, (_, i) => 'KL-' + (i + 19))
  assert.deepEqual(groups.KL.slice(18, 86), codes)
  for (const code of codes)
    assert.equal(required(kerala.get(code)).alias?.split(' ')[0], code.replace('-', ''))
  assert.match(required(kerala.get('KL-66')).name, /Ramankary/)
  assert.match(required(kerala.get('KL-86')).name, /Payyannur/)
})

test('Rivers councils stay under the state and retain distinct Ahoada series', () => {
  const { entries, groups } = readDirectory('wan')
  assert.ok(groups)
  const councils = entries.filter((entry) => groups.RIVERS.includes(entry.code))
  assert.equal(councils.length, 23)
  assert.ok(councils.every((entry) => entry.name.endsWith(' · Rivers')))
  const names = new Map(councils.map((entry) => [entry.code, entry.name]))
  assert.match(required(names.get('AHD')), /Ahoada East/)
  assert.match(required(names.get('KNM')), /Ahoada West/)
  assert.match(required(names.get('PHC')), /Port Harcourt/)
})

test('Koshi uses Schedule 3 office numbers, independent of directory row order', () => {
  const { entries, groups } = readDirectory('nep')
  assert.ok(groups)
  const names = new Map(entries.map((entry) => [entry.code, entry.name]))
  const offices = ['Jhapa', 'Sunsari', 'Ilam', 'Morang', 'Udayapur', 'Dhankuta']
  for (const [index, office] of offices.entries()) {
    const code = 'KOSHI 0' + (index + 1)
    assert.ok(groups.KOSHI.includes(code))
    assert.ok(required(names.get(code)).startsWith(office + ' '))
  }
  assert.match(required(names.get('BAGMATI 02')), /Gurjudhara/)
  assert.match(required(names.get('SUDURPASHCHIM 02')), /Kanchanpur/)
})

test('each gallery has a screening result and each source note resolves', () => {
  const keys = overview().countries.map(({ code }) => normalizeCountryCode(code))
  const galleries = keys.filter((key) => Array.isArray(readDetails(key)))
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
  ] as const) {
    const report = inventoryFor(key, readDirectory(key))
    assert.ok(report.source && report.scope)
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
  ] as const) {
    const { entries, groups } = readDirectory(key)
    assert.ok(groups, key)
    const codes = groups[parent]
    const markers = readLayers(key)[parent].shapes
    assert.equal(codes.length, size, parent)
    assert.deepEqual(markers.flatMap((s) => s.codes).sort(), [...codes].sort(), parent)
    if (key === 'ind') {
      for (const code of codes) {
        assert.equal(entries.find((e) => e.code === code)?.alias, code.replace('-', ''))
      }
    }
  }
  const india = readLayers('ind')
  const town = (code: string) => required(india.RJ.shapes.find((s) => s.codes.includes(code)))
  assert.equal(town('RJ-51').id, '1256706')
  assert.equal(town('RJ-52').id, '1256705')
  assert.deepEqual(town('RJ-14').codes, ['RJ-14', 'RJ-45', 'RJ-59', 'RJ-60'])
  assert.equal(india.TN.shapes.find((s) => s.codes.includes('TN-97'))?.id, '1278454')
  assert.ok(!required(readDirectory('wan').groups).OYO.includes('NRK'))
})

test('island states use printed names, retain example links and omit unsupported series', () => {
  for (const [key, count] of [
    ['fsm', 4],
    ['pw', 15],
  ] as const) {
    const { entries, examples } = readDirectory(key)
    assert.ok(examples)
    const layer = readMap(key)
    const codes = entries.map((e) => e.code).sort()
    assert.equal(codes.length, count)
    assert.deepEqual(layer.shapes.flatMap((s) => s.codes).sort(), codes)
    assert.deepEqual(examples.map((g) => g.images[0].areaCode).sort(), codes)
    for (const group of examples) {
      assert.ok(
        group.images.every((image) =>
          group.category.toUpperCase().includes(required(image.areaCode)),
        ),
      )
    }
  }
  assert.deepEqual(required(readMap('pw').shapes.find((s) => s.id === 'PW-050')).codes, [])
})
