<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import type { RegionalPlates } from '@/utils/standardPlate'
import { onBeforeRouteLeave, useRoute } from 'vue-router'
import places from 'virtual:plate-places'
import { ukNation } from '@/utils/geographicSearch'
import { useCountriesStore } from '@/stores/countries'
import { isOfTypeCodes, isOfTypeExampleImages } from '@/models/country.model'
import countriesJson from '@/data/current-license-plates.json'
import IconButton from '@/components/shared/IconButton.vue'
import MapIcon from '@/assets/icons/MapIcon.vue'
import StarEmpty from '@/assets/icons/StarEmpty.vue'
import StarFilled from '@/assets/icons/StarFilled.vue'
import Loading from '@/components/detail/Loading.vue'
import PageHeader from '@/components/shared/PageHeader.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import { useDetailsStore } from '@/stores/details'
import DetailCodesContent from '@/components/detail/DetailCodesContent.vue'
import PlateExample from '@/components/detail/PlateExample.vue'
import { pickMirroredAssetUrl } from '@/utils/assetUrl'
import DetailExampleImagesContent from '@/components/detail/DetailExampleImagesContent.vue'
import { getContinentTone, getToneStyle } from '@/constants/continentTone'
import { hasCountryDetailsFile, loadCountryDetails } from '@/utils/countryDetailsLoader'
import { normalizeCountryCode } from '@/utils/favoriteStorage'
import { countryCodeLabel as displayCountryCode, seriesKey } from '@/utils/countryCode'

const route = useRoute()
const countriesStore = useCountriesStore()
const detailsStore = useDetailsStore()
const matchedArea = computed(() => {
  const query = seriesKey(detailsStore.searchTerm)
  if (!query) return

  // a unique name or alias should select the same area as its code
  const results = detailsStore.mappedDetails
  if (results.length === 1) return results[0]
  // Full names can also match another jurisdiction, e.g. Virginia and West Virginia.
  const matches = results.filter(
    (e) => seriesKey(e.code) === query || (e.short && seriesKey(e.short) === query),
  )
  if (matches.length === 1) return matches[0]

  // Preserve a selected Greek series without guessing between lookalikes in a fresh search.
  return matches.find(
    (entry) => entry.code === route.query.area && entry.code === detailsStore.searchTerm,
  )
})

type DetailStatus = 'loading' | 'ready' | 'not-found' | 'error'

const loading = ref(false)
const detailStatus = ref<DetailStatus>('loading')
const countryHasCodes = ref(false)
const formatDescription = ref('')
const illustrations = shallowRef<RegionalPlates>()
const detailErrorMessage = ref('')

const countryCode = computed(() =>
  normalizeCountryCode((route.params.code as string | undefined) ?? ''),
)

const selectedCountry = computed(() => {
  return countriesStore.countries.countries.find((country) => {
    return normalizeCountryCode(country.code) === countryCode.value
  })
})

const countryName = computed(
  () => selectedCountry.value?.country ?? 'No country or territory found',
)
const countryContinent = computed(() => selectedCountry.value?.continent ?? '-')
const countryCodeLabel = computed(() =>
  displayCountryCode(selectedCountry.value?.code || countryCode.value.toUpperCase() || '-'),
)
const countryMeta = computed(() => `${countryCodeLabel.value} · `)
const countryMetaAccent = computed(() => countryContinent.value)
const canFavoriteCountry = computed(() => Boolean(selectedCountry.value))

// show detail state in detail title
const detailPageTitle = computed(() => {
  if (detailStatus.value === 'not-found') {
    return 'Country or territory not found'
  }

  if (detailStatus.value === 'error') {
    return selectedCountry.value?.country ?? 'Details unavailable'
  }

  return countryName.value
})

const detailPageMeta = computed(() => {
  if (detailStatus.value === 'not-found') {
    return countryCodeLabel.value
      ? `No plate data found for ${countryCodeLabel.value}`
      : 'Unknown route'
  }

  if (detailStatus.value === 'error' && !selectedCountry.value) {
    return 'The detail route could not be resolved'
  }

  return countryMeta.value
})

const detailPageMetaAccent = computed(() => {
  if (detailStatus.value !== 'ready') {
    return ''
  }

  return countryMetaAccent.value
})

const detailEmptyStateTitle = computed(() => {
  if (detailStatus.value === 'not-found') {
    return 'No plate data found for this route'
  }

  return 'Details are unavailable right now'
})

