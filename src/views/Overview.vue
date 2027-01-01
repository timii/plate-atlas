<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { RouterLink, useRoute } from 'vue-router'
import countriesJson from '@/data/current-license-plates.json'
import { countryCodeLabel } from '@/utils/countryCode'
import type { ICountry } from '@/models/country.model'
import type { IDropdownItem } from '@/models/dropdown.model'
import MapIcon from '@/assets/icons/MapIcon.vue'
import StarFilled from '@/assets/icons/StarFilled.vue'
import CodeChip from '@/components/shared/CodeChip.vue'
import Dropdown from '@/components/shared/Dropdown.vue'
import FilterPanel from '@/components/shared/FilterPanel.vue'
import FieldLabel from '@/components/shared/FieldLabel.vue'
import Searchbar from '@/components/shared/SearchBar.vue'
import PageHeader from '@/components/shared/PageHeader.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import { type CountryGroupBy, type CountrySortMode, useCountriesStore } from '@/stores/countries'
import { getToneStyle } from '@/constants/continentTone'
import { useMoreCountries } from '@/composables/useMoreCountries'
import { preloadCountryDetails } from '@/utils/countryDetailsLoader'
import { pickMirroredAssetUrl } from '@/utils/assetUrl'
import { normalizeCountryCode } from '@/utils/favoriteStorage'

type DropdownKey = 'sort' | 'group' | 'continent' | null

const countriesStore = useCountriesStore()
const {
  searchTerm,
  sortMode,
  groupBy,
  selectedContinent,
  favoritesOnly,
  allCountriesLength,
  favoriteCount,
  lastUpdatedLabel,
  sortDropdownItems,
  groupDropdownItems,
  continentDropdownItems,
  matchingCountries,
  resultGroups,
  areaCount,
  searching,
  loadingAreas,
  lookupFailed,
  hasResults,
} = storeToRefs(countriesStore)

const headerMeta = computed(() => {
  return lastUpdatedLabel.value ? `Updated ${lastUpdatedLabel.value}` : ''
})

const results = ref<HTMLElement>()
const filtered = computed(() => favoritesOnly.value || selectedContinent.value !== 'all')
const seriesLabels = { historical: 'Historical', special: 'Special', reference: 'Reference' }

const vMoreCountries = useMoreCountries((key) => {
  if (searching.value) return
  const group = resultGroups.value.find((group) => group.key === key)
  if (group) countriesStore.showMore(group.key, group.rows.length)
})

function focusFirstResult(event: KeyboardEvent) {
  if (!searching.value || event.isComposing || !results.value) return
  event.preventDefault()
  results.value.querySelector('a')?.focus()
}

async function showMore(event: MouseEvent, key: string, shown: number) {
  const rows = (event.currentTarget as HTMLButtonElement).parentElement
  countriesStore.showMore(key, shown)
  await nextTick()
  const next = rows?.children[shown]
  const link = next instanceof HTMLAnchorElement ? next : next?.querySelector('a')
  link?.focus()
}

function searchWorldwide() {
  favoritesOnly.value = false
  selectedContinent.value = 'all'
}

const emptyStateTitle = computed(() => {
  if (searching.value) return 'No matching countries or areas'

  if (favoritesOnly.value && favoriteCount.value === 0) {
    return 'No favorite countries or territories yet'
  }

  if (favoritesOnly.value) {
    return 'No favorite countries or territories match these filters'
  }

  return 'No countries or territories match these filters'
})

const emptyStateMessage = computed(() => {
  if (searching.value) {
    return filtered.value
      ? 'Try searching across all continents and countries.'
      : 'Try a shorter area code, a place name or a country code.'
  }

  if (favoritesOnly.value && favoriteCount.value === 0) {
    return 'Open a country or territory detail page and use the star button to add it to favorites'
  }

  if (favoritesOnly.value) {
    return 'Try clearing search text, changing continent, or switch back to all countries and territories'
  }

  return 'Try clearing search text, changing continent, or setting group by to none'
})

const favoritesToggleLabel = computed(() => {
  return favoritesOnly.value ? 'Show all' : 'Show only favorites'
})
const favoritesToggleDisabled = computed(() => favoriteCount.value === 0 && !favoritesOnly.value)

