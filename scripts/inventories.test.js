import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (key) =>
  JSON.parse(
    readFileSync(new URL('../src/data/countries/en/' + key + '.json', import.meta.url), 'utf8'),
  )

test('Kerala sub-offices keep their two-digit numbers and compact lookup aliases', () => {
  const { entries, groups } = read('ind')
  const kerala = new Map(entries.map((entry) => [entry.code, entry]))
  const codes = Array.from({ length: 68 }, (_, i) => 'KL-' + (i + 19))
  assert.deepEqual(groups.KL.slice(18, 86), codes)
  for (const code of codes)
    assert.equal(kerala.get(code).alias.split(' ')[0], code.replace('-', ''))
  assert.match(kerala.get('KL-66').name, /Ramankary/)
  assert.match(kerala.get('KL-86').name, /Payyannur/)
})

test('Rivers councils stay under the state and retain distinct Ahoada series', () => {
  const { entries, groups } = read('wan')
  const councils = entries.filter((entry) => groups.RIVERS.includes(entry.code))
  assert.equal(councils.length, 23)
  assert.ok(councils.every((entry) => entry.name.endsWith(' · Rivers')))
  const names = new Map(councils.map((entry) => [entry.code, entry.name]))
  assert.match(names.get('AHD'), /Ahoada East/)
  assert.match(names.get('KNM'), /Ahoada West/)
  assert.match(names.get('PHC'), /Port Harcourt/)
})

test('Koshi uses Schedule 3 office numbers, independent of directory row order', () => {
  const { entries, groups } = read('nep')
  const names = new Map(entries.map((entry) => [entry.code, entry.name]))
  const offices = ['Jhapa', 'Sunsari', 'Ilam', 'Morang', 'Udayapur', 'Dhankuta']
  for (const [index, office] of offices.entries()) {
    const code = 'KOSHI 0' + (index + 1)
    assert.ok(groups.KOSHI.includes(code))
    assert.ok(names.get(code).startsWith(office + ' '))
  }
  assert.match(names.get('BAGMATI 02'), /Gurjudhara/)
  assert.match(names.get('SUDURPASHCHIM 02'), /Kanchanpur/)
})
