import type { ICountry, ICountryData } from '@/models/country.model'
import type { IDropdownItem } from '@/models/dropdown.model'
import { hasCountryDetailsFile } from '@/utils/countryDetailsLoader'
import {
  loadFavoriteCodes,
  normalizeFavoriteCode,
  pruneFavoriteCodes,
  saveFavoriteCodes,
} from '@/utils/favoriteStorage'
import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { countrySearch, exactCountryName, nationLinks } from '@/utils/geographicSearch'
import { normalize } from '@/utils/countryCode'
import type { AreaHit } from '@/components/map/lookup'

export type CountrySortMode = 'country' | 'code'
export type CountryGroupBy = 'none' | 'letter' | 'continent'

interface ResultRow {
  country: ICountry
  area?: AreaHit
}

interface ResultGroup {
  key: string
  label: string
  rows: ResultRow[]
  exact: boolean
}

const continentOrder = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'] as const

export const useCountriesStore = defineStore('countries', () => {
  const countries = ref<ICountryData>({ lastUpdate: '', countries: [] })
  const favorites = ref<string[]>(loadFavoriteCodes())

  // shared list controls for overview and future filter/sort components
  const searchTerm = ref('')
  const sortMode = ref<CountrySortMode>('country')
  const groupBy = ref<CountryGroupBy>('none')
  const selectedContinent = ref('all')
  const favoritesOnly = ref(false)

  const favoriteCodeSet = computed(() => new Set(favorites.value))
  const favoriteCount = computed(() => favorites.value.length)

  const countriesWithDetails = computed(() => {
    return countries.value.countries.filter((country) => {
      return hasCountryDetailsFile(country.code)
    })
  })

  const allCountriesLength = computed(() => countriesWithDetails.value.length)

  const lastUpdatedLabel = computed(() => {
    if (!countries.value.lastUpdate) return ''

    const date = new Date(countries.value.lastUpdate)
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }
    return date.toLocaleDateString(undefined, options)
  })

  const continentCounts = computed(() => {
    const counts = new Map<string, number>()
    countriesWithDetails.value.forEach((country) => {
      counts.set(country.continent, (counts.get(country.continent) ?? 0) + 1)
    })
    return counts
  })

  const sortDropdownItems = computed<IDropdownItem[]>(() => [
    { id: 1, label: 'Name', value: 'country', selected: sortMode.value === 'country' },
    { id: 2, label: 'Code', value: 'code', selected: sortMode.value === 'code' },
  ])

  const groupDropdownItems = computed<IDropdownItem[]>(() => [
    { id: 1, label: 'None', value: 'none', selected: groupBy.value === 'none' },
    { id: 2, label: 'Letter', value: 'letter', selected: groupBy.value === 'letter' },
    { id: 3, label: 'Continent', value: 'continent', selected: groupBy.value === 'continent' },
  ])

  const continentDropdownItems = computed<IDropdownItem[]>(() => {
    const items: IDropdownItem[] = [
      {
        id: 1,
        label: `All (${allCountriesLength.value})`,
        value: 'all',
        selected: selectedContinent.value === 'all',
      },
    ]

    continentOrder
      .filter((continent) => continentCounts.value.has(continent))
      .forEach((continent, index) => {
        items.push({
          id: index + 2,
          label: `${continent} (${continentCounts.value.get(continent) ?? 0})`,
          value: continent,
          selected: selectedContinent.value === continent,
        })
      })

    return items
  })

  // keep the worldwide index out of the initial country list download
  const lookup = shallowRef<typeof import('@/components/map/lookup')>()
  const lookupFailed = ref(false)
  const query = computed(() => normalize(searchTerm.value).replace(/\*$/, '?'))
  const searching = computed(() => Boolean(query.value))
  const loadingAreas = computed(() => searching.value && !lookup.value && !lookupFailed.value)

  let loading = false
  async function loadAreas() {
    if (lookup.value || loading) return
    loading = true
    lookupFailed.value = false
    try {
      lookup.value = await import('@/components/map/lookup')
    } catch {
      lookupFailed.value = true
    } finally {
      loading = false
    }
  }

  watch(searching, (active) => {
    if (active && !lookup.value) loadAreas()
  })

  const scopedCountries = computed(() =>
    countriesWithDetails.value.filter(
      (country) =>
        (selectedContinent.value === 'all' || selectedContinent.value === country.continent) &&
        (!favoritesOnly.value || isFavorite(country.code)),
    ),
  )

  const matchingCountries = computed(() =>
    scopedCountries.value.filter(
      (country) => !query.value || countrySearch(country).includes(query.value),
    ),
  )

  const matchingAreas = computed(() => {
    if (!searching.value || !lookup.value) return { exact: [], partial: [] }

    const allowed = new Set(scopedCountries.value.map((country) => country.code))
    const included = (hit: AreaHit) => allowed.has(hit.country.code)
    const { exact, partial } = lookup.value.areaMatches(searchTerm.value)
    return { exact: exact.filter(included), partial: partial.filter(included) }
  })

  const areaCount = computed(
    () => matchingAreas.value.exact.length + matchingAreas.value.partial.length,
  )
  const hasResults = computed(() => matchingCountries.value.length + areaCount.value > 0)

  function groupsFor(label: string, rows: ResultRow[], exact = false): ResultGroup[] {
    if (!rows.length) return []

    const name = (row: ResultRow) => row.area?.label ?? row.country.country
    const code = (row: ResultRow) => row.area?.code ?? row.country.code
    const field = sortMode.value === 'code' ? code : name
    // keep the international identifier above local codes with the same spelling
    rows.sort((a, b) => {
      if (exact && !!a.area !== !!b.area) return a.area ? 1 : -1
      return field(a).localeCompare(field(b))
    })

    if (groupBy.value === 'none') return [{ key: label, label, rows, exact }]

    const groups = new Map<string, ResultRow[]>()
    for (const row of rows) {
      const key =
        groupBy.value === 'letter' ? name(row)[0]?.toUpperCase() || '#' : row.country.continent
      const items = groups.get(key) ?? []
      items.push(row)
      groups.set(key, items)
    }

    return [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, rows]) => ({
        key: label + key,
        label: label ? label + ' · ' + key : key,
        rows,
        exact,
      }))
  }

  const groups = computed(() => {
    const exact: ResultRow[] = []
    const rest: ResultRow[] = []
    const countryKey = normalizeFavoriteCode(query.value)
    for (const country of matchingCountries.value) {
      const direct =
        normalizeFavoriteCode(country.code) === countryKey || exactCountryName(country, query.value)
      if (direct) exact.push({ country })
      else rest.push({ country })
      if (!searching.value && !favoritesOnly.value && country.code === 'UK') {
        for (const area of nationLinks(country)) rest.push({ country, area })
      }
    }

    const areaRow = (area: AreaHit) => ({ country: area.country, area })
    const { exact: codes, partial } = matchingAreas.value
    const direct = [...exact, ...codes.map(areaRow)]
    return [
      ...groupsFor(direct.length === 1 ? 'Exact match' : 'Exact matches', direct, true),
      ...groupsFor(searching.value ? 'Countries and territories' : '', rest),
      ...groupsFor('Areas', partial.map(areaRow)),
    ]
  })

  // preserve expanded groups when returning from a map or detail page
  const limits = ref<Record<string, number>>({})
  watch(
    [query, groupBy, sortMode, selectedContinent, favoritesOnly],
    () => {
      limits.value = {}
    },
    { flush: 'sync' },
  )

  const resultGroups = computed(() =>
    groups.value.map(({ key, label, rows, exact }) => {
      const initial = searching.value ? 20 : 40
      const limit = exact ? rows.length : Math.max(initial, limits.value[key] ?? 0)
      return { key, label, rows, limit }
    }),
  )

  function revealCountry(code: string) {
    for (const { key, rows } of groups.value) {
      const index = rows.findIndex((row) => !row.area && row.country.code === code)
      if (index >= 0) limits.value[key] = Math.max(limits.value[key] ?? 20, index + 1)
    }
  }

  function showMore(key: string, shown: number) {
    limits.value[key] = shown + 40
  }

  // keep store writes and storage writes coupled so favorites never drift
  function setFavoriteCodes(nextFavoriteCodes: string[]) {
    favorites.value = nextFavoriteCodes
    saveFavoriteCodes(nextFavoriteCodes)
  }

  // drop favorites that no longer exist in the currently shipped country dataset
  function syncFavoritesWithAvailableCountries() {
    const availableCodes = countriesWithDetails.value.map((country) => country.code)
    const nextFavoriteCodes = pruneFavoriteCodes(favorites.value, availableCodes)

    if (nextFavoriteCodes.length === favorites.value.length) {
      return
    }

    setFavoriteCodes(nextFavoriteCodes)
  }

  function isFavorite(code: string): boolean {
    return favoriteCodeSet.value.has(normalizeFavoriteCode(code))
  }

  function toggleFavorite(code: string) {
    const normalizedCode = normalizeFavoriteCode(code)
    if (!normalizedCode) {
      return
    }

    if (favoriteCodeSet.value.has(normalizedCode)) {
      setFavoriteCodes(favorites.value.filter((favoriteCode) => favoriteCode !== normalizedCode))
      return
    }

    setFavoriteCodes([...favorites.value, normalizedCode])
  }

  function setCountries(data: ICountryData) {
    countries.value = data
    syncFavoritesWithAvailableCountries()
  }

  return {
    countries,
    favorites,
    favoriteCount,
    searchTerm,
    sortMode,
    groupBy,
    selectedContinent,
    favoritesOnly,
    allCountriesLength,
    lastUpdatedLabel,
    sortDropdownItems,
    groupDropdownItems,
    continentDropdownItems,
    matchingCountries,
    resultGroups,
    showMore,
    revealCountry,
    areaCount,
    searching,
    loadingAreas,
    lookupFailed,
    loadAreas,
    hasResults,
    isFavorite,
    toggleFavorite,
    setCountries,
  }
})