const favoritesCountLabel = computed(() => {
  return favoriteCount.value === 1 ? 'favorite' : 'favorites'
})

// keep advanced filters collapsed on mobile by default
const mobileFiltersOpen = ref(false)
const mobileFiltersLabel = computed(() => {
  return mobileFiltersOpen.value ? 'Hide filters' : 'Filters'
})

const advancedFiltersId = 'overview-advanced-filters'

const failedFlagThumbCodes = ref<Record<string, true>>({})

// keep track of if and which dropdown is currently open
const activeDropdown = ref<DropdownKey>(null)

function onSortSelect(item: IDropdownItem) {
  sortMode.value = item.value as CountrySortMode
  activeDropdown.value = null
}

function onGroupBySelect(item: IDropdownItem) {
  groupBy.value = item.value as CountryGroupBy
  activeDropdown.value = null
}

function onContinentSelect(item: IDropdownItem) {
  selectedContinent.value = item.value
  activeDropdown.value = null
}

function onDropdownToggle(key: Exclude<DropdownKey, null>, nextOpen: boolean) {
  activeDropdown.value = nextOpen ? key : null
}

function onFavoritesOnlyToggle() {
  favoritesOnly.value = !favoritesOnly.value
}

function onMobileFiltersToggle() {
  mobileFiltersOpen.value = !mobileFiltersOpen.value

  if (!mobileFiltersOpen.value) {
    activeDropdown.value = null
  }
}

function rowStyle(continent: string): Record<string, string> {
  // keep overview row accents driven by the shared continent tone map
  return getToneStyle(continent)
}

function onCountryIntent(code: string) {
  // hover, focus, and touch already preload the next detail file
  // if navigation happens next the detail page can await the already running request
  preloadCountryDetails(code)
}

function isFavoriteCountry(code: string): boolean {
  return countriesStore.isFavorite(code)
}

function countryCodeTitle(country: ICountry): string {
  if (!country.code.endsWith('?')) {
    return ''
  }

  const code = country.code.slice(0, -1)
  return `${code} is not the official international vehicle registration code for ${country.country}. ${code} is only used as an internal code so every country and territory can be linked and searched consistently.`
}

function flagThumbSrc(country: ICountry): string {
  return pickMirroredAssetUrl(country.flagThumbLocal)
}

function hasFlagThumb(country: ICountry): boolean {
  return Boolean(country.flagThumbLocal) && !failedFlagThumbCodes.value[country.code]
}

// handle the nepal flag separately to show it a bit larger than the other flags
function isNepalFlag(code: string): boolean {
  return code.toLowerCase() === 'nep'
}

function onFlagError(code: string) {
  if (failedFlagThumbCodes.value[code]) {
    return
  }

  failedFlagThumbCodes.value = {
    ...failedFlagThumbCodes.value,
    [code]: true,
  }
}

countriesStore.setCountries(countriesJson)

// Keep existing filters when they already include the linked country.
const route = useRoute()
const target = computed(() => route.hash.slice(1))

function rowId(country: ICountry) {
  return 'country-' + normalizeCountryCode(country.code).replaceAll(' ', '-')
}

watch(
  target,
  (id) => {
    const linked = countriesJson.countries.find((country) => rowId(country) === id)
    if (!linked) return
    if (!matchingCountries.value.some((country) => rowId(country) === id)) {
      selectedContinent.value = 'all'
      favoritesOnly.value = false
      searchTerm.value = ''
    }
    countriesStore.revealCountry(linked.code)
  },
  { immediate: true },
)
</script>

