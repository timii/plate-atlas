<script setup lang="ts">
import { northernIrelandFormat } from '@/utils/geographicSearch'
import MapIcon from '@/assets/icons/MapIcon.vue'
import CodeResults from '@/components/shared/CodeResults.vue'
import CodeChip from '@/components/shared/CodeChip.vue'
import Dropdown from '@/components/shared/Dropdown.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import FieldLabel from '@/components/shared/FieldLabel.vue'
import FilterPanel from '@/components/shared/FilterPanel.vue'
import Searchbar from '@/components/shared/SearchBar.vue'
import type { IDropdownItem } from '@/models/dropdown.model'
import { type DetailSortMode, useDetailsStore } from '@/stores/details'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

const savedArea = window.history.state?.detailArea
const restoreCode = typeof savedArea === 'string' ? savedArea : undefined
const detailsStore = useDetailsStore()
const { mappedDetailsLength, allDetailsLength, mappedDetails, searchTerm, sortMode } =
  storeToRefs(detailsStore)

const sortDropdownOpen = ref(false)
const hasReferences = computed(() =>
  detailsStore.details.some((entry) => entry.kind === 'reference'),
)
const exampleCount = computed(() =>
  detailsStore.exampleImages.reduce((count, group) => count + group.images.length, 0),
)

function showExamples() {
  const gallery = document.getElementById('plate-examples')
  gallery?.focus({ preventScroll: true })
  gallery?.scrollIntoView()
}

const sortDropdownItems = computed<IDropdownItem[]>(() => [
  { id: 1, label: 'Name', value: 'name', selected: sortMode.value === 'name' },
  { id: 2, label: 'Code', value: 'code', selected: sortMode.value === 'code' },
])

const hasLongCodes = computed(() => {
  return mappedDetails.value.some((detail) => (detail.short ?? detail.code).length > 6)
})

function onSortSelect(item: IDropdownItem) {
  sortMode.value = item.value as DetailSortMode
  sortDropdownOpen.value = false
}

function onSortToggle(nextOpen: boolean) {
  sortDropdownOpen.value = nextOpen
}
</script>

<template>
  <section class="detail-codes">
    <FilterPanel
      ariaLabel="detail controls"
      desktop-columns="minmax(20rem, 1.8fr) minmax(12rem, 1fr)"
    >
      <div class="search-wrap">
        <FieldLabel text="Search" id="detail-codes-search-label" />
        <Searchbar
          v-model:text="searchTerm"
          placeholder="Name or code"
          input-id="detail-codes-search-input"
          aria-labelledby="detail-codes-search-label"
          aria-label="search regional codes by region, name or code"
        />
      </div>

      <Dropdown
        label="Sort by"
        :list="sortDropdownItems"
        :open="sortDropdownOpen"
        @select="onSortSelect"
        @toggle="onSortToggle"
      />

      <slot />

      <template #footer>
        <div class="summary">
          <p v-if="detailsStore.nation === 'Northern Ireland'" class="count">Separate series</p>
          <p v-else class="count">
            <span>{{ mappedDetailsLength }}</span> of <span>{{ allDetailsLength }}</span>
            {{ hasReferences ? 'entries' : 'codes' }}
          </p>
          <button v-if="exampleCount" type="button" class="examples-link" @click="showExamples">
            Plate examples ({{ exampleCount }})
          </button>
        </div>
      </template>
    </FilterPanel>

    <section
      v-if="mappedDetailsLength > 0"
      class="rows"
      :class="{ 'rows--long-codes': hasLongCodes }"
      aria-label="regional code rows"
    >
      <CodeResults
        :restore-code="restoreCode"
        :entries="mappedDetails"
        :query="searchTerm"
        v-slot="{ entry: detail }"
      >
        <RouterLink
          :id="'area-' + encodeURIComponent(detail.code)"
          class="row"
          :to="{
            name: 'map',
            params: { code: $route.params.code },
            query: { area: detail.code, continent: $route.query.continent },
          }"
          :aria-label="
            (detail.short ?? detail.code) + ' · ' + detail.name + ' · Open in map lookup'
          "
        >
          <CodeChip :text="detail.short ?? detail.code" accented :multiline="hasLongCodes" />
          <span class="name">{{ detail.name }}</span>
          <MapIcon />
        </RouterLink>
      </CodeResults>
    </section>

    <p v-else-if="detailsStore.nation === 'Northern Ireland'" role="status">
      {{ northernIrelandFormat }}
    </p>
    <EmptyState
      v-else
      title="No regions match these filters"
      message="Try clearing search text or switching sort mode"
    />
  </section>