const detailEmptyStateMessage = computed(() => {
  if (detailStatus.value === 'not-found') {
    return 'Check the code in the URL or return to the overview to choose a valid country or territory'
  }

  return detailErrorMessage.value || 'The detail data could not be loaded, so try again later'
})

const isCountryFavorited = computed(() => countriesStore.isFavorite(countryCode.value))
// keep the button label aligned with the current favorite state
const favoriteButtonLabel = computed(() => {
  return isCountryFavorited.value
    ? `Remove ${countryName.value} from favorites`
    : `Add ${countryName.value} to favorites`
})

const toneStyle = computed(() => {
  return getToneStyle(countryContinent.value)
})

// sync global page tone with active detail tone
function syncGlobalPageTone() {
  document.documentElement.style.setProperty(
    '--atlas-page-tone',
    getContinentTone(countryContinent.value),
  )
}

function ensureCountriesLoaded() {
  if (!countriesStore.countries.countries.length) {
    countriesStore.setCountries(countriesJson)
  }
}

// clear whichever detail branch was rendered for the previous route
function resetDetailContent() {
  detailsStore.searchTerm = ''
  formatDescription.value = ''
  illustrations.value = undefined
  countryHasCodes.value = false
  detailsStore.details = []
  detailsStore.exampleImages = []
}

function showNotFoundState() {
  detailStatus.value = 'not-found'
  detailErrorMessage.value = ''
  loading.value = false
  resetDetailContent()
}

function showErrorState(message: string) {
  detailStatus.value = 'error'
  detailErrorMessage.value = message
}

async function loadDetailsFor(code: string) {
  loading.value = true
  detailStatus.value = 'loading'
  detailErrorMessage.value = ''
  resetDetailContent()
  detailsStore.country = code

  try {
    // reuse the preloaded request when navigation started from the overview
    const countryDetails = await loadCountryDetails(code)

    if (countryCode.value !== code) return
    const examples = isOfTypeExampleImages(countryDetails)
      ? countryDetails
      : countryDetails.examples
    if (examples?.length) {
      detailsStore.exampleImages = examples
    }

    if (isOfTypeExampleImages(countryDetails)) {
      detailStatus.value = 'ready'
      return
    }

    if (isOfTypeCodes(countryDetails)) {
      detailsStore.details = countryDetails.entries.map((entry) => ({
        ...entry,
        ...places[code]?.[entry.code],
      }))
      const area = typeof route.query.area === 'string' ? route.query.area : ''
      const selected = detailsStore.details.find((e) => e.code === route.query.area)
      const previousSearch = window.history.state?.detailSearch
      detailsStore.searchTerm =
        typeof previousSearch === 'string'
          ? previousSearch
          : (selected?.short ?? selected?.code ?? ukNation(code, area) ?? '')
      formatDescription.value = countryDetails.format
      illustrations.value = countryDetails.illustrations
      countryHasCodes.value = true
      detailStatus.value = 'ready'
      return
    }

    showErrorState('The detail data format is not supported yet')
  } catch (error) {
    showErrorState('The detail data could not be loaded')
    console.error('failed to load detail json', error)
  } finally {
    loading.value = false
  }
}

function onFavoriteClick() {
  if (!countryCode.value || !selectedCountry.value) {
    return
  }

  countriesStore.toggleFavorite(countryCode.value)
}

// update the shared page tone whenever the resolved country changes
watch(
  countryContinent,
  () => {
    syncGlobalPageTone()
  },
  { immediate: true },
)

// Touch browsers can activate the gallery link without focusing it.
let exampleLink: string | undefined

// Keep a filtered list on Back without applying its search to a fresh visit.
onBeforeRouteLeave((to, from) => {
  const state = window.history.state
  if (to.name === 'map' && state?.current === from.fullPath) {
    window.history.replaceState(
      {
        ...state,
        detailSearch: detailsStore.searchTerm,
        detailArea: to.query.area,
        exampleLink,
      },
      '',
    )
  }
})

onBeforeUnmount(() => {
  document.documentElement.style.removeProperty('--atlas-page-tone')
})

