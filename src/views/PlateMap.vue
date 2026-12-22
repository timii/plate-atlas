<script lang="ts">
// Retain the framing when returning from the list or a plate detail page.
const cameras = new Map<string, Viewpoint>()
</script>
<script setup lang="ts">
import { computed, onBeforeUnmount, nextTick, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MapCanvas, {
  type MapItem,
  type MapLayer,
  type MapShape,
} from '@/components/map/MapCanvas.vue'
import MapSheet from '@/components/map/MapSheet.vue'
import Search from '@/assets/icons/Search.vue'
import ChevronDown from '@/assets/icons/ChevronDown.vue'
import ChevronUp from '@/assets/icons/ChevronUp.vue'
import IconButton from '@/components/shared/IconButton.vue'
import SearchBar from '@/components/shared/SearchBar.vue'
import CodeChip from '@/components/shared/CodeChip.vue'
import Dropdown from '@/components/shared/Dropdown.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import MapSelection from '@/components/map/MapSelection.vue'
import LookupStatus from '@/components/map/LookupStatus.vue'
import WorldLookup from '@/components/map/WorldLookup.vue'
import { countries, normalize, remember, hitId, type Hit } from '@/components/map/lookup'
import type { Viewpoint } from '@/components/map/MapCanvas.vue'
import { CONTINENT_TONE_MAP, getContinentTone, getToneStyle } from '@/constants/continentTone'

import world from '@/data/maps/world.json'
import { isOfTypeCodes, isOfTypeExampleImages, type ICountryDetails } from '@/models/country.model'
import { pickMirroredAssetUrl } from '@/utils/assetUrl'
import { loadCountryDetails } from '@/utils/countryDetailsLoader'
import { normalizeCountryCode } from '@/utils/favoriteStorage'
import { countryCodeLabel } from '@/utils/countryCode'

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
const regional = shallowRef<MapLayer>()
const failed = ref(false)
const search = ref('')
const selected = shallowRef<MapShape>()
const countryShape = computed(() => world.shapes.find((shape) => shape.codes.includes(key.value)))
const selectedCode = ref('')
const panel = ref<HTMLElement>()
const lookup = ref<InstanceType<typeof SearchBar>>()
const compactHeight = window.matchMedia('(max-height:500px) and (max-width:639px)')
const heading = ref<HTMLElement>()
const infoOpen = ref(false)
const searching = ref(false)
const keyboardInset = ref(0)
function resizeLookup() {
  const view = window.visualViewport
  keyboardInset.value =
    view && view.scale === 1 ? Math.max(0, window.innerHeight - view.height - view.offsetTop) : 0
}
window.visualViewport?.addEventListener('resize', resizeLookup)
onBeforeUnmount(() => window.visualViewport?.removeEventListener('resize', resizeLookup))
let origin: HTMLButtonElement | undefined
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
    .filter(({ value }) => !regional.value?.outline || value === 'names' || value === 'none')
    .map((mode) => ({ ...mode, selected: labels.value === mode.value })),
)
const osm = computed(() => ['cgo', 'cl', 'ma', 'sk', 'srb', 'hr'].includes(key.value))
const borders = ref(true)
const expanded = ref(false)
const selectionPanel = ref<InstanceType<typeof MapSelection>>()
const sidebarHidden = ref(false)
const settings = ref<HTMLDetailsElement>()
const viewId = computed(() => (details.value ? key.value : ''))
const worldwide = ref('')
const savedSearch = new Map<string, string>()
const canvasRef = ref<InstanceType<typeof MapCanvas>>()
function dismissSettings(event: Event) {
  if (settings.value && !settings.value.contains(event.target as Node)) settings.value.open = false
}
window.addEventListener('pointerdown', dismissSettings)
onBeforeUnmount(() => window.removeEventListener('pointerdown', dismissSettings))
const stackedLayout = window.matchMedia(
  '(max-width:639px), (max-width:850px) and (min-height:501px)',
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
const examples = computed(() =>
  details.value && isOfTypeExampleImages(details.value) ? details.value : [],
)
const areas = computed(() => new Map(areaData.value?.entries.map((area) => [area.code, area])))
const longCodes = computed(() => areaData.value?.entries.some((area) => area.code.length > 4))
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
  if (prefix) return areaData.value?.entries.filter((area) => area.code.startsWith(prefix)) ?? []
  const codes = selectedCode.value ? [selectedCode.value] : (selected.value?.codes ?? [])
  return codes.flatMap((code) => areas.value.get(code) ?? [])
})
const shared = computed(() => (mapped.value.get(selectedCode.value)?.length ?? 0) > 1)
const activeName = computed(
  () =>
    (shared.value && selection.value[0]?.name) ||
    selected.value?.name ||
    selection.value[0]?.name ||
    (selected.value ? 'Unassigned area' : ''),
)
const sheetTitle = computed(
  () =>
    (level.value === 2 && (areaData.value || !country.value) && 'Back to map') ||
    (level.value === 0 &&
      activeName.value &&
      [selectedCode.value || selected.value?.primary || selection.value[0]?.code, activeName.value]
        .filter(Boolean)
        .join(' · ')) ||
    (country.value ? (areaData.value ? 'Area codes' : 'Plate details') : 'Find a plate'),
)
const query = computed(() => normalize(search.value.trim()))
const alternative = computed(() =>
  key.value === 'd' ? query.value.replace(/([aou])e/g, '$1') : query.value,
)
function exact(code: string) {
  const input = search.value.trim().toLowerCase()
  return (
    code.toLowerCase() === input ||
    !!mapped.value.get(code)?.some((s) => s.short?.toLowerCase() === input)
  )
}
const areaResults = computed(() => {
  const results =
    areaData.value?.entries.filter((area) => {
      const names =
        mapped.value.get(area.code)?.map((s) => [s.name, s.short, s.state].join(' ')) ?? []
      const text = normalize([area.code, area.name, area.alias, ...names].join(' '))
      return text.includes(query.value) || text.includes(alternative.value)
    }) ?? []
  if (!query.value) return results
  return results.sort((a, b) => Number(exact(b.code)) - Number(exact(a.code)))
})
async function toggleInfo() {
  infoOpen.value = !infoOpen.value
  await nextTick()
  panel.value?.scrollTo(0, 0)
}
async function openSearch() {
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
  if (!search.value && !worldwide.value) return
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
    regional.value = undefined
    details.value = undefined
    search.value = savedSearch.get(code) ?? ''
    failed.value = false
    searching.value = false
    infoOpen.value = false
    origin = undefined
    level.value = compactHeight.matches ? 0 : 1
    labels.value = 'auto'
    borders.value = true
    selectedCode.value = ''
    selected.value = undefined
    if (!country.value) return

    // Keep the text lookup available if a boundary file fails to load.
    const layer = regions[`/src/data/maps/${code}.json`]
    const [detailResult, mapResult] = await Promise.allSettled([
      loadCountryDetails(code),
      layer?.(),
    ])
    if (stale) return
    if (detailResult.status === 'rejected') {
      failed.value = true
      return
    }
    details.value = detailResult.value
    if (mapResult.status === 'fulfilled' && mapResult.value) {
      regional.value = mapResult.value
      if (regional.value.outline) labels.value = 'names'
    }
  },
  { immediate: true },
)

