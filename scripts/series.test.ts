import assert from 'node:assert/strict'
import { test } from 'vitest'
import { readDirectory, readLayers, readMap, required } from './data'
import { config } from './maps/config'

const shapes = (key: string) => readMap(key).shapes

test('Polish cities and counties include the amended series in the correct TERYT areas', () => {
  const assignments = config('powiats')
  const regions = readLayers('pl')
  const entries = readDirectory('pl').entries
  for (const layer of Object.values(regions)) {
    for (const shape of layer.shapes) {
      assert.deepEqual(shape.codes, assignments[required(shape.id)])
      assert.ok(shape.codes.length, shape.id)
    }
  }
  for (const [id, codes] of Object.entries({
    '0812': ['FWS'],
    1462: ['WP', 'AP'],
    2468: ['SJ'],
    3218: ['ZLO'],
    '0223': ['DWR', 'DWW'],
    '0609': ['LUB', 'LVB'],
    1607: ['ONY', 'ONX'],
    '0404': ['CCH', 'CCE', 'CCM'],
    2413: ['STA', 'STR', 'STN'],
    2814: ['NOL', 'NOZ', 'NOP'],
  })) {
    assert.deepEqual(assignments[id], codes)
  }
  assert.equal(entries.find((e) => e.code === 'STY')?.kind, 'historical')
})

test('German alternatives apply to current issuing districts and keep the primary label', () => {
  const areas = shapes('d')
  for (const [id, codes] of Object.entries({
    '09162': ['M', 'MUC'],
    '09184': ['M', 'MU'],
    '05766': ['LIP', 'DT', 'LE'],
    '05770': ['MI', 'LK'],
    '08215': ['KA', 'BR'],
    '08226': ['HD', 'SNH'],
    '08315': ['FR', 'MÜL', 'NEU'],
    '08326': ['VS', 'DS'],
    12069: ['PM', 'BEL'],
    12072: ['TF', 'JB', 'LUK', 'ZS'],
    13075: ['VG', 'OVP', 'UER'],
  })) {
    assert.equal(areas.find((s) => s.id === id)?.primary, codes[0])
    for (const code of codes.slice(1)) {
      assert.deepEqual(
        areas.filter((s) => s.codes.includes(code)).map((s) => s.id),
        [id],
        code,
      )
    }
  }
})

test('Norwegian series support shared offices, national codes and Svalbard', () => {
  const entries = readDirectory('n').entries
  assert.equal(new Set(entries.filter((e) => e.kind !== 'historical').map((e) => e.code)).size, 414)
  const markers = shapes('n')
  const towns = (code: string) =>
    markers
      .filter((s) => s.codes.includes(code))
      .map((s) => s.name)
      .sort()
  assert.equal(entries.find((e) => e.code === 'EW')?.kind, 'historical')
  assert.deepEqual(towns('EW'), [])
  for (const [code, names] of Object.entries({
    CU: ['Jessheim', 'Lillestrøm'],
    FZ: ['Elverum', 'Hamar'],
    LD: ['Horten', 'Tønsberg'],
    NA: ['Larvik', 'Sandefjord'],
    VS: ['Støren', 'Trondheim'],
    BB: ['Ørsta'],
    DW: ['Sarpsborg'],
    KT: ['Kongsberg'],
    LE: ['Vadsø'],
  })) {
    assert.deepEqual(towns(code), names, code)
    for (const town of names)
      assert.ok(required(entries.find((e) => e.code === code)).name.includes(town))
  }
  for (const code of ['GA', 'HY', 'CD']) {
    assert.equal(entries.find((e) => e.code === code)?.kind, 'special')
    assert.deepEqual(towns(code), [])
  }
  for (const code of ['FH', 'ZN']) {
    assert.equal(entries.find((e) => e.code === code)?.name, 'Svalbard')
    assert.deepEqual(towns(code), ['Longyearbyen'])
  }
})

test('former registration systems preserve every example and distinguish pre-reform codes', () => {
  for (const [key, codes, images] of [
    ['s', 41, 5],
    ['al', 36, 4],
    ['e', 55, 5],
    ['g', 9, 2],
    ['ls', 10, 1],
    ['lt', 10, 3],
  ] as const) {
    const { entries, examples } = readDirectory(key)
    assert.ok(examples)
    assert.equal(entries.length, codes, key)
    assert.ok(entries.every((e) => e.kind === 'historical'))
    assert.equal(examples.flatMap((g) => g.images).length, images, key)
    assert.deepEqual(
      shapes(key)
        .flatMap((s) => s.codes)
        .sort(),
      entries.map((e) => e.code).sort(),
    )
  }
  for (const [oldCode, code] of [
    ['GE', 'GI'],
    ['PM', 'IB'],
    ['OR', 'OU'],
  ])
    assert.deepEqual(required(shapes('e').find((s) => s.codes.includes(oldCode))).codes, [
      code,
      oldCode,
    ])
  assert.equal(required(shapes('al').find((s) => s.codes.includes('BC'))).name, 'Bajram Curri')
  assert.equal(required(shapes('lt').find((s) => s.codes.includes('J'))).id, 'LT-TA')
})