<template>
  <section class="overview-page -mx-(--atlas-page-gutter) min-h-screen px-(--atlas-page-gutter)">
    <div class="content-shell">
      <PageHeader title="Countries and territories" :meta="headerMeta" />

      <FilterPanel
        ariaLabel="overview controls"
        desktop-columns="minmax(18rem, 1.55fr) repeat(3, minmax(10rem, 0.92fr))"
      >
        <div class="search-wrap">
          <FieldLabel text="Search" id="overview-search-label" />
          <Searchbar
            class="search"
            v-model:text="searchTerm"
            input-id="overview-search-input"
            placeholder="Country, area or plate code"
            @focusin="countriesStore.loadAreas"
            @keydown.down="focusFirstResult"
            aria-labelledby="overview-search-label"
          />
        </div>
        <div
          :id="advancedFiltersId"
          class="filter-advanced"
          :class="{ 'filter-advanced--open': mobileFiltersOpen }"
        >
          <Dropdown
            label="Sort by"
            :list="sortDropdownItems"
            :open="activeDropdown === 'sort'"
            @toggle="(nextOpen) => onDropdownToggle('sort', nextOpen)"
            @select="onSortSelect"
          />
          <Dropdown
            label="Group by"
            :list="groupDropdownItems"
            :open="activeDropdown === 'group'"
            @toggle="(nextOpen) => onDropdownToggle('group', nextOpen)"
            @select="onGroupBySelect"
          />
          <Dropdown
            label="Continent"
            :list="continentDropdownItems"
            :open="activeDropdown === 'continent'"
            @toggle="(nextOpen) => onDropdownToggle('continent', nextOpen)"
            @select="onContinentSelect"
          />
        </div>
        <template #footer>
          <div class="footer-bar">
            <p v-if="searching" class="count search-count" role="status" aria-atomic="true">
              <span v-if="matchingCountries.length"
                >{{ matchingCountries.length }}
                {{ matchingCountries.length === 1 ? 'country' : 'countries' }}</span
              >
              <span v-if="loadingAreas">Searching areas…</span>
              <span v-else-if="areaCount"
                >{{ areaCount.toLocaleString() }} {{ areaCount === 1 ? 'area' : 'areas' }}</span
              >
              <span v-else-if="!hasResults && !lookupFailed">No results</span>
            </p>
            <p v-else class="count">
              <span class="count-desktop">
                Showing <span class="count-value">{{ matchingCountries.length }}</span> out of
                <span class="count-value">{{ allCountriesLength }}</span> countries and territories
                <span class="count-separator">-</span>
                <span class="count-value">{{ favoriteCount }}</span> {{ favoritesCountLabel }}
              </span>
              <span class="count-mobile">
                <span>
                  <span class="count-value">{{ matchingCountries.length }}</span> of
                  <span class="count-value">{{ allCountriesLength }}</span>
                </span>
                <span
                  ><span class="count-value">{{ favoriteCount }}</span>
                  {{ favoritesCountLabel }}</span
                >
              </span>
            </p>
            <div class="footer-actions">
              <button
                type="button"
                class="favorites-inline-toggle"
                :class="{
                  'favorites-inline-toggle--active': favoritesOnly,
                  'favorites-inline-toggle--disabled': favoritesToggleDisabled,
                }"
                :aria-pressed="favoritesOnly"
                :disabled="favoritesToggleDisabled"
                @click="onFavoritesOnlyToggle"
              >
                <StarFilled class="favorites-inline-toggle-icon" aria-hidden="true" />
                <span class="favorites-label">{{ favoritesToggleLabel }}</span>
                <span class="favorites-short">{{ favoritesOnly ? 'Show all' : 'Favorites' }}</span>
              </button>
              <button
                type="button"
                class="filters-toggle"
                :aria-expanded="mobileFiltersOpen"
                :aria-controls="advancedFiltersId"
                @click="onMobileFiltersToggle"
              >
                <span>{{ mobileFiltersLabel }}</span>
              </button>
            </div>
          </div>
        </template>
      </FilterPanel>

      <p v-if="searching && lookupFailed" role="alert" class="search-error">
        Area search is unavailable.
        <button type="button" @click="countriesStore.loadAreas">Retry</button>
      </p>

      <section
        v-if="hasResults"
        ref="results"
        class="groups"
        :class="{ 'search-results': searching }"
        aria-label="Countries and areas"
      >
        <article v-for="group in resultGroups" :key="group.key" class="group-block">
          <header v-if="groupBy !== 'none' || resultGroups.length > 1" class="group-header">
            <h2 class="group-title">{{ group.label }}</h2>
            <p class="group-count">{{ group.total.toLocaleString() }}</p>
          </header>

          <div class="rows">
            <template
              v-for="{ country, area: hit } in group.rows"
              :key="country.code + '/' + (hit?.area ?? '')"
            >
              <div v-if="hit" class="area-row atlas-row" :style="rowStyle(country.continent)">
                <RouterLink
                  class="area-detail"
                  :to="{ name: 'detail', params: { code: hit.key }, query: { area: hit.area } }"
                  @mouseenter="onCountryIntent(country.code)"
                  @focus="onCountryIntent(country.code)"
                >
                  <CodeChip :text="hit.code" accented :multiline="hit.code.length > 6" />
                  <span class="meta">
                    <span class="name">{{ hit.label }}</span>
                    <span class="area-country">
                      <img
                        v-if="hasFlagThumb(country)"
                        :src="flagThumbSrc(country)"
                        alt=""
                        loading="lazy"
                        @error="onFlagError(country.code)"
                      />
                      {{ country.country }}
                      <span v-if="hit.kind">· {{ seriesLabels[hit.kind] }}</span>
                    </span>
                  </span>
                  <span class="sr-only">Plate details</span>
                </RouterLink>
                <RouterLink
                  class="area-map"
                  :to="{ name: 'map', params: { code: hit.key }, query: { area: hit.area } }"
                >
                  <MapIcon />
                  <span class="map-label">Show on map</span>
                  <span class="map-label-short">Map</span>
                  <span class="sr-only">{{ hit.code }} in {{ country.country }}</span>
                </RouterLink>
              </div>
              <RouterLink
                v-else
                :id="rowId(country)"
                :class="{ 'linked-row': target === rowId(country) }"
                :to="{ name: 'detail', params: { code: normalizeCountryCode(country.code) } }"
                class="row atlas-row"
                :style="rowStyle(country.continent)"
                @mouseenter="onCountryIntent(country.code)"
                @focus="onCountryIntent(country.code)"
                @touchstart.passive="onCountryIntent(country.code)"
              >
                <CodeChip
                  :text="countryCodeLabel(country.code)"
                  :title="countryCodeTitle(country)"
                />
                <span class="meta">
                  <span class="name">{{ country.country }}</span>
                  <span class="continent">{{ country.continent }}</span>
                  <span v-if="isFavoriteCountry(country.code)" class="sr-only"
                    >Favorite country or territory</span
                  >
                </span>
                <span class="end">
                  <StarFilled
                    v-if="isFavoriteCountry(country.code)"
                    class="favorite-marker"
                    aria-hidden="true"
                  />
                  <img
                    v-if="hasFlagThumb(country)"
                    class="flag-thumb"
                    :class="{ 'flag-thumb--nepal': isNepalFlag(country.code) }"
                    :src="flagThumbSrc(country)"
                    :alt="`${country.country} flag`"
                    loading="lazy"
                    @error="onFlagError(country.code)"
                  />
                  <span v-else class="flag-fallback" aria-hidden="true"></span>
                </span>
              </RouterLink>
            </template>
            <button
              v-if="group.total > group.rows.length"
              type="button"
              v-more-countries
              :data-group="group.key"
              class="show-more"
              @click="showMore($event, group.key, group.rows.length)"
            >
              {{
                group.rows.some((row) => row.area)
                  ? 'Show more areas'
                  : 'Show more countries and territories'
              }}
            </button>
          </div>
        </article>
      </section>

      <template v-else-if="!loadingAreas && !(searching && lookupFailed)">
        <EmptyState
          class="empty-state--overview"
          :title="emptyStateTitle"
          :message="emptyStateMessage"
        />
        <button
          v-if="searching && filtered"
          type="button"
          class="show-more"
          @click="searchWorldwide"
        >
          Search worldwide
        </button>
      </template>
    </div>
  </section>