// Both the country result and the world breadcrumb disappear on navigation.
watch(key, () => heading.value?.focus({ preventScroll: true }), { flush: 'post' })

function openCountry(code: string) {
  return router.push({ name: 'map', params: { code: normalizeCountryCode(code) } })
}

function openHit(hit: Hit) {
  if (worldwide.value.trim()) remember(hitId(hit))
  router.push({
    name: 'map',
    params: { code: hit.key },
    query: hit.area ? { area: hit.area } : {},
  })
}

function navigateSelection(query: { area: string } | { shape: string }) {
  const destination = { name: 'map', params: { code: key.value }, query }
  if (router.resolve(destination).fullPath === route.fullPath) {
    showSelection()
    return
  }
  // Keep a single selection in history as people compare neighboring areas.
  if (route.query.area || route.query.shape) router.replace(destination)
  else router.push(destination)
}
function choose(shape: MapShape) {
  if (!regional.value) {
    openCountry(shape.codes[0]!)
    return
  }
  origin = undefined
  search.value = ''
  const id = shape.id ?? shape.prefix ?? String(regional.value.shapes.indexOf(shape))
  navigateSelection({ shape: id })
}

function chooseCode(code: string, event?: MouseEvent) {
  if (event) origin = event.currentTarget as HTMLButtonElement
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
    ? mapped.value.get(selectedCode.value)?.[0]
    : regional.value?.shapes.find((shape, i) => (shape.id ?? shape.prefix ?? String(i)) === id)
  if (!selectedCode.value && !selected.value) {
    if (hadSelection) {
      await nextTick()
      if (origin?.isConnected) origin.focus()
      else canvasRef.value?.focus()
      origin = undefined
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

function clearArea() {
  const parent = router.resolve({ name: 'map', params: { code: key.value } })
  if (window.history.state?.back === parent.fullPath) router.back()
  else router.replace(parent.fullPath)
}
</script>

<template>
  <section
    class="map-page"
    :class="{ expanded, hiddenSidebar: sidebarHidden, searching }"
    :style="{ ...getToneStyle(country?.continent), '--keyboard-inset': keyboardInset + 'px' }"
  >
    <header class="map-header">
      <div class="trail">
        <RouterLink v-if="country" class="back" aria-label="World map" to="/map"
          >World map</RouterLink
        >
        <img
          v-if="country?.flagThumbLocal"
          class="flag"
          :src="pickMirroredAssetUrl(country.flagThumbLocal)"
          alt=""
        />
        <h1 ref="heading" tabindex="-1">{{ country?.country ?? 'World map' }}</h1>
        <span v-if="activeName" class="current">{{ activeName }}</span>
        <span v-if="!country" class="total">{{ countries.length }} countries and territories</span>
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
              label="Labels"
              :list="labelItems"
              :open="labelsOpen"
              @toggle="labelsOpen = $event"
              @select="labels = $event.value"
            />
            <label v-if="regional?.borders"
              ><input v-model="borders" type="checkbox" /> State borders</label
            >
            <div v-if="!regional" class="legend continents">
              <span v-for="(tone, name) in CONTINENT_TONE_MAP" :key="name">
                <i :style="{ background: tone }"></i>{{ name }}
              </span>
            </div>
            <div v-else class="legend">
              <span v-if="regional.outline"
                >{{ mapped.size }} of {{ areas.size }} codes ·
                {{ key === 'ci' ? 'Historical towns' : 'Town markers' }} only</span
              >
              <span v-else-if="key === 'cn'"
                >Province prefixes · Issuing areas listed separately</span
              >
              <span v-else
                ><i :style="{ background: 'var(--tone)' }"></i>{{ mapped.size }} of
                {{ areas.size }} codes mapped</span
              >
              <span v-if="unmatched.length"
                ><i class="hatch"></i> Unverified ({{ unmatched.length }})</span
              >
              <span v-if="key === 'pl'">Voivodeship codes</span>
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
        <MapCanvas
          ref="canvasRef"
          :key="viewId"
          :view-id="viewId"
          :initial-view="cameras.get(viewId)"
          @remember="(id, view) => cameras.set(id, view)"
          :labels="labels"
          :borders="borders"
          :layer="regional ?? world"
          :world="!regional"
          :items="items"
          :selected="regional ? selected : details ? countryShape : undefined"
          :selected-code="regional ? selectedCode : undefined"
          @choose="choose"
        />

        <button
          v-if="level === 0 && (!country || areaData)"
          class="float-search"
          @click="openSearch"
        >
          <Search />
          {{ country ? 'Find an area' : 'Find a plate' }}
        </button>
        <div class="map-credit" v-if="regional">
          <span v-if="key === 'cn'">Province prefixes</span>
          <span v-else
            >{{ mapped.size }} of {{ areas.size }} codes
            {{ regional.outline ? 'located' : 'mapped' }}</span
          >
          <span v-if="unmatched.length"
            ><i class="hatch"></i> Unverified ({{ unmatched.length }})</span
          >
          <span v-if="regional.outline"
            >{{ key === 'ci' ? 'Historical towns' : 'Town markers' }} · © GeoNames</span
          >
          <a
            v-else-if="osm"
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            >© OpenStreetMap contributors</a
          >
          <span v-else-if="key === 'usa'">Alaska and Hawaii inset</span>
        </div>
      </div>
      <MapSheet v-model="level" :title="sheetTitle">
        <template #action>
          <button
            v-if="country && areaData"
            type="button"
            class="country-toggle"
            aria-controls="country-info"
            :aria-expanded="infoOpen"
            @click="toggleInfo"
          >
            <img
              v-if="country.flagThumbLocal"
              :src="pickMirroredAssetUrl(country.flagThumbLocal)"
              alt=""
            />
            <span
              >{{ countryCodeLabel(country.code) }} ·
              <span class="country-word">Country </span>info</span
            >
            <ChevronUp v-if="infoOpen" aria-hidden="true" />
            <ChevronDown v-else aria-hidden="true" />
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
            placeholder="Country, region or plate code"
          />
          <WorldLookup :query="worldwide" @open="openHit" />
        </aside>

        <aside v-else ref="panel" :key="key" aria-label="Plate information">
          <MapSelection
            v-if="selected || selection.length"
            :key="selectedCode || route.query.shape?.toString()"
            ref="selectionPanel"
            :country="key"
            :shape="selected"
            :code="selectedCode"
            :name="activeName"
            :entries="selection"
            :shared="mapped.get(selectedCode) ?? []"
            :marker="!!regional?.outline"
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
              <RouterLink :to="{ name: 'detail', params: { code: key } }">Plate details</RouterLink>
              <RouterLink :to="{ name: 'overview', hash: '#country-' + key.replaceAll(' ', '-') }"
                >Show in list</RouterLink
              >
            </div>
            <details v-if="areaData || country.notes" class="notes">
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
                2017 registration schedule · Partial coverage of municipalities and islands.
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
            <p v-if="!regional">
              No matching area borders are available. Search all {{ areas.size }} codes below.
            </p>
            <h2 class="lookup-heading">Area codes</h2>
            <SearchBar
              ref="lookup"
              class="lookup-search"
              v-model:text="search"
              @focusin="searchFocus"
              placeholder="Search by area or code"
              aria-label="Search area codes"
            />
            <LookupStatus
              :query="search"
              :count="areaResults.length"
              hint="Try another area name or plate code."
            />
            <div
              v-if="areaResults.length"
              class="results areas"
              :class="{ 'long-codes': longCodes }"
              :key="query"
            >
              <template v-for="(area, i) in areaResults" :key="area.code">
                <h3 v-if="query && i === 0 && exact(area.code)">Exact code</h3>
                <h3 v-else-if="i > 0 && exact(areaResults[i - 1]!.code) && !exact(area.code)">
                  Other matches
                </h3>
                <button
                  :aria-pressed="selection.includes(area)"
                  @click="chooseCode(area.code, $event)"
                >
                  <CodeChip :text="area.code" accented :multiline="longCodes" />
                  <span
                    >{{ area.name }}<small v-if="area.alias">{{ area.alias }}</small
                    ><small v-if="area.kind === 'historical'">Historical</small>
                    <small v-if="regional && !mapped.has(area.code)">{{
                      area.kind === 'special' ? 'Special · List only' : 'List only'
                    }}</small></span
                  >
                </button>
              </template>
            </div>
          </template>
          <div v-else class="results examples">
            <section v-for="group in examples" :key="group.category">
              <h2>{{ group.category }}</h2>
              <figure v-for="plate in group.images" :key="plate.url">
                <img
                  v-if="plate.thumbLocal"
                  :src="pickMirroredAssetUrl(plate.thumbLocal)"
                  :alt="plate.title || group.category"
                  loading="lazy"
                />
                <figcaption v-if="plate.title">{{ plate.title }}</figcaption>
              </figure>
            </section>
          </div>
        </aside>
      </MapSheet>
    </div>
  </section>
</template>

<style scoped>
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
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(19rem, 27vw, 23rem);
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
  overflow: auto;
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
.areas button {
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
  height: calc(100dvh - var(--atlas-header-height) - 1rem);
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
.trail h1 {
  font-size: 1.35rem;
  font-weight: 510;
  letter-spacing: -0.03em;
}
.trail .back {
  color: var(--muted);
  white-space: nowrap;
}
.trail .back:hover {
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
  .country-toggle svg {
    margin: 0;
    color: inherit;
  }

  .map-page {
    width: auto;
    margin-inline: calc(-1 * var(--atlas-page-gutter));
    height: calc(100dvh - var(--atlas-header-height) - 1px);
  }
  :global(.app-main:has(.map-page)) {
    min-height: 0;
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
    overscroll-behavior: contain;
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
  .country-word {
    display: none;
  }
  .trail h1 {
    font-size: 1rem;
  }
}
@media (max-width: 760px) {
  .map-page:not(.expanded) {
    height: calc(100dvh - var(--atlas-header-height-mobile) - var(--atlas-mobile-nav-height));
  }
}
@media (max-width: 639px), (max-width: 850px) and (min-height: 501px) {
  .explorer:is([data-level='2'], [data-level='0']) .country-toggle {
    display: none;
  }
  .explorer[data-level='0'] {
    --sheet-height: var(--atlas-touch-target);
  }
  .explorer[data-level='2'] {
    --sheet-height: 100%;
  }
  .explorer[data-level='2'] aside:has(.lookup-search) > #country-info.country-info,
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
@media (min-width: 640px) and (max-width: 850px) and (max-height: 500px) {
  .explorer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(16rem, 38vw, 21rem);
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
@media (max-height: 500px) and (max-width: 639px) {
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
.options .legend {
  justify-content: start;
  padding: var(--atlas-spacing-sm) 0 0;
  gap: 0.5rem var(--atlas-spacing-sm);
  font-size: 0.8125rem;
}
.options .continents {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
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
@media (max-width: 639px), (max-width: 850px) and (min-height: 501px) {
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