// route flow:
// 1) make sure the country list exists so the route can resolve its metadata
// 2) stop early for invalid codes or countries without a detail file
// 3) hand the code to the shared loader which either starts or reuses the import promise
watch(
  countryCode,
  async (code) => {
    if (!code) {
      showNotFoundState()
      return
    }

    ensureCountriesLoaded()

    if (!selectedCountry.value || !hasCountryDetailsFile(code)) {
      // treat missing data files as explicit not-found states
      showNotFoundState()
      return
    }

    await loadDetailsFor(code)

    // The router restores scroll while the asynchronous table is still empty.
    if (countryCode.value !== code || !countryHasCodes.value) return
    await nextTick()
    const state = window.history.state
    if (typeof state?.detailSearch === 'string') {
      const row =
        typeof state.detailArea === 'string'
          ? document.getElementById('area-' + encodeURIComponent(state.detailArea))
          : null
      row?.closest('details')?.setAttribute('open', '')
      if (state.scroll) window.scrollTo(state.scroll.left, state.scroll.top)
      if (state.exampleLink) {
        document.getElementById(state.exampleLink)?.focus({ preventScroll: true })
      } else {
        row?.focus({ preventScroll: true })
      }
    } else if (route.hash === '#plate-examples') {
      const code = route.query.area
      const match =
        typeof code === 'string'
          ? document.querySelector<HTMLElement>(`[data-example-area="${CSS.escape(code)}"]`)
          : null
      const target = match ?? document.getElementById('plate-examples')
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'start' })
    }
  },
  { immediate: true },
)
</script>

<template>
  <section
    class="detail-page -mx-(--atlas-page-gutter) min-h-screen px-(--atlas-page-gutter)"
    :style="toneStyle"
  >
    <div class="content-shell">
      <div v-if="loading" class="loading-wrap">
        <Loading />
      </div>

      <template v-else>
        <PageHeader
          :title="detailPageTitle"
          :meta="detailPageMeta"
          :meta-accent="detailPageMetaAccent"
        >
          <template #actions>
            <RouterLink
              v-if="selectedCountry"
              class="map-link"
              aria-label="Show on map"
              title="Show on map"
              :to="{
                name: 'map',
                params: { code: countryCode },
                query: {
                  area: matchedArea?.code ?? detailsStore.nation,
                  continent: route.query.continent,
                },
              }"
            >
              <MapIcon />
            </RouterLink>
            <IconButton
              v-if="canFavoriteCountry"
              class="favorite"
              :label="favoriteButtonLabel"
              :aria-pressed="isCountryFavorited"
              @click="onFavoriteClick"
            >
              <StarFilled v-if="isCountryFavorited" />
              <StarEmpty v-else />
            </IconButton>
          </template>
        </PageHeader>

        <component
          :is="countryHasCodes ? DetailCodesContent : 'div'"
          v-if="detailStatus === 'ready'"
        >
          <PlateExample
            :key="countryCode"
            :country="countryCode"
            :area="matchedArea"
            :illustrations="illustrations"
            :format="formatDescription"
            :flag="pickMirroredAssetUrl(selectedCountry?.flagThumbLocal)"
          />
        </component>
        <DetailExampleImagesContent
          v-if="detailStatus === 'ready' && detailsStore.exampleImages.length"
          :has-codes="countryHasCodes"
          @show-on-map="exampleLink = $event"
        />
        <EmptyState
          v-if="detailStatus !== 'ready'"
          :title="detailEmptyStateTitle"
          :message="detailEmptyStateMessage"
          aria-live="polite"
        />
      </template>
    </div>
  </section>
</template>

<style scoped>
.map-link,
.favorite {
  --icon-size: 1.5rem;
  color: var(--atlas-muted);
}
.favorite[aria-pressed='true'] {
  color: var(--atlas-favorite);
}
.map-link {
  display: grid;
  place-items: center;
  width: var(--atlas-touch-target);
  height: var(--atlas-touch-target);
  border-radius: var(--atlas-radius-control);
}
.map-link svg {
  width: var(--icon-size);
  stroke: currentColor;
  stroke-width: 1.75;
  fill: none;
}
@media (hover: hover) and (pointer: fine) {
  .map-link:hover {
    background: var(--atlas-control-hover);
  }
}
.detail-page {
  --tone: var(--atlas-default-accent);
  --surface: var(--atlas-surface);
  --surface-2: var(--atlas-surface-2);
  --text: var(--atlas-text);
  --muted: var(--atlas-muted);
  --line: var(--atlas-line);
  background: linear-gradient(165deg, var(--atlas-bg-1), var(--atlas-bg-2));
  color: var(--text);
  padding-top: var(--atlas-spacing-md);
  padding-bottom: calc(env(safe-area-inset-bottom) + var(--atlas-spacing-layout-sm));
}

.content-shell {
  grid-template-columns: minmax(0, 1fr);
  width: min(78rem, 100%);
  margin-inline: auto;
  display: grid;
  gap: var(--atlas-spacing-md);
}

.loading-wrap {
  min-height: 24rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (min-width: 1500px) {
  .content-shell {
    width: min(82rem, 100%);
  }
}
</style>
