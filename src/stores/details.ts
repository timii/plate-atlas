import type { ICountryDetailCode, ICountryDetailExampleImages } from '@/models/country.model'
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { inNation, ukNation } from '@/utils/geographicSearch'
import { normalize, seriesKey } from '@/utils/countryCode'

export type DetailSortMode = 'name' | 'code'

export const useDetailsStore = defineStore('details', () => {
  const country = ref('')
  const details = shallowRef<(ICountryDetailCode & { short?: string; local?: string })[]>([])
  const exampleImages = ref<ICountryDetailExampleImages[]>([])
  const searchTerm = ref<string>('')
  const nation = computed(() => ukNation(country.value, searchTerm.value))
  const sortMode = ref<DetailSortMode>('name')

  // keep track of amount of all and mapped details
  const allDetailsLength = computed(() => details.value.length ?? 0)
  const mappedDetailsLength = computed(() => mappedDetails.value.length ?? 0)

  // filter and sort details in a deterministic order for all consumers
  const mappedDetails = computed(() => {
    const normalizedSearch = normalize(searchTerm.value)
    const alternate =
      country.value === 'd' ? normalizedSearch.replace(/([aou])e/g, '$1') : normalizedSearch
    const series = seriesKey(searchTerm.value)
    const exact = (entry: (typeof details.value)[number]) =>
      series !== '' && seriesKey(entry.short ?? entry.code) === series

    // include both code and name in the search target
    const filtered = !normalizedSearch
      ? details.value
      : details.value.filter((detail) => {
          if (nation.value) return inNation(detail, nation.value)
          const target = normalize(
            [detail.code, detail.name, detail.alias, detail.short, detail.local].join(' '),
          )
          return target.includes(normalizedSearch) || target.includes(alternate) || exact(detail)
        })

    // Keep an exact code from the map ahead of partial matches such as KR and KRA.
    return [...filtered].sort((a, b) => {
      const byMatch = Number(exact(b)) - Number(exact(a))
      if (byMatch) return byMatch
      if (sortMode.value === 'code') {
        return (a.short ?? a.code).localeCompare(b.short ?? b.code)
      }

      return a.name.localeCompare(b.name)
    })
  })

  return {
    country,
    nation,
    details,
    exampleImages,
    searchTerm,
    sortMode,
    allDetailsLength,
    mappedDetailsLength,
    mappedDetails,
  }
})
