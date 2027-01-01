import assert from 'node:assert/strict'
import { test } from 'vitest'
import { normalizeCountryCode } from '../src/utils/favoriteStorage'
import { standardPlate } from '../src/utils/standardPlate'
import { readDirectory, readDetails, overview, illustrations, required } from './data'

const { countries } = overview()

test('area lookup keeps unconfirmed passenger layouts on the labelled example', () => {
  const plateFor = (key: string, code: string) =>
    standardPlate(key, required(readDirectory(key).entries.find((entry) => entry.code === code)))

  assert.equal(plateFor('tm', 'AK'), standardPlate('tm'))
  assert.equal(plateFor('tm', 'MR').serial, 'AB 1234 MR')
  assert.equal(plateFor('prk', '함북'), standardPlate('prk'))
  assert.equal(plateFor('prk', '평양').area, '평양')
})

test('gallery previews have individual accessible titles and keep trailers separate', () => {
  for (const country of countries) {
    const key = normalizeCountryCode(country.code)
    const detail = readDetails(key)
    const groups = Array.isArray(detail) ? detail : (detail.examples ?? [])
    for (const group of groups) {
      for (const image of group.images) {
        assert.ok(image.title?.trim(), image.url)
        if (key === 'nl' && image.url.endsWith('/WX-12-NZ.jpg')) {
          assert.match(group.category, /trailer/i)
        }
      }
    }
  }
})

test('each country has one standard illustration in its own continent', () => {
  for (const continent of new Set(countries.map((country) => country.continent))) {
    const plates = illustrations(continent)
    const keys = countries
      .filter((country) => country.continent === continent)
      .map((country) => normalizeCountryCode(country.code))
    assert.deepEqual(Object.keys(plates).sort(), keys.sort())
    for (const [key, plate] of Object.entries(plates)) {
      assert.ok(plate.serial.trim() && plate.label.trim(), key)
      assert.ok([undefined, 'medium', 'short', 'square'].includes(plate.shape), key)
      if (plate.pattern) assert.ok(plate.area, key)
      if (!plate.area) continue

      const { entries } = readDirectory(key)
      assert.ok(
        entries.some((entry) => entry.code === plate.area && !entry.kind),
        key,
      )
      if (!plate.pattern) continue
      assert.match(plate.area, new RegExp('^(?:' + plate.pattern + ')$', 'u'), key)
      const { area } = plate
      const fields = [plate.serial, plate.band, plate.side, plate.top, plate.bottom, plate.line]
      assert.equal(fields.filter((field) => field?.includes(area)).length, 1, key)
    }
  }
})

test('Dakar department selections replace the whole panel and preserve the national serial', () => {
  const { entries } = readDirectory('sn')
  const example = standardPlate('sn')
  for (const code of ['DK 01', 'DK 04']) {
    const plate = standardPlate('sn', required(entries.find((entry) => entry.code === code)))
    assert.equal(plate.area, code)
    assert.equal(plate.side, code)
    assert.equal(plate.serial, example.serial)
  }
  const saintLouis = required(entries.find((entry) => entry.code === 'SL'))
  assert.equal(standardPlate('sn', saintLouis), example)
})

test('Myanmar defaults to Patheingyi and preserves uncertainty for Yangon selections', () => {
  const { entries } = readDirectory('mya')
  assert.equal(standardPlate('mya').top, 'MDY-17')
  for (const code of ['YGN-9', 'YGN-22', 'YGN-36', 'YGN-38', 'YGN-41', 'YGN-44']) {
    const plate = standardPlate('mya', required(entries.find((entry) => entry.code === code)))
    assert.equal(plate.top, code)
    assert.match(plate.label, code === 'YGN-38' ? /Provisional/ : /Township unconfirmed/)
  }
})