</template>

<style scoped>
.linked-row {
  outline: 2px solid var(--tone);
  outline-offset: 2px;
}

.overview-page {
  --bg-1: var(--atlas-bg-1);
  --bg-2: var(--atlas-bg-2);
  --surface: var(--atlas-surface);
  --surface-2: var(--atlas-surface-2);
  --text: var(--atlas-text);
  --muted: var(--atlas-muted);
  --line: var(--atlas-line);
  --code-chip-width: 3.5rem;
  background: linear-gradient(165deg, var(--bg-1), var(--bg-2));
  color: var(--text);
  padding-top: var(--atlas-spacing-md);
  font-size: 1.1rem;
  font-weight: 400;
  padding-bottom: calc(env(safe-area-inset-bottom) + var(--atlas-spacing-layout-sm));
}

.content-shell {
  container-type: inline-size;
  grid-template-columns: minmax(0, 1fr);
  width: min(var(--atlas-content-width), 100%);
  margin-inline: auto;
  display: grid;
  gap: var(--atlas-spacing-md);
}

.search,
.search-wrap {
  min-width: 0;
}

.filter-advanced {
  display: contents;
}

.footer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(var(--atlas-spacing-xs) + 0.08rem);
  flex-wrap: wrap;
}

.footer-actions {
  display: inline-flex;
  align-items: center;
  gap: calc(var(--atlas-spacing-xs) - 0.04rem);
  flex-wrap: wrap;
}

