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
  (index[key] ?? []).map((entry) => ({
    key,
    country,
    area: entry.code,
    code: entry.short || entry.code,
    name: entry.alias ? entry.name + ' · ' + entry.alias : entry.name,
    search: normalize([entry.code, entry.short, entry.alias, entry.name, entry.local].join(' ')),
  })),
)
export type Hit = (typeof directory)[number]
export const hitId = (row: Hit) => row.key + '/' + row.area
const byId = new Map([...directory, ...regions].map((row) => [hitId(row), row]))

function stored(key: string) {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(value)) {
      const ids = value
        .filter((id): id is string => typeof id === 'string')
        .map((id) => (id.startsWith('ua/') ? 'ua/' + ukraineArea(id.slice(3)) : id))
      return [...new Set(ids.filter((id) => byId.has(id)))]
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
  if (!byId.has(id)) return
  saved.value = saved.value.includes(id)
    ? saved.value.filter((x) => x !== id)
    : [id, ...saved.value]
  persist(savedKey, saved.value)
}
export function remember(id?: string) {
  recent.value = id ? [id, ...recent.value.filter((x) => x !== id)].slice(0, 5) : []
  persist(recentKey, recent.value)
}
export function resultsFor(text: string) {
  const q = normalize(text).replace(/\*$/, '?')
  const rows = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? [])
  if (!q)
    return [
      { title: 'Saved areas', rows: rows(saved.value) },
      { title: 'Recent', rows: rows(recent.value.filter((id) => !saved.value.includes(id))) },
      { title: 'Countries and territories', rows: directory },
    ]
  const exact = seriesKey(text)
  const areaCode = (hit: Hit) => seriesKey(hit.code) === exact || seriesKey(hit.area) === exact
  const transliteration = q.replace(/([aou])e/g, '$1')
  const countryHits = directory.filter((row) => row.search.includes(q))
  const regionHits = regions.filter(
    (row) =>
      row.search.includes(q) ||
      areaCode(row) ||
      (row.key === 'd' && row.search.includes(transliteration)),
  )
  const countryCode = (hit: Hit) => hit.key === normalizeCountryCode(q)
  return [
    { title: 'Exact country code', rows: countryHits.filter(countryCode) },
    { title: 'Exact area codes', rows: regionHits.filter(areaCode) },
    { title: 'Countries and territories', rows: countryHits.filter((hit) => !countryCode(hit)) },
    { title: 'Areas', rows: regionHits.filter((hit) => !areaCode(hit)) },
  ]
}
