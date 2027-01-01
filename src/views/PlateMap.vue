<script lang="ts">
// Retain the framing when returning from the list or a plate detail page.
const cameras = new Map<string, Viewpoint>()
</script>
<script setup lang="ts">
import { computed, onBeforeUnmount, nextTick, ref, shallowRef, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import MapCanvas, { type MapItem, type Viewpoint } from '@/components/map/MapCanvas.vue'
import MapSheet from '@/components/map/MapSheet.vue'
import Search from '@/assets/icons/Search.vue'
import ContinentFilter from '@/components/map/ContinentFilter.vue'
import Snackbar from '@/components/shared/Snackbar.vue'
import IconButton from '@/components/shared/IconButton.vue'
import SearchBar from '@/components/shared/SearchBar.vue'
import CodeResults from '@/components/shared/CodeResults.vue'
import CodeChip from '@/components/shared/CodeChip.vue'
import Dropdown from '@/components/shared/Dropdown.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import MapSelection from '@/components/map/MapSelection.vue'
import LookupStatus from '@/components/map/LookupStatus.vue'
import WorldLookup from '@/components/map/WorldLookup.vue'
import { countries, remember, hitId, type Hit } from '@/components/map/lookup'
import { codeCoverage, countCoverage, type Coverage } from '@/components/map/coverage'
import { CONTINENT_TONE_MAP, getContinentTone, getToneStyle } from '@/constants/continentTone'

import {
  regionsFor,
  continentLayer,
  contextLayer,
  type LocalLayers,
  type MapLayer,
  type MapShape,
} from '@/components/map/layers'
import { isOfTypeCodes, isOfTypeExampleImages, type ICountryDetails } from '@/models/country.model'
import { pickMirroredAssetUrl, thumbnailUrl } from '@/utils/assetUrl'
import { loadCountryDetails } from '@/utils/countryDetailsLoader'
import { normalizeCountryCode } from '@/utils/favoriteStorage'
import places from 'virtual:plate-places'
import { inNation, northernIrelandFormat, ukNation } from '@/utils/geographicSearch'
import { countryCodeLabel, normalize, seriesKey } from '@/utils/countryCode'

const route = useRoute()
const router = useRouter()
const regions = import.meta.glob<MapLayer>(
  ['/src/data/maps/*.json', '!/src/data/maps/world.json'],
  { import: 'default' },
)
const countryItems = new Map<string, MapItem>(
  countries.map((c) => [
    normalizeCountryCode(c.code),
    { label: countryCodeLabel(c.code), name: c.country, tone: getContinentTone(c.continent) },
  ]),
)
const key = computed(() => normalizeCountryCode(String(route.params.code ?? '')))
const country = computed(() => countries.find((c) => normalizeCountryCode(c.code) === key.value))
const details = shallowRef<ICountryDetails>()
const baseLayer = shallowRef<MapLayer>()
const subregions = import.meta.glob<LocalLayers>('/src/data/subregions/*.json', {
  import: 'default',
})
const localLayers = shallowRef<LocalLayers>({})
const continent = computed(() => {
  const value = route.query.continent
  return (!country.value || country.value.continent === value) &&
    typeof value === 'string' &&
    Object.hasOwn(CONTINENT_TONE_MAP, value)
    ? value
    : ''
})
const sourceQuery = computed(() => (continent.value ? { continent: continent.value } : {}))
const visibleCountries = computed(() =>
  countries.filter((c) => !continent.value || c.continent === continent.value),
)
const world = shallowRef<MapLayer>()
const worldFailed = ref(false)

async function loadWorld() {
  if (world.value) return
  worldFailed.value = false
  try {
    world.value = (await import('@/data/maps/world.json')).default
  } catch {
    worldFailed.value = true
  }
}

const worldMap = computed(
  () =>
    world.value &&
    continentLayer(
      world.value,
      country.value ? '' : continent.value,
      new Set(visibleCountries.value.map((c) => normalizeCountryCode(c.code))),
    ),
)
function filterContinent(name: string) {
  if (settings.value) {
    settings.value.open = false
    settings.value.querySelector('summary')?.focus()
  }
  router.push({ name: 'map', query: continent.value === name ? {} : { continent: name } })
}
const failed = ref(false)
const localFailed = ref(false)
const search = ref('')
const selected = shallowRef<MapShape>()
const countryShape = computed(() =>
  world.value?.shapes.find((shape) => shape.codes.includes(key.value)),
)
const selectedCode = ref('')
const panel = ref<HTMLElement>()
const lookup = ref<InstanceType<typeof SearchBar>>()
const compactHeight = window.matchMedia('(max-height:500px) and (max-width:559px)')
const heading = ref<HTMLElement>()
const infoOpen = ref(false)
const infoButton = ref<HTMLButtonElement>()
const snackbar = ref<InstanceType<typeof Snackbar>>()
const searching = ref(false)
const keyboardInset = ref(0)
const viewportTop = ref(0)
function resizeLookup() {
  const view = window.visualViewport
  viewportTop.value = view?.scale === 1 ? Math.max(0, view.offsetTop) : 0
  keyboardInset.value =
    view && view.scale === 1 ? Math.max(0, window.innerHeight - view.height - view.offsetTop) : 0
}
window.visualViewport?.addEventListener('resize', resizeLookup)
window.visualViewport?.addEventListener('scroll', resizeLookup)
onBeforeUnmount(() => {
  window.visualViewport?.removeEventListener('resize', resizeLookup)
  window.visualViewport?.removeEventListener('scroll', resizeLookup)
})
interface LookupPosition {
  path: string
  code: string
  query: string
  top: number
  resultsTop: number
  level: number
}
const level = ref(compactHeight.matches ? 0 : 1)
const labelModes = [
  { id: 1, value: 'auto', label: 'Auto' },
  { id: 2, value: 'codes', label: 'Codes' },
  { id: 3, value: 'names', label: 'Names' },
  { id: 4, value: 'none', label: 'No labels' },
] as const
const labels = ref<(typeof labelModes)[number]['value']>('auto')
const labelsOpen = ref(false)
const labelItems = computed(() =>
  labelModes
    .filter(
      ({ value }) =>
        !regional.value?.outline || !hasMarkers.value || value === 'names' || value === 'none',
    )
    .map((mode) => ({ ...mode, selected: labels.value === mode.value })),
)
const osm = computed(() => ['cgo', 'cl', 'ma', 'sk', 'srb', 'hr', 'dz', 'kz'].includes(key.value))
const borders = ref(true)
const expanded = ref(false)
const selectionPanel = ref<InstanceType<typeof MapSelection>>()
const sidebarHidden = ref(false)
const settings = ref<HTMLDetailsElement>()
const viewId = computed(() =>
  details.value ? key.value + (region.value ? '/' + region.value.id : '') : continent.value,
)
const worldwide = ref('')
const savedSearch = new Map<string, string>()
const canvasRef = ref<InstanceType<typeof MapCanvas>>()
function dismissSettings(event: Event) {
  if (settings.value && !settings.value.contains(event.target as Node)) settings.value.open = false
}
window.addEventListener('focusin', dismissSettings)
onBeforeUnmount(() => window.removeEventListener('focusin', dismissSettings))
window.addEventListener('pointerdown', dismissSettings)
onBeforeUnmount(() => window.removeEventListener('pointerdown', dismissSettings))
const stackedLayout = window.matchMedia(
  '(max-width:559px), (max-width:850px) and (min-height:501px)',
)
const expandedButton = ref<InstanceType<typeof IconButton>>()
function toggleFullscreen() {
  expanded.value = !expanded.value
  if (expanded.value && stackedLayout.matches) level.value = 0
}

function escape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented) return
  if (settings.value?.open) {
    settings.value.open = false
    settings.value.querySelector('summary')?.focus()
  } else if (infoOpen.value) {
    toggleInfo()
  } else if (expanded.value) {
    expanded.value = false
    expandedButton.value?.focus()
  } else if (level.value === 2) level.value = 1
}
window.addEventListener('keydown', escape)
onBeforeUnmount(() => window.removeEventListener('keydown', escape))
const areaData = computed(() =>
  details.value && isOfTypeCodes(details.value) ? details.value : undefined,
)
const linkedExamples = computed(
  () => areaData.value?.examples?.flatMap((group) => group.images) ?? [],
)
const unavailablePhotos = ref(new Set<string>())
const examples = computed(() =>
  details.value && isOfTypeExampleImages(details.value) ? details.value : [],
)
const areas = computed(() => new Map(areaData.value?.entries.map((area) => [area.code, area])))
const groups = computed(() =>
  regionsFor(areaData.value?.groups, baseLayer.value, areas.value, localLayers.value),
)
const localCounts = computed(() => new Map(groups.value.map((g) => [g.parent, g.codes.size])))
const region = computed(() => {
  const area = route.query.area
  if (typeof area === 'string')
    return groups.value.find((g) => g.codes.has(area) || g.parent.codes.includes(area))
  return groups.value.find((g) => g.id === route.query.region)
})
const regional = computed(() =>
  region.value && baseLayer.value
    ? (region.value.layer ?? contextLayer(region.value.parent, baseLayer.value))
    : baseLayer.value,
)
const activeLayer = computed(() => regional.value ?? worldMap.value)
const hasMarkers = computed(() => regional.value?.shapes.some((shape) => !shape.path))
const contextOnly = computed(() => !!region.value && !region.value.layer)
const parentSelection = computed(() => region.value?.parent.codes.includes(selectedCode.value))
const scopeSize = computed(() => region.value?.codes.size ?? coverage.value.size)
const coverage = computed(() =>
  areaData.value && baseLayer.value
    ? codeCoverage(areaData.value, baseLayer.value, localLayers.value)
    : new Map<string, Coverage>(),
)
const coverageLabels = {
  boundary: 'Mapped boundaries',
  marker: 'Place markers',
  parent: 'Region only',
  historical: 'Historical',
  special: 'Special series',
  unresolved: 'Unresolved',
}
const coverageRows = computed(() => {
  const counts = countCoverage(coverage.value, region.value?.codes)
  return (Object.keys(counts) as Coverage[])
    .filter((key) => counts[key])
    .map((key) => ({ label: coverageLabels[key], count: counts[key] }))
})
const markerLabel = computed(() => {
  if (key.value === 's') return 'Historical seats'
  if (key.value === 'bru') return 'Historical registration towns'
  if (key.value === 'al') return 'Former district seats'
  if (['uk', 'mgl', 'lar', 'cn'].includes(key.value)) return 'Location markers'
  if (key.value === 'ci') return 'Historical towns'
  if (key.value === 'ma') return 'District markers'
  if (key.value === 'ind' && region.value?.id === 'DL') return 'Localities'
  return 'Town markers'
})
function listNote(code: string) {
  const status = coverage.value.get(code)
  if (localFailed.value && status === 'parent') return 'Local map unavailable'
  if (status === 'parent' || status === 'special') return coverageLabels[status]
  if (status === 'unresolved') return 'List only'
}
const parents = computed(
  () => new Map(groups.value.flatMap((g) => g.parent.codes.map((code) => [code, g] as const))),
)
function displayCode(code: string) {
  return mapped.value.get(code)?.[0]?.short ?? code
}
const longCodes = computed(() =>
  areaData.value?.entries.some((area) => displayCode(area.code).length > 4),
)
const items = computed(() => {
  if (!regional.value) return countryItems
  const tone = getContinentTone(country.value?.continent)
  const result = new Map(
    [...areas.value].map(([code, area]) => [code, { name: area.name, label: code, tone }]),
  )
  for (const shape of regional.value.shapes) {
    if (shape.prefix && shape.name) {
      result.set(shape.prefix, { name: shape.name, label: shape.prefix, tone })
    }
  }
  return result
})
const mapped = computed(() => {
  const result = new Map<string, MapShape[]>()
  for (const shape of regional.value?.shapes ?? []) {
    for (const code of shape.codes) {
      const matches = result.get(code) ?? []
      matches.push(shape)
      result.set(code, matches)
    }
  }
  return result
})
const unmatched = computed(
  () => regional.value?.shapes.filter((shape) => !shape.codes.length && !shape.prefix) ?? [],
)
const selection = computed(() => {
  const prefix = selected.value?.prefix
  if (prefix)
    return areaData.value?.groups?.[prefix]?.flatMap((code) => areas.value.get(code) ?? []) ?? []
  const codes = selectedCode.value ? [selectedCode.value] : (selected.value?.codes ?? [])
  return codes.flatMap((code) => areas.value.get(code) ?? [])
})
const shared = computed(() => (mapped.value.get(selectedCode.value)?.length ?? 0) > 1)
const activeName = computed(
  () =>
    // These series also identify official vehicles. The district name omits that use.
    (key.value === 'd' &&
      ['B', 'BN', 'HB', 'HH'].includes(selection.value[0]?.code ?? '') &&
      selection.value[0]?.name) ||
    (selected.value &&
      !selected.value.path &&
      selection.value[0]?.kind === 'historical' &&
      selection.value[0].name) ||
    (selectedCode.value &&
      (shared.value || !selected.value?.path || selected.value.city) &&
      selection.value[0]?.name) ||
    (!selectedCode.value && selected.value?.city) ||
    selected.value?.name ||
    selection.value[0]?.name ||
    (selected.value ? 'Unassigned area' : ''),
)
const sheetTitle = computed(
  () =>
    (infoOpen.value && country.value?.country) ||
    (level.value === 2 && (areaData.value || !country.value) && 'Back to map') ||
    (level.value === 0 &&
      activeName.value &&
      [
        selectedCode.value ||
          selected.value?.primary ||
          (!selected.value?.city && selection.value[0]?.code),
        activeName.value,
      ]
        .filter(Boolean)
        .join(' · ')) ||
    (country.value ? (areaData.value ? 'Area codes' : 'Plate details') : 'Find a plate'),
)
const query = computed(() => normalize(search.value.trim()))
const nation = computed(() => ukNation(key.value, search.value))
const alternative = computed(() =>
  key.value === 'd' ? query.value.replace(/([aou])e/g, '$1') : query.value,
)
const seriesQuery = computed(() => seriesKey(search.value))
function exact(code: string) {
  return (
    seriesKey(code) === seriesQuery.value ||
    !!mapped.value.get(code)?.some((s) => s.short && seriesKey(s.short) === seriesQuery.value)
  )
}
const restoredCode = ref('')
const areaResults = computed(() => {
  if (!query.value && !region.value) return areaData.value?.entries ?? []
  const results =
    areaData.value?.entries.filter((area) => {
      if (region.value && !region.value.codes.has(area.code)) return false
      if (nation.value) return inNation(area, nation.value)
      const names =
        mapped.value.get(area.code)?.map((s) => [s.name, s.short, s.state].join(' ')) ?? []
      const text = normalize(
        [area.code, area.name, area.alias, places[key.value]?.[area.code]?.local, ...names].join(
          ' ',
        ),
      )
      return text.includes(query.value) || text.includes(alternative.value) || exact(area.code)
    }) ?? []
  if (!query.value) return results
  return results.sort((a, b) => Number(exact(b.code)) - Number(exact(a.code)))
})
async function toggleInfo() {
  infoOpen.value = !infoOpen.value
  if (infoOpen.value && stackedLayout.matches && panel.value && panel.value.clientHeight < 180)
    level.value = 2
  await nextTick()
  panel.value?.scrollTo(0, 0)
  if (!infoOpen.value) infoButton.value?.focus({ preventScroll: true })
}