.count {
  align-self: center;
  flex: 1 1 auto;
  font-size: 0.84rem;
  line-height: 1.28;
  min-width: 0;
  color: color-mix(in oklab, var(--text) 52%, var(--muted));
}

.count-value {
  color: var(--text);
}

.count-desktop {
  display: contents;
}

.count-mobile,
.favorites-short {
  display: none;
}

.count-separator {
  margin-inline: 0.34rem;
  color: var(--muted);
}

.favorites-inline-toggle {
  min-height: var(--atlas-action-height-compact);
  border: 1px solid var(--atlas-action-border-subtle);
  border-radius: var(--atlas-radius-control);
  background: var(--atlas-action-surface-subtle);
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  gap: var(--atlas-spacing-xs);
  padding: var(--atlas-action-padding-compact);
  font-size: 0.81rem;
  cursor: pointer;
  transition:
    border-color 160ms ease,
    background-color 160ms ease,
    color 160ms ease,
    opacity 160ms ease;
}

.favorites-inline-toggle--disabled {
  opacity: 0.56;
  cursor: default;
}

.filters-toggle {
  min-height: var(--atlas-action-height-compact);
  border: 1px solid var(--atlas-action-border-subtle);
  border-radius: var(--atlas-radius-control);
  background: var(--atlas-action-surface-subtle);
  color: var(--muted);
  display: none;
  align-items: center;
  padding: var(--atlas-action-padding-compact);
  font-size: 0.81rem;
  cursor: pointer;
  transition:
    border-color 160ms ease,
    background-color 160ms ease,
    color 160ms ease;
}

/* keep hover fills aligned to the visible pill size on pointer devices */
@media (hover: hover) and (pointer: fine) {
  .filters-toggle:hover {
    color: var(--text);
    background: color-mix(in oklab, var(--surface) 74%, transparent);
  }

  .favorites-inline-toggle:not(:disabled):hover {
    color: var(--text);
    background: color-mix(in oklab, var(--surface) 74%, transparent);
  }
}

