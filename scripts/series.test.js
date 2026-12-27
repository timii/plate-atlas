import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (file) => JSON.parse(readFileSync(new URL(file + '.json', import.meta.url), 'utf8'))
const detail = (key) => read('../src/data/countries/en/' + key)
const shapes = (key) => read('../src/data/maps/' + key).shapes

test('Polish cities and counties include the amended series in the correct TERYT areas', () => {
  const assignments = read('./maps/powiats')
  const regions = read('../src/data/subregions/pl')
  const entries = detail('pl').entries
  for (const layer of Object.values(regions)) {
    for (const shape of layer.shapes) {
      assert.deepEqual(shape.codes, assignments[shape.id])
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
  assert.equal(entries.find((e) => e.code === 'STY').kind, 'historical')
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
    assert.equal(areas.find((s) => s.id === id).primary, codes[0])
    for (const code of codes.slice(1)) {
      assert.deepEqual(
        areas.filter((s) => s.codes.includes(code)).map((s) => s.id),
        [id],
        code,
      )
    }
  }
})

test('Norwegian series support shared offices, national codes and off-map Svalbard', () => {
  const entries = detail('n').entries
  assert.equal(new Set(entries.filter((e) => e.kind !== 'historical').map((e) => e.code)).size, 414)
  const markers = shapes('n')
  const towns = (code) =>
    markers
      .filter((s) => s.codes.includes(code))
      .map((s) => s.name)
      .sort()
  assert.equal(entries.find((e) => e.code === 'EW').kind, 'historical')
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
    for (const town of names) assert.ok(entries.find((e) => e.code === code).name.includes(town))
  }
  for (const code of ['GA', 'HY', 'CD']) {
    assert.equal(entries.find((e) => e.code === code).kind, 'special')
    assert.deepEqual(towns(code), [])
  }
  for (const code of ['FH', 'ZN']) {
    assert.equal(entries.find((e) => e.code === code).name, 'Svalbard')
    assert.deepEqual(towns(code), [])
  }
})

test('Kosovo preserves the example gallery and shows seven zero-padded region codes', () => {
  const { entries, examples } = detail('rks')
  assert.equal(examples.length, 3)
  assert.ok(examples.every((category) => category.images.length))
  const markers = shapes('rks')
  const seats = ['Pristina', 'Mitrovicë', 'Pejë', 'Prizren', 'Ferizaj', 'Gjilan', 'Gjakovë']
  assert.equal(entries.length, seats.length)
  for (const [i, name] of seats.entries()) {
    const code = '0' + (i + 1)
    assert.equal(entries.find((e) => e.code === code).name, name + ' region')
    assert.deepEqual(markers.find((s) => s.name === name).codes, [code])
  }
})
