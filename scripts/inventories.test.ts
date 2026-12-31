import assert from 'node:assert/strict'
import { test } from 'vitest'
import { readDirectory, required } from './data'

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