onBeforeRouteLeave((to, from) => {
  const state = window.history.state
  if (state?.current !== from.fullPath) return
  const fromInfo = to.name === 'detail' && to.hash === '#plate-examples' && !to.query.area
  if (!fromInfo && !state.galleryReturn) return
  const galleryReturn = fromInfo ? { open: infoOpen.value, level: level.value } : null
  window.history.replaceState({ ...state, galleryReturn }, '')
})

async function widenSearch() {
  const term = search.value
  await router.push({
    name: 'map',
    params: { code: key.value },
    query: country.value ? sourceQuery.value : {},
  })
  search.value = term
  await nextTick()
  lookup.value?.focus()
}
async function openSearch() {
  infoOpen.value = false
  level.value = 2
  await nextTick()
  lookup.value?.focus()
}
function searchFocus() {
  searching.value = true
  infoOpen.value = false
  if (stackedLayout.matches) level.value = 2
}
watch([search, worldwide], async () => {
  if (!searching.value || (!search.value && !worldwide.value)) return
  await nextTick()
  const field = panel.value?.querySelector('.lookup-search')
  if (field && stackedLayout.matches) field.scrollIntoView({ block: 'start' })
})

watch(
  key,
  async (code, previous, onCleanup) => {
    if (previous) savedSearch.set(previous, search.value)
    if (settings.value) settings.value.open = false
    sidebarHidden.value = false
    let stale = false
    onCleanup(() => {
      stale = true
    })
    unavailablePhotos.value.clear()
    baseLayer.value = undefined
    localLayers.value = {}
    details.value = undefined
    const area = typeof route.query.area === 'string' ? route.query.area : ''
    search.value = ukNation(code, area) ?? savedSearch.get(code) ?? ''
    failed.value = false
    localFailed.value = false
    searching.value = false
    infoOpen.value = false
    level.value = compactHeight.matches ? 0 : 1
    labels.value = 'auto'
    borders.value = true
    selectedCode.value = ''
    selected.value = undefined
    if (!country.value) return loadWorld()

    // Keep the text lookup available if a boundary file fails to load.
    const layer = regions[`/src/data/maps/${code}.json`]
    if (!layer) loadWorld()
    const [detailResult, mapResult, localResult] = await Promise.allSettled([
      loadCountryDetails(code),
      layer?.(),
      subregions['/src/data/subregions/' + code + '.json']?.(),
    ])
    if (stale) return
    if (detailResult.status === 'rejected') {
      failed.value = true
      return loadWorld()
    }
    if (mapResult.status === 'rejected') loadWorld()
    details.value = detailResult.value
    if (mapResult.status === 'fulfilled' && mapResult.value) {
      baseLayer.value = mapResult.value
      localFailed.value = localResult.status === 'rejected'
      if (localResult.status === 'fulfilled' && localResult.value)
        localLayers.value = localResult.value
    }

    // Let the selection watcher finish setting the default sheet position first.
    const saved = window.history.state?.galleryReturn
    if (saved && linkedExamples.value.length) {
      await nextTick()
      if (stale) return
      infoOpen.value = saved.open || stackedLayout.matches
      level.value = saved.level || 1
      await nextTick()
      panel.value?.querySelector<HTMLElement>('.gallery-link')?.focus()
    }
  },
  { immediate: true },
)

