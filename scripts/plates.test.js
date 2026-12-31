import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (file) =>
  JSON.parse(readFileSync(new URL('../src/data/' + file + '.json', import.meta.url), 'utf8'))
const { countries } = read('current-license-plates')

test('gallery previews have individual accessible titles and keep trailers separate', () => {
  for (const country of countries) {
    const key = country.code.toLowerCase().replace(/\?$/, '')
    const detail = read('countries/en/' + key)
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
    const plates = read('plates/' + continent.toLowerCase())
    const keys = countries
      .filter((country) => country.continent === continent)
      .map((country) => country.code.toLowerCase().replace(/\?$/, ''))
    assert.deepEqual(Object.keys(plates).sort(), keys.sort())
    for (const [key, plate] of Object.entries(plates)) {
      assert.ok(plate.serial.trim() && plate.label.trim(), key)
      assert.ok([undefined, 'medium', 'short', 'square'].includes(plate.shape), key)
      if (plate.pattern) assert.ok(plate.area, key)
      if (!plate.area) continue

      const { entries } = read('countries/en/' + key)
      assert.ok(
        entries.some((entry) => entry.code === plate.area && !entry.kind),
        key,
      )
      if (!plate.pattern) continue
      assert.match(plate.area, new RegExp('^(?:' + plate.pattern + ')$', 'u'), key)
      const fields = [plate.serial, plate.band, plate.side, plate.top, plate.bottom, plate.line]
      assert.equal(fields.filter((field) => field?.includes(plate.area)).length, 1, key)
    }
  }
})