.filters-toggle:focus-visible {
  outline: none;
  border-color: color-mix(in oklab, var(--tone, #6f87d9) 64%, var(--line));
  box-shadow: 0 0 0 1px color-mix(in oklab, var(--tone, #6f87d9) 32%, transparent);
}

/* expand the tap target on touch without changing the desktop pill proportions */
@media (hover: none), (pointer: coarse) {
  .favorites-inline-toggle,
  .filters-toggle {
    min-height: var(--atlas-touch-target);
  }
}
.favorites-inline-toggle:focus-visible {
  outline: none;
  border-color: color-mix(in oklab, var(--tone, #6f87d9) 64%, var(--line));
  box-shadow: 0 0 0 1px color-mix(in oklab, var(--tone, #6f87d9) 32%, transparent);
}

.favorites-inline-toggle--active {
  color: var(--text);
  border-color: var(--atlas-favorite-border);
  background: color-mix(in oklab, var(--atlas-favorite) 10%, transparent);
}

.favorites-inline-toggle-icon {
  width: 0.72rem;
  height: 0.72rem;
  color: var(--atlas-favorite);
  flex: 0 0 auto;
}

.groups {
  display: grid;
  gap: var(--atlas-spacing-sm);
  margin-top: 0.18rem;
}

.empty-state--overview {
  margin-top: var(--atlas-spacing-2xs);
}

.group-block {
  display: grid;
  gap: var(--atlas-spacing-xs);
}

.group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: 1px solid color-mix(in oklab, var(--line) 84%, #0c0910 16%);
  border-radius: var(--atlas-radius-row);
  background: var(--atlas-elevated-bg);
  padding: var(--atlas-spacing-xs) var(--atlas-spacing-sm);
}

.group-title {
  margin: 0;
  font-size: 0.84rem;
  font-weight: 520;
  letter-spacing: 0.02em;
  color: color-mix(in oklab, var(--text) 94%, var(--muted));
}

.group-count {
  margin: 0;
  font-size: 0.8rem;
  color: color-mix(in oklab, var(--text) 54%, var(--muted));
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.rows {
  display: grid;
  gap: var(--atlas-spacing-xs);
}

.row,
.area-row {
  --atlas-row-accent-width: 0.25rem;
  --atlas-row-line: color-mix(in oklab, var(--line) 70%, #0c0910 30%);
  --atlas-row-bg: color-mix(in oklab, var(--surface) 92%, #18131e 8%);
  --atlas-row-hover-line: color-mix(in oklab, var(--tone) 42%, var(--line));
  --atlas-row-hover-bg: color-mix(in oklab, var(--surface) 88%, #1b1522 12%);
  --atlas-code-chip-line: color-mix(in oklab, var(--line) 58%, transparent);
  --row-end-min-width: 3.3rem;
  --row-end-gap: 0.32rem;
  --row-favorite-size: 0.82rem;
  --row-flag-width: 1.56rem;
  --row-flag-height: 1.04rem;
  --row-flag-outline: color-mix(in oklab, var(--line) 72%, #09070d 28%);
  display: grid;
  border-radius: var(--atlas-radius-row);
  border-left: var(--atlas-row-accent-width) solid color-mix(in oklab, var(--tone) 72%, #ffffff 8%);
}

.row {
  grid-template-columns: var(--code-chip-width) minmax(0, 1fr) auto;
  padding: 0.38rem 0.52rem;
}

.search-count,
.area-country,
.area-map,
.area-detail {
  display: flex;
  align-items: center;
  gap: var(--atlas-spacing-sm);
}

.search-count {
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
}

.search-count span + span {
  border-left: 1px solid var(--line);
  padding-left: var(--atlas-spacing-sm);
}

.search-results {
  --code-chip-width: 4.3rem;
}

.area-row {
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0;
}

.area-detail {
  padding: 0.52rem;
}

.area-detail,
.area-map {
  align-self: stretch;
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.area-country {
  flex-wrap: wrap;
  gap: 0.08rem 0.36rem;
  color: var(--muted);
  font-size: 0.8rem;
}

.area-country img {
  width: 1.08rem;
  height: 0.8rem;
  object-fit: contain;
}

.area-map {
  min-height: var(--atlas-touch-target);
  gap: 0.4rem;
  padding-inline: 1rem;
  color: var(--muted);
  font-size: var(--atlas-text-md);
  border-left: 1px solid var(--atlas-row-line);
  border-radius: 0 var(--atlas-radius-row) var(--atlas-radius-row) 0;
}

.map-label-short {
  display: none;
}

.area-map svg {
  width: 1.08rem;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linejoin: round;
  fill: none;
}

.area-detail:hover,
.area-map:hover,
.area-map:focus-visible,
.show-more:hover {
  color: var(--text);
  background: var(--atlas-control-hover);
}

.show-more,
.search-error {
  min-height: var(--atlas-touch-target);
  color: var(--muted);
  font-size: var(--atlas-text-md);
}

.show-more,
.search-error button {
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 0.22rem;
}

.row:focus-visible,
.area-detail:focus-visible,
.area-map:focus-visible {
  outline: 2px solid color-mix(in oklab, var(--tone) 70%, #ffffff);
  outline-offset: -2px;
}

.row:focus-visible {
  outline-offset: 2px;
}

.meta {
  min-width: 0;
  display: grid;
  gap: var(--atlas-spacing-2xs);
}

.name {
  display: block;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 0.98rem;
  font-weight: 480;
  line-height: 1.2;
}

.continent {
  display: block;
  font-size: 0.78rem;
  letter-spacing: 0;
  color: color-mix(in oklab, var(--text) 56%, var(--muted));
}

.end {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  align-self: center;
  gap: var(--row-end-gap);
  flex: 0 0 auto;
  min-width: var(--row-end-min-width);
  margin-left: var(--atlas-spacing-xs);
}

.favorite-marker {
  width: var(--row-favorite-size);
  height: var(--row-favorite-size);
  color: var(--atlas-favorite);
  opacity: 0.92;
}

.row img {
  width: var(--row-flag-width);
  height: var(--row-flag-height);
  max-width: none;
  border-radius: 0.14rem;
  display: block;
  object-fit: contain;
  filter: drop-shadow(0.45px 0 0 var(--row-flag-outline))
    drop-shadow(-0.45px 0 0 var(--row-flag-outline)) drop-shadow(0 0.45px 0 var(--row-flag-outline))
    drop-shadow(0 -0.45px 0 var(--row-flag-outline));
}

.row img.flag-thumb--nepal {
  width: 1.92rem;
  height: 1.36rem;
}

.flag-fallback {
  width: var(--row-flag-width);
  height: var(--row-flag-height);
  border: 1px dashed color-mix(in oklab, var(--line) 76%, #ffffff 24%);
  border-radius: 0.16rem;
  background: color-mix(in oklab, var(--surface-2) 92%, #0d0a11 8%);
  display: block;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 760px) {
  .map-label {
    display: none;
  }

  .map-label-short {
    display: inline;
  }

  .area-map {
    padding-inline: 0.7rem;
  }

  .area-detail {
    gap: 0.5rem;
  }

  .search-count.count {
    gap: 0.08rem;
  }

  .search-count span + span {
    padding-left: 0;
    border: 0;
  }

  .overview-page {
    padding-top: 0;
  }

  .footer-bar {
    align-items: center;
    flex-direction: row;
    gap: calc(var(--atlas-spacing-xs) + 0.08rem);
  }

  .filter-advanced {
    display: none;
  }

  .filter-advanced--open {
    display: grid;
    gap: var(--atlas-spacing-sm);
  }

  .count {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 100%;
    display: grid;
    gap: 0.08rem;
    line-height: 1.22;
  }

  .count-desktop,
  .favorites-label {
    display: none;
  }

  .favorites-short {
    display: inline;
  }

  .filters-toggle,
  .favorites-inline-toggle {
    min-height: var(--atlas-touch-target);
  }

  .count-mobile {
    display: grid;
    gap: 0.08rem;
  }

  .footer-actions {
    width: auto;
    justify-content: flex-end;
    margin-left: auto;
  }

  /* surface the compact filter trigger once the advanced controls collapse */
  .filters-toggle {
    display: inline-flex;
  }
}

/* give long place names the whole line on narrow phones */
@media (max-width: 380px) {
  .area-detail {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    row-gap: 0.32rem;
  }

  .area-detail .meta {
    display: contents;
  }

  .area-detail .name {
    grid-row: 1;
    grid-column: 1 / -1;
  }
}

@container (width < 16rem) {
  .row {
    grid-template-columns: minmax(0, 1fr) auto;
    row-gap: var(--atlas-spacing-xs);
  }

  .row .meta {
    grid-column: 1 / -1;
    grid-row: 2;
  }

  .area-row,
  .area-detail {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    overflow-wrap: anywhere;
  }

  .area-map {
    border-left: none;
    border-top: 1px solid var(--atlas-row-line);
    justify-content: center;
  }
}

@media (min-width: 1500px) {
  .content-shell {
    width: min(var(--atlas-content-width-wide), 100%);
  }
}
</style>