// Both the country result and the world breadcrumb disappear on navigation.
watch([key, continent, () => region.value?.id], ([code, , id], [previous, , last]) => {
  restoredCode.value = ''
  if (code === previous && id !== last) search.value = ''
  if (settings.value) settings.value.open = false
  sidebarHidden.value = false
  infoOpen.value = false
  searching.value = false
  level.value = compactHeight.matches ? 0 : 1
  nextTick(() => {
    panel.value?.scrollTo(0, 0)
    if (!selectedCode.value && !selected.value) heading.value?.focus({ preventScroll: true })
  })
})
watch(regional, (layer) => {
  labels.value = layer?.outline && hasMarkers.value ? 'names' : 'auto'
})

function openCountry(code: string) {
  return router.push({
    name: 'map',
    params: { code: normalizeCountryCode(code) },
    query: sourceQuery.value,
  })
}

function openHit(hit: Hit) {
  if (worldwide.value.trim()) remember(hitId(hit))
  router.push({
    name: 'map',
    params: { code: hit.key },
    query: { ...sourceQuery.value, area: hit.area || undefined },
  })
}

function navigateSelection(query: { area: string } | { shape: string; region?: string }) {
  const destination = {
    name: 'map',
    params: { code: key.value },
    query: { ...sourceQuery.value, ...query },
  }
  if (router.resolve(destination).fullPath === route.fullPath) {
    showSelection()
    return
  }
  // Keep the province in history, but replace selections when comparing neighbors.
  const enteringChild =
    parentSelection.value && ('shape' in query || region.value?.codes.has(query.area))
  const fromNation = typeof route.query.area === 'string' && ukNation(key.value, route.query.area)
  if (!enteringChild && !fromNation && (route.query.area || route.query.shape))
    router.replace(destination)
  else router.push(destination)
}
function choose(shape: MapShape) {
  if (!regional.value) {
    openCountry(shape.codes[0]!)
    return
  }
  if (window.history.state?.mapLookup) {
    window.history.replaceState({ ...window.history.state, mapLookup: null }, '')
  }
  search.value = ''
  const group = groups.value.find((g) => g.parent === shape)
  if (group) {
    router.push({
      name: 'map',
      params: { code: key.value },
      query: { ...sourceQuery.value, region: group.id },
    })
    return
  }
  const id = shape.id ?? shape.prefix ?? String(regional.value.shapes.indexOf(shape))
  navigateSelection({ shape: id, region: region.value?.id })
}

