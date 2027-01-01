import { ref } from 'vue'
import countriesJson from '@/data/current-license-plates.json'
import index from 'virtual:plate-index'
import { normalizeCountryCode } from '@/utils/favoriteStorage'
import { countryCodeLabel, normalize, seriesKey, ukraineArea } from '@/utils/countryCode'

export const countries = [...countriesJson.countries].sort((a, b) =>
  a.country.localeCompare(b.country),
)

const directory = countries.map((country) => {
  const key = normalizeCountryCode(country.code)
  return {
    key,
    country,
    name: country.country,
    code: countryCodeLabel(country.code),
    area: '',
    search: normalize([country.country, country.code, country.continent].join(' ')),
  }
})
const regions = directory.flatMap(({ key, country }) =>
  (index[key] ?? []).map((entry) => {
    const identifier = seriesKey(entry.code)
    return {
      key,
      country,
      area: entry.code,
      code: entry.short || entry.code,
      kind: entry.kind,
      label: entry.name,
      series: entry.short ? seriesKey(entry.short) : identifier,
      identifier,
      name: entry.alias ? entry.name + ' · ' + entry.alias : entry.name,
      search: normalize([entry.code, entry.short, entry.alias, entry.name, entry.local].join(' ')),
    }
  }),
)
export type Hit = (typeof directory)[number]
export type AreaHit = (typeof regions)[number]
export const hitId = (row: Hit) => row.key + '/' + row.area
// the overview search does not need the map's saved and recent lookup
let byId: Map<string, Hit | AreaHit> | undefined
function hitsById() {
  byId ??= new Map([...directory, ...regions].map((row) => [hitId(row), row]))
  return byId
}

function stored(key: string) {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(value)) {
      const ids = value
        .filter((id): id is string => typeof id === 'string')
        .map((id) => (id.startsWith('ua/') ? 'ua/' + ukraineArea(id.slice(3)) : id))
      return [...new Set(ids.filter((id) => hitsById().has(id)))]
    }
  } catch {
    /* Storage may be disabled. */
  }
  return []
}
const savedKey = 'plate-atlas:regions:v1'
const recentKey = 'plate-atlas:recent:v1'
export const saved = ref(stored(savedKey))
export const recent = ref(stored(recentKey))
function persist(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    /* Keep the in-session list. */
  }
}
export function toggleSaved(id: string) {
  if (!hitsById().has(id)) return
  saved.value = saved.value.includes(id)
    ? saved.value.filter((x) => x !== id)
    : [id, ...saved.value]
  persist(savedKey, saved.value)
}
export function remember(id?: string) {
  recent.value = id ? [id, ...recent.value.filter((x) => x !== id)].slice(0, 5) : []
  persist(recentKey, recent.value)
}

export function areaMatches(text: string) {
  const q = normalize(text)
  const series = seriesKey(text)
  // allow a spaced prefix while the last digit of a code like KL 01 is still missing
  const prefix = series.replace(/^([a-z]{2,3})[ -](?=\d)/, '$1')
  const transliteration = q.replace(/([aou])e/g, '$1')
  const exact: AreaHit[] = []
  const partial: AreaHit[] = []

  // compare the printed code and the stable map identifier separately
  for (const row of regions) {
    if (row.series === series || row.identifier === series) exact.push(row)
    else if (
      row.search.includes(q) ||
      row.series.startsWith(prefix) ||
      (row.key === 'd' && row.search.includes(transliteration))
    ) {
      partial.push(row)
    }
  }
  return { exact, partial }
}

export function resultsFor(text: string) {
  const q = normalize(text).replace(/\*$/, '?')
  const rows = (ids: string[]) => ids.flatMap((id) => hitsById().get(id) ?? [])
  if (!q)
    return [
      { title: 'Saved areas', rows: rows(saved.value) },
      { title: 'Recent', rows: rows(recent.value.filter((id) => !saved.value.includes(id))) },
      { title: 'Countries and territories', rows: directory },
    ]
  const countryHits = directory.filter((row) => row.search.includes(q))
  const { exact, partial } = areaMatches(text)
  const countryCode = (hit: Hit) => hit.key === normalizeCountryCode(q)
  return [
    { title: 'Exact country code', rows: countryHits.filter(countryCode) },
    { title: 'Exact area codes', rows: exact },
    { title: 'Countries and territories', rows: countryHits.filter((hit) => !countryCode(hit)) },
    { title: 'Areas', rows: partial },
  ]
}
