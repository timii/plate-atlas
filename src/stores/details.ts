import type { ICountryDetailCode, ICountryDetailExampleImages } from '@/models/country.model'
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { normalize, seriesKey } from '@/utils/countryCode'

export type DetailSortMode = 'name' | 'code'

export const useDetailsStore = defineStore('details', () => {
  const details = shallowRef<(ICountryDetailCode & { short?: string })[]>([])
  const exampleImages = ref<ICountryDetailExampleImages[]>([])
  const searchTerm = ref<string>('')
  const sortMode = ref<DetailSortMode>('name')

  // keep track of amount of all and mapped details
  const allDetailsLength = computed(() => details.value.length ?? 0)
  const mappedDetailsLength = computed(() => mappedDetails.value.length ?? 0)

  // filter and sort details in a deterministic order for all consumers
  const mappedDetails = computed(() => {
    const normalizedSearch = normalize(searchTerm.value)
    const series = seriesKey(searchTerm.value)
    const exact = (entry: (typeof details.value)[number]) =>
      series !== '' && seriesKey(entry.short ?? entry.code) === series

    // include both code and name in the search target
    const filtered = !normalizedSearch
      ? details.value
      : details.value.filter((detail) => {
          const target = normalize([detail.code, detail.name, detail.alias, detail.short].join(' '))
          return target.includes(normalizedSearch) || exact(detail)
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
    details,
    exampleImages,
    searchTerm,
    sortMode,
    allDetailsLength,
    mappedDetailsLength,
    mappedDetails,
  }
})