function chooseCode(code: string, event?: MouseEvent) {
  // A local result can replace the entire country list with a different region.
  if (event && !selected.value && !selectedCode.value) {
    const mapLookup: LookupPosition = {
      path: route.fullPath,
      code,
      query: search.value,
      top: panel.value?.scrollTop ?? 0,
      resultsTop: panel.value?.querySelector('.areas')?.scrollTop ?? 0,
      level: level.value,
    }
    // A user can revisit this same list multiple times with Back and Forward.
    window.history.replaceState({ ...window.history.state, mapLookup }, '')
  }
  if (search.value.trim()) remember(key.value + '/' + code)
  navigateSelection({ area: code })
}

watch([details, regional, () => route.query], async () => {
  if (!details.value) return
  const area = typeof route.query.area === 'string' ? route.query.area : ''
  const id = route.query.shape
  const hadSelection = !!(selected.value || selectedCode.value)
  selectedCode.value = areas.value.has(area) ? area : ''
  selected.value = selectedCode.value
    ? parentSelection.value
      ? region.value?.parent
      : mapped.value.get(selectedCode.value)?.[0]
    : regional.value?.shapes.find((shape, i) => (shape.id ?? shape.prefix ?? String(i)) === id)
  if (!selectedCode.value && !selected.value) {
    if (ukNation(key.value, area)) level.value = 1
    if (hadSelection) {
      const previous: LookupPosition | undefined = window.history.state?.mapLookup
      if (previous?.path === route.fullPath) {
        restoredCode.value = previous.code
        search.value = previous.query
        level.value = previous.level
        await nextTick()
        panel.value?.scrollTo(0, previous.top)
        const result = panel.value?.querySelector<HTMLButtonElement>(
          `[data-area="${CSS.escape(previous.code)}"]`,
        )
        result?.closest('details')?.setAttribute('open', '')
        panel.value?.querySelector('.areas')?.scrollTo(0, previous.resultsTop)
        result?.focus({ preventScroll: true })
        // The split panel can shrink when the keyboard closes and country details return.
        if (!stackedLayout.matches) result?.scrollIntoView({ block: 'nearest' })
      } else {
        await nextTick()
        if (contextOnly.value) heading.value?.focus({ preventScroll: true })
        else canvasRef.value?.focus()
      }
    }
    return
  }
  await showSelection()
})
async function showSelection() {
  infoOpen.value = false
  searching.value = false
  sidebarHidden.value = false
  level.value = 1
  await nextTick()
  panel.value?.scrollTo(0, 0)
  selectionPanel.value?.focus()
}

const parentRoute = computed(() =>
  router.resolve({
    name: 'map',
    params: { code: key.value },
    query: { ...sourceQuery.value, region: region.value?.id },
  }),
)

function clearArea() {
  const { fullPath } = parentRoute.value
  if (window.history.state?.back === fullPath) router.back()
  else router.replace(fullPath)
}
</script>