test('historical towns preserve shared seats and exclude national and government series', () => {
  const stockholm = shapes('s').find((shape) => shape.name === 'Stockholm')
  assert.ok(stockholm)
  assert.deepEqual(stockholm.codes, ['A', 'AA', 'AB', 'B', 'BA', 'BB'])
  const sweden = readDirectory('s').entries
  assert.equal(sweden.find((e) => e.code === 'AB')?.name, 'Stockholm city')
  assert.equal(sweden.find((e) => e.code === 'B')?.name, 'Stockholm County')

  const brunei = readDirectory('bru')
  assert.equal(required(brunei.examples).flatMap((group) => group.images).length, 4)
  const towns = shapes('bru')
  assert.deepEqual(towns.find((s) => s.name === 'Kuala Belait')?.codes, [
    'KA',
    'KB',
    'KC',
    'KD',
    'KE',
    'KF',
    'KG',
    'KH',
  ])
  const mapped = towns.flatMap((s) => s.codes)
  assert.deepEqual(
    mapped,
    brunei.entries.filter((e) => e.kind === 'historical' && e.code !== 'B').map((e) => e.code),
  )
  assert.equal(brunei.entries.find((e) => e.code === 'B')?.kind, 'historical')
  for (const code of ['B', 'BD', 'BG', 'BZ', 'KJ', 'KP', 'BAA']) assert.ok(!mapped.includes(code))
  for (const key of ['s', 'bru']) {
    for (const s of shapes(key)) {
      const [id, , , codes] = config('places')[key][required(s.name)]
      assert.equal(s.id, String(id))
      assert.deepEqual(s.codes, codes)
    }
  }
})

test('official and successor references leave ordinary districts unchanged', () => {
  const states = readDirectory('d').entries.filter((entry) => entry.contextState)
  assert.equal(new Set(states.map((entry) => entry.contextState)).size, 13)
  const districts = shapes('d')
  for (const entry of states) {
    assert.equal(entry.kind, 'special')
    assert.ok(districts.some((s) => s.state === entry.contextState))
    assert.ok(!districts.some((s) => s.codes.includes(entry.code)))
  }
  for (const code of ['BG', '0']) {
    assert.equal(required(readDirectory('d').entries.find((e) => e.code === code)).kind, 'special')
  }
  const austria = shapes('a').flatMap((s) => s.codes)
  for (const entry of readDirectory('a').entries.filter((e) => e.kind === 'historical')) {
    assert.ok(!austria.includes(entry.code))
    for (const successor of required(entry.successors)) assert.ok(austria.includes(successor))
  }
})

test('former regions can guide lookup without assigning a code to a modern district', () => {
  const former = shapes('eth').find((s) => s.id === 'ETH-3129')
  assert.ok(former)
  assert.deepEqual(former.codes, ['SP'])
  assert.equal(
    required(readDirectory('eth').entries.find((e) => e.code === former.codes[0])).kind,
    'historical',
  )
  for (const [key, name, code] of [
    ['gh', 'Ahafo', 'BA'],
    ['gh', 'Western North', 'WR'],
    ['gh', 'North East', 'NR'],
    ['gh', 'Savannah', 'NR'],
    ['gh', 'Oti', 'VR'],
    ['hr', 'Općina Gunja', 'ŽU'],
    ['hr', 'Općina Vrbanja', 'ŽU'],
    ['pk', 'Former Federally Administered Tribal Areas', 'KP'],
    ['png', 'Enga', 'H'],
    ['png', 'Western Highlands', 'H'],
  ]) {
    const shape = shapes(key).find((s) => s.name === name)
    assert.ok(shape)
    assert.deepEqual(shape.related, [code])
    assert.deepEqual(shape.codes, [])
  }
})

test('Kosovo preserves the example gallery and shows seven zero-padded region codes', () => {
  const { entries, examples } = readDirectory('rks')
  assert.ok(examples)
  assert.equal(examples.length, 3)
  assert.ok(examples.every((category) => category.images.length))
  const markers = shapes('rks')
  const seats = ['Pristina', 'Mitrovicë', 'Pejë', 'Prizren', 'Ferizaj', 'Gjilan', 'Gjakovë']
  assert.equal(entries.length, seats.length)
  for (const [i, name] of seats.entries()) {
    const code = '0' + (i + 1)
    assert.equal(entries.find((e) => e.code === code)?.name, name + ' region')
    assert.deepEqual(markers.find((s) => s.name === name)?.codes, [code])
  }
})
