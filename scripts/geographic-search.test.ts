import assert from 'node:assert/strict'
import { test } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import places from 'virtual:plate-places'
import { areaMatches, hitId, resultsFor } from '../src/components/map/lookup'
import { useCountriesStore } from '../src/stores/countries'
import { useDetailsStore } from '../src/stores/details'
import { normalizeCountryCode } from '../src/utils/favoriteStorage'
import { countrySearch, exactCountryName, ukNation } from '../src/utils/geographicSearch'
import { normalize } from '../src/utils/countryCode'
import aliases from '../src/data/area-aliases.json'
import { overview, readDirectory, readDetails, readMap } from './data'

test('every shipped country, code and regional directory remains searchable', () => {
  for (const country of overview().countries) {
    const key = normalizeCountryCode(country.code)
    for (const query of [country.country, country.code.replace('?', '*')]) {
      const results = resultsFor(query).flatMap((group) => group.rows)
      assert.ok(
        results.some((row) => row.key === key && !row.area),
        query,
      )
    }
    const data = readDetails(key)
    if (Array.isArray(data)) continue
    const codes = new Set(data.entries.map((row) => row.code))
    for (const code of Object.keys(places[key] ?? {})) assert.ok(codes.has(code), key + '/' + code)
    for (const shape of readMap(key).shapes) {
      for (const code of shape.codes) {
        const place = places[key]?.[code]
        if (shape.short) assert.equal(place?.short, shape.short)
        if (shape.name && codes.has(code)) {
          const entry = data.entries.find((row) => row.code === code)
          assert.ok(
            entry?.name === shape.name || place?.local.includes(shape.name),
            key + '/' + code,
          )
        }
      }
    }
  }
})

test('common country names resolve to existing entries and keep similar countries separate', () => {
  for (const [query, code] of Object.entries({
    'North Korea': 'PRK?',
    'South Korea': 'ROK',
    'DR Congo': 'CGO',
    'Congo-Brazzaville': 'RCB',
    'Great Britain': 'UK',
    'East Timor': 'TL?',
    Czechia: 'CZ',
    Türkiye: 'TR',
    Deutschland: 'D',
    'Federated States of Micronesia': 'FSM?',
    'St Lucia': 'WL',
    Naoero: 'NAU',
  })) {
    const hits = overview().countries.filter(
      (c) => countrySearch(c).includes(normalize(query)) && exactCountryName(c, normalize(query)),
    )
    assert.deepEqual(
      hits.map((hit) => hit.code),
      [code],
    )
  }
  assert.equal(resultsFor('D')[0]?.rows[0]?.key, 'd')
  assert.ok(areaMatches('Georgia').exact.some((row) => row.key === 'usa'))
})

test('UK nation links filter only assigned offices and keep the Northern Ireland series separate', () => {
  setActivePinia(createPinia())
  const store = useDetailsStore()
  store.country = 'uk'
  store.details = readDirectory('uk').entries
  for (const [query, nation, count, prefix] of [
    ['Cymru', 'Wales', 23, /^C/],
    ['Scotland', 'Scotland', 23, /^S/],
    ['England', 'England', 387, /^[^CS]/],
    ['Belfast', 'Northern Ireland', 0, /^$/],
  ] as const) {
    const id = 'uk/' + nation
    assert.ok(areaMatches(query).exact.some((hit) => hitId(hit) === id))
    store.searchTerm = query
    assert.equal(store.nation, nation)
    assert.equal(store.mappedDetailsLength, count)
    assert.ok(store.mappedDetails.every((row) => !row.kind && prefix.test(row.code)))
  }
  assert.equal(ukNation('irl', 'Northern Ireland'), undefined)
  assert.ok(areaMatches('Wales').partial.some((hit) => hit.key === 'aus'))
  store.searchTerm = ''
  assert.equal(store.mappedDetailsLength, 435)
})

test('regional aliases reach valid codes in global search and in the local directory', () => {
  setActivePinia(createPinia())
  const store = useDetailsStore()
  for (const [key, names] of Object.entries(aliases)) {
    store.country = key
    store.details = readDirectory(key).entries.map((row) => ({
      ...row,
      ...places[key]?.[row.code],
    }))
    for (const [label, codes] of Object.entries(names)) {
      for (const query of label.split(' · ')) {
        const { exact, partial } = areaMatches(query)
        const hits = [...exact, ...partial].filter((hit) => hit.key === key)
        store.searchTerm = query
        for (const code of codes) {
          assert.ok(
            hits.some((hit) => hit.area === code),
            query + '/' + code,
          )
          assert.ok(
            store.mappedDetails.some((row) => row.code === code),
            query + '/' + code,
          )
        }
      }
    }
  }
  for (const [query, code] of [
    ['Bavaria', 'M'],
    ['Bayern', 'M'],
    ['Hesse', 'F'],
    ['Thüringen', 'EF'],
  ]) {
    assert.ok(
      areaMatches(query).partial.some((hit) => hit.key === 'd' && hit.area === code),
      query,
    )
  }
  assert.ok(
    areaMatches('Tibet').partial.some((hit) => hit.key === 'cn' && hit.area.startsWith('藏')),
  )
})

test('browsing exposes the four UK links without changing the inventory or favorites', () => {
  setActivePinia(createPinia())
  const store = useCountriesStore()
  store.setCountries(overview())
  const names = ['England', 'Northern Ireland', 'Scotland', 'Wales']
  const all = store.resultGroups.flatMap((group) => group.rows)
  const labels = all.map((row) => row.area?.label ?? row.country.country)
  assert.deepEqual(
    labels,
    [...labels].sort((a, b) => a.localeCompare(b)),
  )
  assert.deepEqual(
    all.flatMap((row) => row.area?.label ?? []),
    names,
  )
  assert.equal(all.length, store.allCountriesLength + 4)
  const worldwide = resultsFor('').at(-1)!.rows
  assert.deepEqual(
    worldwide.map((hit) => hit.name),
    labels,
  )
  assert.equal(new Set(worldwide.map(hitId)).size, worldwide.length)

  store.groupBy = 'letter'
  assert.ok(
    store.resultGroups
      .find((group) => group.label === 'S')
      ?.rows.some((row) => row.area?.label === 'Scotland'),
  )
  store.selectedContinent = 'Asia'
  assert.ok(store.resultGroups.every((group) => group.rows.every((row) => !row.area)))
  store.selectedContinent = 'Europe'
  store.sortMode = 'code'
  store.groupBy = 'continent'
  assert.equal(store.resultGroups[0]?.rows.filter((row) => row.area).length, 4)
  store.toggleFavorite('uk')
  store.favoritesOnly = true
  assert.deepEqual(
    store.resultGroups.flatMap((group) => group.rows.map((row) => row.country.code)),
    ['UK'],
  )
})