<template>
  <section
    class="map-page"
    :class="{
      expanded,
      hiddenSidebar: sidebarHidden,
      searching,
      keyboard: keyboardInset + viewportTop > 0,
    }"
    :style="{
      ...getToneStyle(country?.continent),
      '--keyboard-inset': keyboardInset + 'px',
      '--viewport-top': viewportTop + 'px',
    }"
  >
    <header class="map-header">
      <div class="trail">
        <RouterLink
          v-if="country || continent"
          class="back"
          :class="{ ancestor: region }"
          :aria-label="country && continent ? 'Back to ' + continent : 'World map'"
          :to="{ name: 'map', query: country ? sourceQuery : {} }"
          >{{ country && continent ? continent : 'World map' }}</RouterLink
        >
        <RouterLink
          v-if="region && country"
          class="back"
          :aria-label="'Back to ' + country.country"
          :to="{ name: 'map', params: { code: key }, query: sourceQuery }"
          >{{ country.country }}</RouterLink
        >
        <img
          v-if="country?.flagThumbLocal && !region"
          class="flag"
          :src="pickMirroredAssetUrl(country.flagThumbLocal)"
          alt=""
        />
        <h1 ref="heading" tabindex="-1">
          <a
            v-if="region && activeName && !parentSelection"
            :href="parentRoute.href"
            @click.left.exact.prevent="clearArea"
          >
            {{ region.name }}
          </a>
          <template v-else>{{
            region?.name ?? country?.country ?? (continent || 'World map')
          }}</template>
        </h1>
        <span v-if="activeName && !parentSelection" class="current">{{ activeName }}</span>
        <span v-if="!country" class="total"
          >{{ visibleCountries.length }} countries and territories</span
        >
      </div>
      <div class="display">
        <details ref="settings" class="settings" @toggle="labelsOpen = false">
          <summary aria-label="Map options" title="Map options">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5" />
            </svg>
            <span>Map options</span>
          </summary>
          <div class="options">
            <Dropdown
              v-if="!contextOnly"
              label="Labels"
              :list="labelItems"
              :open="labelsOpen"
              @toggle="labelsOpen = $event"
              @select="labels = $event.value"
            />
            <label v-if="regional?.borders"
              ><input v-model="borders" type="checkbox" /> State borders</label
            >
            <ContinentFilter v-if="!country" :selected="continent" @select="filterContinent" />
            <div v-else-if="regional" class="legend">
              <span v-if="localFailed"
                >Local maps could not load. Coverage counts are unavailable.</span
              >
              <dl v-else class="coverage" aria-label="Code coverage">
                <div class="coverage-total">
                  <dt>{{ region ? 'Local codes' : 'Area codes' }}</dt>
                  <dd>{{ scopeSize }}</dd>
                </div>
                <div v-for="row in coverageRows" :key="row.label">
                  <dt>{{ row.label }}</dt>
                  <dd>{{ row.count }}</dd>
                </div>
              </dl>
              <span v-if="unmatched.length">
                <i class="hatch"></i>{{ unmatched.length }} unassigned
                {{ unmatched.length === 1 ? 'outline' : 'outlines' }}
              </span>
              <span v-if="!region && areas.size > coverage.size"
                >{{ areas.size - coverage.size }} reference
                {{ areas.size - coverage.size === 1 ? 'entry' : 'entries' }} excluded</span
              >
              <span v-if="key === 'f'">Overseas insets use separate scales.</span>
              <span v-if="hasMarkers && !contextOnly"
                >Markers show reference locations. Issuing areas may vary.</span
              >
            </div>
          </div>
        </details>
        <IconButton
          class="toggle-sidebar"
          :aria-expanded="!sidebarHidden"
          :label="sidebarHidden ? 'Show search panel' : 'Hide search panel'"
          @click="sidebarHidden = !sidebarHidden"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M14 4v16" />
            <path :d="sidebarHidden ? 'm10 9-3 3 3 3' : 'm7 9 3 3-3 3'" />
          </svg>
        </IconButton>
        <IconButton
          ref="expandedButton"
          :aria-pressed="expanded"
          :label="expanded ? 'Exit full screen' : 'Full screen'"
          @click="toggleFullscreen"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              :d="
                expanded
                  ? 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6'
                  : 'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6'
              "
            />
          </svg>
        </IconButton>
      </div>
    </header>
    <div class="explorer" :data-level="level">
      <div class="map-panel">
        <div v-if="contextOnly && region && regional?.frame" class="region-outline">
          <svg
            :viewBox="regional.frame.join(' ')"
            role="img"
            :aria-label="region.name + ' outline only'"
          >
            <path :d="regional.outline" />
          </svg>
        </div>
        <MapCanvas
          v-else-if="activeLayer"
          ref="canvasRef"
          :key="viewId"
          :view-id="viewId"
          :initial-view="cameras.get(viewId)"
          @remember="(id, view) => cameras.set(id, view)"
          :labels="labels"
          :borders="borders"
          :layer="activeLayer"
          :world="!regional"
          :items="items"
          :local-counts="localCounts"
          :selected="
            regional ? (parentSelection ? undefined : selected) : details ? countryShape : undefined
          "
          :selected-code="regional ? selectedCode : undefined"
          :context-state="regional ? selection[0]?.contextState : undefined"
          @choose="choose"
        />
        <button v-else-if="worldFailed" type="button" class="retry-world" @click="loadWorld">
          Retry loading map
        </button>
        <span v-else role="status" class="sr-only">Loading map</span>

        <button
          v-if="level === 0 && (!country || areaData)"
          class="float-search"
          @click="openSearch"
        >
          <Search />
          {{ country ? 'Find an area' : 'Find a plate' }}
        </button>
        <div class="map-credit" v-if="regional">
          <span v-if="contextOnly && localFailed"
            >Local map unavailable · {{ scopeSize }} codes in list</span
          >
          <span v-else-if="contextOnly"
            >Region outline only · {{ scopeSize }} local {{ scopeSize === 1 ? 'code' : 'codes' }} in
            list</span
          >
          <span v-else-if="key === 'cn' && !region">Select a province to see local codes</span>
          <span v-else-if="key === 'pl' && !region"
            >Select a voivodeship to see cities and counties</span
          >
          <span v-else-if="!region && groups.length">Select a region to explore local codes</span>
          <span v-else-if="regional.outline && !hasMarkers"
            >{{ mapped.size }} documented township{{ mapped.size === 1 ? '' : 's' }}</span
          >
          <span v-else
            >{{ mapped.size }} of {{ scopeSize }} codes
            {{ hasMarkers ? 'located' : 'mapped' }}</span
          >
          <span v-if="unmatched.length"
            ><i class="hatch"></i> Unassigned ({{ unmatched.length }})</span
          >
          <span v-if="hasMarkers && !contextOnly">{{ markerLabel }} · © GeoNames</span>
          <a
            v-if="osm"
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            >© OpenStreetMap contributors</a
          >
          <span v-else-if="key === 'f'">Overseas insets</span>
          <span v-else-if="key === 'rmm'">© IGM · OCHA</span>
          <span v-else-if="key === 'usa'">Alaska and Hawaii inset</span>
        </div>
      </div>
      <MapSheet v-model="level" :title="sheetTitle">
        <template #action>
          <button
            v-if="country && areaData"
            type="button"
            ref="infoButton"
            class="country-toggle"
            :aria-label="infoOpen ? 'Back to area codes' : 'Country info'"
            aria-controls="country-info"
            :aria-expanded="infoOpen"
            @click="toggleInfo"
          >
            <img
              v-if="!infoOpen && country.flagThumbLocal"
              :src="pickMirroredAssetUrl(country.flagThumbLocal)"
              alt=""
            />
            <span>{{ infoOpen ? '← Back' : 'Country info' }}</span>
          </button>
        </template>
        <aside v-if="!country" ref="panel" aria-label="Country lookup">
          <h2 class="lookup-heading">Find a plate</h2>
          <SearchBar
            ref="lookup"
            class="lookup-search"
            v-model:text="worldwide"
            @focusin="searchFocus"
            aria-label="Search countries and area codes"
            placeholder="Country, area or code"
          />
          <WorldLookup
            :continent="continent"
            :query="worldwide"
            @open="openHit"
            @widen="widenSearch"
          />
        </aside>

        <aside v-else ref="panel" :key="key" aria-label="Plate information">
          <MapSelection
            @notify="snackbar?.show($event)"
            v-if="selected || selection.length"
            :key="selectedCode || route.query.shape?.toString()"
            ref="selectionPanel"
            :country="key"
            :shape="selected"
            :code="selectedCode"
            :name="activeName"
            :entries="selection"
            :examples="linkedExamples"
            :shared="mapped.get(selectedCode) ?? []"
            :coverage="coverage.get(selectedCode)"
            :map-unavailable="!regional || (localFailed && contextOnly)"
            :marker="!!selected && !selected.path && !parentSelection"
            @clear="clearArea"
            @select="chooseCode"
          />
          <div id="country-info" :class="{ 'country-info': areaData, open: infoOpen }">
            <div class="identity">
              <img
                v-if="country.flagThumbLocal"
                :src="pickMirroredAssetUrl(country.flagThumbLocal)"
                alt=""
              />
              <h2>{{ country.code.endsWith('?') ? 'Internal code' : 'Country code' }}</h2>
              <CodeChip class="country-code" :text="countryCodeLabel(country.code)" accented />
            </div>
            <p v-if="country.fromYear || country.previousCodes" class="history">
              <span v-if="country.fromYear && country.fromYear !== '?'"
                >Since {{ country.fromYear }}</span
              >
              <span v-if="country.previousCodes">Previous codes · {{ country.previousCodes }}</span>
            </p>
            <div class="links">
              <RouterLink
                :to="{
                  name: 'detail',
                  params: { code: key },
                  query: { ...sourceQuery, area: nation },
                }"
                >Plate details</RouterLink
              >
              <RouterLink
                v-if="linkedExamples.length"
                class="gallery-link"
                :to="{
                  name: 'detail',
                  params: { code: key },
                  query: sourceQuery,
                  hash: '#plate-examples',
                }"
                >Examples ({{ linkedExamples.length }})</RouterLink
              >
              <RouterLink :to="{ name: 'overview', hash: '#country-' + key.replaceAll(' ', '-') }"
                >Show in list</RouterLink
              >
            </div>
            <details v-if="areaData || country.notes" class="notes" :open="infoOpen">
              <summary>{{ areaData ? 'Plate format and notes' : 'Country notes' }}</summary>
              <p v-if="areaData">{{ areaData.format }}</p>
              <p v-if="country.notes">{{ country.notes }}</p>
              <p v-if="key === 'd'">
                Districts and municipalities · © BKG (2026), 31 December 2024.
                <a href="https://www.govdata.de/dl-de/by-2-0">dl-de/by-2-0</a>
              </p>
              <p v-if="key === 'j'">
                Jurisdictions from MLIT · 2021 municipal boundaries via SmartNews.
              </p>
              <p v-if="key === 'hr'">
                Gunja and Vrbanja appear under ŽU in 2008. The 2017 schedule omits both.
              </p>
            </details>
          </div>
          <EmptyState
            v-if="failed"
            title="Plate data could not load"
            message="Try opening the plate details again."
            aria-live="assertive"
          />
          <p v-else-if="!details" role="status">Loading plate information…</p>
          <template v-else-if="areaData">
            <p v-if="!regional">Map unavailable. Search all {{ areas.size }} entries below.</p>
            <div v-if="region" class="region-summary">
              <button
                v-for="code in region.parent.codes"
                :key="code"
                :data-area="code"
                :class="{ 'long-parent': code.length > 4 }"
                :aria-label="'Show regional code ' + code"
                @click="chooseCode(code, $event)"
              >
                <CodeChip :text="code" accented :multiline="code.length > 4" />
              </button>
              <CodeChip v-if="region.parent.prefix" :text="region.id" accented />
              <span>{{ scopeSize }} local {{ scopeSize === 1 ? 'code' : 'codes' }}</span>
            </div>
            <h2 v-else class="lookup-heading">Area codes</h2>
            <SearchBar
              ref="lookup"
              class="lookup-search"
              v-model:text="search"
              @focusin="searchFocus"
              :placeholder="region ? 'Search in ' + region.name : 'Search by area or code'"
              :aria-label="region ? 'Search in ' + region.name : 'Search area codes'"
            />
            <p v-if="nation === 'Northern Ireland'" role="status">{{ northernIrelandFormat }}</p>
            <LookupStatus
              v-else
              :query="search"
              :count="areaResults.length"
              :hint="
                region
                  ? 'No matching code in ' + region.name + '.'
                  : 'Try another area name or plate code.'
              "
              :widen="region ? 'Search all of ' + country.country : undefined"
              @widen="widenSearch"
            />
            <div
              v-if="areaResults.length"
              class="results areas"
              :class="{ 'long-codes': longCodes }"
              :key="viewId + query"
            >
              <CodeResults
                :restore-code="restoredCode"
                :entries="areaResults"
                :query="query"
                v-slot="{ entry: area, index: i }"
              >
                <h3 v-if="query && i === 0 && exact(area.code)">Exact code</h3>
                <h3 v-else-if="i > 0 && exact(areaResults[i - 1]!.code) && !exact(area.code)">
                  Other matches
                </h3>
                <button
                  :data-area="area.code"
                  :aria-pressed="selection.includes(area)"
                  @click="chooseCode(area.code, $event)"
                >
                  <CodeChip :text="displayCode(area.code)" accented :multiline="longCodes" />
                  <span>
                    {{ area.name }}
                    <small v-if="area.alias">{{ area.alias }}</small>
                    <small v-if="area.kind === 'historical'">Historical</small>
                    <small v-if="parents.has(area.code)"
                      >{{ parents.get(area.code)?.codes.size }} local
                      {{ parents.get(area.code)?.codes.size === 1 ? 'code' : 'codes' }}</small
                    >
                    <small v-else-if="regional && listNote(area.code)">{{
                      listNote(area.code)
                    }}</small></span
                  >
                </button>
              </CodeResults>
            </div>
          </template>
          <div v-if="examples.length && !query" class="examples" :class="{ results: !areaData }">
            <section v-for="group in examples" :key="group.category">
              <h2>{{ group.category }}</h2>
              <figure v-for="plate in group.images" :key="plate.url">
                <img
                  v-if="plate.thumbLocal && !unavailablePhotos.has(plate.url)"
                  :src="thumbnailUrl(plate.thumbLocal)"
                  @error="unavailablePhotos.add(plate.url)"
                  :alt="plate.title || group.category"
                  loading="lazy"
                />
                <small v-else>Image not cached</small>
                <figcaption v-if="plate.title">{{ plate.title }}</figcaption>
              </figure>
            </section>
          </div>
        </aside>
      </MapSheet>
      <Snackbar ref="snackbar" class="map-notice" />
    </div>
  </section>
