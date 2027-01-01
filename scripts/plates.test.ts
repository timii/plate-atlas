import assert from 'node:assert/strict'
import { test } from 'vitest'
import { normalizeCountryCode } from '../src/utils/favoriteStorage'
import { standardPlate } from '../src/utils/standardPlate'
import { readDirectory, readDetails, overview, illustrations, required } from './data'

const { countries } = overview()

for (const country of ['usa', 'cdn', 'aus']) {
  test(`${country} has a passenger illustration for every listed jurisdiction`, () => {
    const { entries, illustrations } = readDirectory(country)
    assert.ok(illustrations)
    assert.match(illustrations.reviewedAt, /^\d{4}-\d{2}-\d{2}$/)
    const fallback = standardPlate(country)
    assert.ok(fallback.area)
    assert.deepEqual(
      [...Object.keys(illustrations.designs), fallback.area].sort(),
      entries.map((entry) => entry.code).sort(),
    )
    for (const entry of entries) {
      const plate = standardPlate(country, entry, illustrations)
      assert.equal(plate.area, entry.code)
      assert.ok(plate.serial.trim() && plate.label.startsWith(entry.name.split(' (')[0]))
      assert.equal(plate.shape, fallback.shape)
      assert.equal(new URL(required(plate.source)).protocol, 'https:')
      if (plate === fallback) continue
      assert.ok(plate.format?.trim(), entry.code)
      assert.ok(plate.top || plate.bottom, entry.code)
      assert.equal(plate.pattern, undefined)
      if (plate.emblem || plate.artwork === 'texas' || plate.artwork === 'nunavut')
        assert.match(plate.serial, /^[A-Z0-9]+ [A-Z0-9]+(?: [A-Z0-9]+)?$/, entry.code)
    }
  })
}

test('Australian serial groups and captions match the illustrated issues', () => {
  const { entries, illustrations } = readDirectory('aus')
  const example = (code: string) =>
    standardPlate('aus', required(entries.find((entry) => entry.code === code)), illustrations)

  const territory = example('NORTHERN TERRITORY')
  assert.equal(territory.artwork, 'outback')
  assert.match(territory.serial, /^[A-Z]{2} \d{2} [A-Z]{2}$/)

  // The accessible caption must match the hand-drawn slogan.
  assert.equal(example('TASMANIA').bottom, 'Tasmania – Explore the possibilities')
  assert.match(example('JERVIS BAY TERRITORY').label, /2016 centenary/)
})

test('a regional match replaces the country example without changing its fallback', () => {
  const { entries, illustrations } = readDirectory('usa')
  const texas = required(entries.find((entry) => entry.code === 'TEXAS'))
  const california = standardPlate('usa')
  const plate = standardPlate('usa', texas, illustrations)
  assert.equal(plate.artwork, 'texas')
  assert.equal(plate.bottom, 'The Lone Star State')
  assert.match(plate.serial, /^[A-Z]{3} \d{4}$/)
  assert.equal(plate.topColor, undefined)
  assert.equal(california.artwork, 'california')
  assert.equal(california.serial, '8ABC123')
  assert.equal(standardPlate('usa', texas), california)
  for (const kind of ['special', 'reference', 'historical'] as const) {
    assert.equal(standardPlate('usa', { ...texas, kind }, illustrations), california)
  }
  assert.equal(standardPlate('usa', { code: 'TX', name: 'Texas' }, illustrations), california)
  assert.equal(standardPlate('d', { code: 'M', name: 'Munich' }).serial, 'M AB 1234')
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
