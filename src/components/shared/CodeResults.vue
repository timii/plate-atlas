<script setup lang="ts" generic="T extends ICountryDetailCode">
import { computed, ref, watch } from 'vue'
import ListEnd from './ListEnd.vue'
import type { ICountryDetailCode } from '@/models/country.model'

const props = defineProps<{ entries: T[]; query: string; restoreCode?: string }>()

const groups = computed(() => {
  const main: T[] = []
  const extra: T[] = []
  for (const entry of props.entries) {
    if (entry.kind) extra.push(entry)
    else main.push(entry)
  }
  // Keep the search ranking intact, and never collapse an entire directory.
  if (props.query.trim() || !main.length) return { main: props.entries, extra: [] }
  return { main, extra }
})

// keep the saved row in the DOM before the parent restores scroll and focus
const limit = ref(40)
watch(
  [groups, () => props.restoreCode],
  () => {
    const restored = props.restoreCode
    const index = restored ? groups.value.main.findIndex((entry) => entry.code === restored) : -1
    // allow enough rows below the saved position to avoid clamping scroll on Back
    const inExtra = restored && groups.value.extra.some((entry) => entry.code === restored)
    limit.value = inExtra ? groups.value.main.length : Math.max(40, index + 40)
  },
  { immediate: true },
)

const label = computed(() => {
  const kinds = new Set(groups.value.extra.map((entry) => entry.kind))
  if (kinds.has('reference'))
    return kinds.size > 1 ? 'Special series and references' : 'Reference entries'
  if (kinds.size > 1) return 'Historical and special series'
  return kinds.has('historical') ? 'Historical series' : 'Special series'
})
</script>

<template>
  <template v-for="(entry, index) in groups.main.slice(0, limit)" :key="entry.code">
    <slot :entry="entry" :index="index" />
  </template>
  <ListEnd v-if="limit < groups.main.length" :key="limit" @more="limit += 80" />
  <details v-if="groups.extra.length" class="extra-series">
    <summary>{{ label }} ({{ groups.extra.length }})</summary>
    <template v-for="(entry, index) in groups.extra" :key="entry.code">
      <slot :entry="entry" :index="index" />
    </template>
  </details>
</template>

<style scoped>
summary {
  padding: 0.75rem 0.4rem;
  min-height: var(--atlas-touch-target);
  color: var(--atlas-muted);
  font-size: var(--atlas-text-sm);
  cursor: pointer;
}
summary:focus-visible {
  outline-offset: -2px;
}
summary:hover {
  color: var(--atlas-text);
}
</style>