</template>

<style scoped>
.detail-codes {
  container-type: inline-size;
  --surface: var(--atlas-surface);
  --text: var(--atlas-text);
  --muted: var(--atlas-muted);
  --line: var(--atlas-line);
  --code-chip-width: 3.5rem;
  width: 100%;
  display: grid;
  gap: var(--atlas-spacing-md);
}

.search-wrap {
  min-width: 0;
}

.count {
  font-size: var(--atlas-text-sm);
  color: var(--muted);
  line-height: 1.2;
  letter-spacing: 0.01em;
}

.count span {
  color: var(--text);
}
.summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--atlas-spacing-xs) var(--atlas-spacing-sm);
}
/* Let the touch target use the panel padding without increasing the row height. */
.summary:has(.examples-link) {
  margin-block: -0.625rem;
}
.examples-link {
  min-height: var(--atlas-touch-target);
  font-size: var(--atlas-text-md);
  cursor: pointer;
  text-decoration: underline;
  text-decoration-color: var(--tone);
  text-underline-offset: 0.25em;
}

.rows,
.rows :deep(.extra-series[open]) {
  display: grid;
  gap: var(--atlas-spacing-xs);
}

.row {
  --atlas-row-accent-width: 0.32rem;
  --atlas-row-line: color-mix(in oklab, var(--line) 90%, #100c14 10%);
  --atlas-row-bg: color-mix(in oklab, var(--surface) 82%, #1c1523 18%);
  display: grid;
  gap: var(--atlas-spacing-sm);
  align-items: center;
  grid-template-columns: var(--code-chip-width) minmax(0, 1fr) auto;
  min-height: var(--atlas-touch-target);
  scroll-margin-block: 4rem;
  border: 1px solid var(--atlas-row-line);
  border-left: var(--atlas-row-accent-width) solid color-mix(in oklab, var(--tone) 76%, #ffffff);
  border-radius: var(--atlas-radius-row);
  background: var(--atlas-row-bg);
  padding: 0.46rem 0.54rem;
}
.row svg {
  width: 1.05rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.65;
  stroke-linejoin: round;
  color: var(--muted);
}
.row:focus-visible {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}
.row:active {
  background: var(--atlas-control-hover);
}
@media (hover: hover) and (pointer: fine) {
  .row:hover {
    background: var(--atlas-control-hover);
  }
  .row:hover svg {
    color: var(--text);
  }
}
@media (max-width: 760px) {
  .detail-codes :deep(.control-row) {
    grid-template-columns: minmax(0, 1fr) 6rem;
  }
}

.name {
  font-size: 1.02rem;
  line-height: 1.26;
  overflow-wrap: anywhere;
}

.rows--long-codes {
  --code-chip-width: min(7rem, 36cqw);
}

/* stack the controls when enlarged text would leave no room to type */
@container (width < 17rem) {
  .detail-codes :deep(.control-row) {
    grid-template-columns: minmax(0, 1fr);
  }
}

@container (width < 14rem) {
  .row {
    --code-chip-width: auto;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--atlas-spacing-xs);
  }

  .name {
    grid-column: 1 / -1;
    grid-row: 2;
  }
}

@media (min-width: 980px) {
  .rows--long-codes {
    --code-chip-width: 8rem;
  }
}
</style>