</template>

<style scoped>
.retry-world {
  margin: 1rem;
  text-decoration: underline;
  cursor: pointer;
}
.links,
.identity,
.legend,
.legend span,
.results button {
  display: flex;
  align-items: center;
  gap: var(--atlas-spacing-sm);
}
.explorer {
  position: relative;
  display: grid;
  --lookup-width: clamp(19rem, 27vw, 23rem);
  grid-template-columns: minmax(0, 1fr) var(--lookup-width);
  min-height: 0;
  border: 1px solid var(--line);
  border-radius: var(--atlas-radius-panel);
  overflow: hidden;
  background: var(--atlas-panel-bg);
  font-size: var(--atlas-text-md);
  line-height: 1.45;
}
.map-panel {
  display: grid;
  position: relative;
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
}
.legend {
  justify-content: center;
  flex-wrap: wrap;
  padding: 0.75rem;
  gap: 0.4rem 1rem;
  color: var(--muted);
  font-size: var(--atlas-text-sm);
  border-top: 1px solid var(--atlas-panel-divider-subtle);
}
.legend span {
  gap: 0.4rem;
}
.legend a {
  text-decoration: underline;
}
i {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
}
aside {
  display: flex;
  flex-direction: column;
  gap: var(--atlas-spacing-sm);
  padding: var(--atlas-spacing-md);
  border-left: 1px solid var(--line);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior-x: none;
  scrollbar-color: var(--atlas-muted-action) transparent;
  overflow-wrap: anywhere;
}
aside > * {
  flex-shrink: 0;
}
h2 {
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.3;
}
.identity img {
  width: 1.5rem;
  max-height: 1.25rem;
  object-fit: contain;
}
.country-code {
  margin-left: auto;
}
.history {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 0.9rem;
  color: var(--muted);
}
.links {
  gap: 1.2rem;
}
.links a {
  text-decoration: underline;
  text-underline-offset: 0.25rem;
  text-decoration-color: var(--tone);
  padding-block: 0.2rem;
}
.links a:hover {
  text-decoration-color: currentColor;
}
details {
  color: var(--muted);
}
summary {
  cursor: pointer;
}
details p {
  margin-top: 0.4rem;
}
.results {
  overflow-x: hidden;
  overscroll-behavior-x: none;
  touch-action: pan-y pinch-zoom;
  min-height: 8rem;
  overflow-y: auto;
  scrollbar-width: thin;
  margin-inline: -0.35rem;
  flex: 1 1 auto;
}
.results button {
  width: 100%;
  min-height: var(--atlas-touch-target);
  text-align: left;
  padding: 0.55rem 0.4rem;
  cursor: pointer;
  border-bottom: 1px solid var(--atlas-panel-divider-subtle);
}
.results button:focus-visible {
  outline-offset: -2px;
}
.results button:hover {
  background: var(--atlas-control-hover);
}
.results button[aria-pressed='true'] {
  background: color-mix(in oklab, var(--tone) 21%, transparent);
}
.areas button[data-area] {
  display: grid;
  grid-template-columns: var(--code-chip-width, 3.5rem) minmax(0, 1fr);
}
.long-codes {
  --code-chip-width: 7rem;
}
small {
  display: block;
  color: var(--muted);
  font-size: var(--atlas-text-xs);
}
.examples {
  margin: 0;
}
.examples section {
  margin-bottom: 1.5rem;
}
figure {
  margin-top: 0.8rem;
  color: var(--muted);
}
figure img {
  max-height: 7rem;
  margin-bottom: 0.3rem;
}
.map-page {
  width: 100%;
  margin: auto;
  height: 100%;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
}
.map-page.expanded {
  position: fixed;
  inset: 0;
  z-index: 60;
  width: 100%;
  height: 100dvh;
  background: var(--atlas-bg-1);
  padding-inline: var(--atlas-page-gutter);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
:global(body:has(.map-page.expanded)) {
  overflow: hidden;
}
:global(body:has(.map-page.expanded) .header) {
  visibility: hidden;
}
.map-header,
.trail,
.display,
.display label {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}
.map-header {
  padding-block: 0.65rem;
  justify-content: space-between;
}
.trail {
  min-width: 0;
}
.trail h1,
.current {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.trail h1:focus {
  outline: none;
}
.trail h1 {
  font-size: 1.35rem;
  font-weight: 510;
  letter-spacing: -0.03em;
}
.trail .back {
  color: var(--muted);
  white-space: nowrap;
}
.trail a:hover {
  color: var(--text);
  text-decoration: underline;
  text-underline-offset: 0.22em;
}
.trail .back::after,
.current::before {
  content: '›';
  display: inline-block;
  margin-left: 0.8rem;
  color: var(--muted);
}
.current::before {
  margin: 0 0.8rem 0 0;
}
.current,
.total,
.display,
.back {
  font-size: 0.875rem;
  color: var(--muted);
}
.display {
  gap: 0.65rem;
  flex: none;
}
.display button {
  --icon-size: 1.1rem;
  width: 2.35rem;
  height: 2.35rem;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--text);
}
.display label {
  gap: 0.4rem;
  cursor: pointer;
}
.display svg {
  width: 1.1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
}
.hatch {
  background: repeating-linear-gradient(45deg, #51495e 0 2px, #c7bade 2px 3px);
  border-radius: 0;
}
.notes a {
  text-decoration: underline;
}
.notes summary {
  min-height: 2rem;
}
#country-info {
  display: contents;
}
.results h3 {
  font-size: 0.8rem;
  color: var(--muted);
  padding: 0.55rem 0.4rem 0.2rem;
  font-weight: 500;
}
@media (max-width: 850px) {
  aside:has(#country-info.country-info.open) > :not(#country-info),
  #country-info.country-info:not(.open) {
    display: none;
  }
  .country-toggle {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    min-height: var(--atlas-touch-target);
    font-size: 0.85rem;
    cursor: pointer;
    color: var(--muted);
    white-space: nowrap;
  }
  .country-toggle img {
    width: 1.2rem;
    max-height: 1rem;
  }
  .country-toggle {
    padding-inline: 0.5rem;
    font-weight: 500;
    border-radius: var(--atlas-radius-control);
    outline-offset: -2px;
  }
  .country-toggle:focus-visible {
    outline: 2px solid var(--text);
  }
  .country-toggle:active {
    background: var(--atlas-control-hover);
    color: var(--text);
  }
  @media (hover: hover) and (pointer: fine) {
    .country-toggle:hover {
      background: var(--atlas-control-hover);
      color: var(--text);
    }
  }

  .map-page {
    width: auto;
    margin-inline: calc(-1 * var(--atlas-page-gutter));
  }
  .map-page.expanded {
    margin: 0;
    padding-inline: 0;
    height: 100dvh;
  }
  .map-header {
    background: var(--surface);
    padding: 0.5rem var(--atlas-page-gutter);
    gap: 0.5rem;
  }
  .trail {
    gap: 0.45rem;
  }
  .trail h1 {
    font-size: 1.08rem;
    white-space: normal;
    line-height: 1.18;
    overflow-wrap: anywhere;
  }
  .trail .back {
    font-size: 0;
    min-width: var(--atlas-touch-target);
    min-height: var(--atlas-touch-target);
    margin-left: -0.65rem;
    justify-content: center;
    align-items: center;
    display: flex;
  }
  .trail .back.ancestor {
    display: none;
  }
  .trail h1 a {
    display: flex;
    align-items: center;
    min-height: var(--atlas-touch-target);
    text-decoration: underline;
    text-decoration-color: var(--muted);
    text-underline-offset: 0.22em;
  }
  .trail .back::after {
    content: '←';
    margin: 0;
    font-size: 1.4rem;
  }
  .display {
    position: relative;
    gap: 0.5rem;
    font-size: 0.81rem;
  }
  .display button,
  .display label {
    min-height: var(--atlas-touch-target);
  }
  .display button {
    width: 2.75rem;
  }
  .current,
  .total {
    display: none;
  }
  .explorer {
    --sheet-middle: clamp(8rem, 38%, 24rem);
    --sheet-height: var(--sheet-middle);
    position: relative;
    display: block;
    border: 0;
    border-radius: 0;
    height: 100%;
    font-size: 0.94rem;
  }
  aside {
    display: flex;
    flex: 1;
    min-height: 0;
    border: 0;
    padding: 0.25rem var(--atlas-page-gutter) 1rem;
    gap: 0.65rem;
    overscroll-behavior-y: contain;
  }
  .lookup-heading {
    display: none;
  }
  .links {
    gap: 0.6rem;
  }
  .links a {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: var(--atlas-touch-target);
    flex: 1;
    border: 1px solid var(--line);
    border-radius: var(--atlas-radius-control);
    text-decoration: none;
    background: var(--atlas-surface);
  }
  .history {
    margin-top: -0.3rem;
    font-size: var(--atlas-text-md);
  }
  summary {
    line-height: var(--atlas-touch-target);
  }
  .lookup-search {
    position: sticky;
    top: 0;
    background: var(--atlas-surface);
    z-index: 1;
  }

  .results {
    overflow: visible;
    min-height: 0;
    flex: none;
  }
  .results button {
    scroll-margin-top: var(--atlas-touch-target);
    min-height: 3rem;
  }
}

@media (max-width: 375px) {
  .trail h1 {
    font-size: 1rem;
  }
}
@media (max-width: 559px), (max-width: 850px) and (min-height: 501px) {
  .explorer[data-level='0'] .country-toggle {
    display: none;
  }
  .explorer[data-level='0'] {
    --sheet-height: calc(var(--atlas-touch-target) + 0.65rem + 1px);
  }
  .explorer[data-level='2'] {
    --sheet-height: 100%;
  }
  .explorer:not([data-level='2']) .map-notice {
    bottom: calc(var(--sheet-height) + 2.4rem);
    right: 4rem;
  }
  .searching .explorer[data-level='2'] aside > .selection {
    display: none;
  }
  .map-panel {
    height: calc(100% - var(--sheet-height));
  }
  .explorer[data-level='2'] .map-panel {
    height: 100%;
    visibility: hidden;
  }
  .explorer[data-level='2'] aside {
    padding-bottom: calc(1rem + var(--keyboard-inset));
  }
  .explorer[data-level='2'] .lookup-search {
    box-shadow: 0 6px 12px var(--atlas-surface);
  }
}
@media (min-width: 560px) and (max-width: 850px) and (max-height: 350px) {
  .map-header {
    padding-block: 0.125rem;
  }
}
@media (min-width: 560px) and (max-width: 850px) and (max-height: 500px) {
  .explorer {
    display: grid;
    --lookup-width: clamp(16rem, 38vw, 21rem);
  }
  .explorer :deep(.sheet) {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-left: 1px solid var(--line);
  }
  .explorer :deep(.sheet-bar) {
    padding-left: var(--atlas-page-gutter);
  }
}
@media (min-width: 560px) and (max-height: 500px) {
  /* A landscape keyboard can leave less space than the header and search field. */
  .searching.keyboard aside {
    position: fixed;
    inset: var(--viewport-top) 0 var(--keyboard-inset) auto;
    z-index: 51;
    width: var(--lookup-width);
    background: var(--surface);
    border-left: 1px solid var(--line);
  }
  .searching.keyboard aside > :is(#country-info, .selection, .region-summary, .lookup-heading) {
    display: none;
  }
  .searching.keyboard .results,
  .searching.keyboard :deep(.matches) {
    min-height: 0;
  }
}
@media (max-height: 500px) and (max-width: 559px) {
  .explorer {
    --sheet-middle: 56%;
  }
}

.flag {
  width: 1.55rem;
  max-height: 1.25rem;
  object-fit: contain;
  flex: none;
}
.settings {
  position: relative;
}
.settings summary,
.float-search {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  background: var(--atlas-elevated-bg);
  border-radius: var(--atlas-radius-control);
  color: var(--text);
  border: 1px solid var(--line);
  min-height: 2.35rem;
  padding-inline: 0.7rem;
  cursor: pointer;
}
.settings summary::-webkit-details-marker {
  display: none;
}
.settings summary:hover,
.settings[open] summary {
  background: var(--atlas-control-hover);
}
.options {
  --dropdown-max-height: max(5rem, calc(100dvh - 13rem));
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  width: min(19rem, calc(100vw - 2 * var(--atlas-page-gutter)));
  /* The listbox can overlap the bottom navigation on short landscape screens. */
  z-index: 51;
  background: var(--atlas-elevated-bg);
  border: 1px solid var(--line);
  box-shadow: var(--atlas-panel-shadow);
  padding: 1rem;
  border-radius: 0.75rem;
  display: grid;
  gap: var(--atlas-spacing-sm);
}
.coverage {
  width: 100%;
  display: grid;
  gap: var(--atlas-spacing-xs);
}
.coverage div {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--atlas-spacing-sm);
}
.coverage dd {
  font-variant-numeric: tabular-nums;
}
.coverage-total {
  color: var(--text);
  font-weight: 600;
  margin-bottom: 0.125rem;
}
.options .legend {
  max-height: max(5rem, calc(100dvh - 18rem));
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: none contain;
  justify-content: start;
  padding: var(--atlas-spacing-sm) 0 0;
  gap: 0.5rem var(--atlas-spacing-sm);
  font-size: 0.8125rem;
}
.options .legend:first-child {
  padding-top: 0;
  border: none;
}
.region-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--atlas-text-sm);
  color: var(--muted);
}
.region-summary .long-parent {
  --code-chip-width: 7rem;
}
.region-summary button {
  max-width: 100%;
  min-height: var(--atlas-touch-target);
  cursor: pointer;
  border-radius: var(--atlas-radius-control);
}
.region-summary button:hover {
  background: var(--atlas-control-hover);
}
@media (max-height: 620px) and (min-width: 500px) {
  .options:has(.continents) {
    --dropdown-max-height: max(3rem, calc(100dvh - 16rem));
    grid-template-columns: minmax(7rem, 1fr) 2fr;
    align-items: start;
    width: min(30rem, calc(100vw - 2 * var(--atlas-page-gutter)));
    padding: 0.4rem;
  }
}
.region-outline {
  position: relative;
  background: var(--surface);
}
.region-outline svg {
  position: absolute;
  inset: 6%;
  width: 88%;
  height: 88%;
}
.region-outline path {
  fill: color-mix(in oklab, var(--tone) 32%, var(--surface));
  stroke: var(--tone);
  vector-effect: non-scaling-stroke;
  fill-rule: evenodd;
}
.map-credit {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.1rem 0.85rem;
  min-height: 1.65rem;
  font-size: 0.72rem;
  color: var(--muted);
  background: var(--surface);
  padding: 0.15rem 0.35rem;
  line-height: 1.35;
}
.map-credit span {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}
.map-credit a {
  text-decoration: underline;
  text-underline-offset: 0.15rem;
}
.float-search {
  display: none;
}
@media (min-width: 851px) {
  .hiddenSidebar .explorer {
    grid-template-columns: 1fr;
  }
  .hiddenSidebar .explorer :deep(.sheet) {
    display: none;
  }
}
@media (max-width: 850px) {
  .display .toggle-sidebar,
  .settings summary span {
    display: none;
  }
  .settings summary {
    width: var(--atlas-touch-target);
    height: var(--atlas-touch-target);
    padding: 0;
  }
  .settings {
    position: static;
  }
  .trail h1 {
    font-size: 1.05rem;
  }
  .flag {
    width: 1.25rem;
  }
}
@media (max-width: 559px), (max-width: 850px) and (min-height: 501px) {
  .float-search {
    display: flex;
    position: absolute;
    left: 1rem;
    top: 0.7rem;
    min-height: var(--atlas-touch-target);
    padding-inline: 1rem;
    border-radius: 2rem;
    box-shadow: var(--atlas-panel-shadow);
  }
  .float-search svg {
    width: 1.05rem;
  }
}
</style>
