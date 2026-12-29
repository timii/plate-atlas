<script setup lang="ts" generic="T extends ICountryDetailCode">
import { computed } from 'vue'
import type { ICountryDetailCode } from '@/models/country.model'

const props = defineProps<{ entries: T[]; query: string }>()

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

const label = computed(() => {
  const kinds = new Set(groups.value.extra.map((entry) => entry.kind))
  if (kinds.has('reference'))
    return kinds.size > 1 ? 'Special series and references' : 'Reference entries'
  if (kinds.size > 1) return 'Historical and special series'
  return kinds.has('historical') ? 'Historical series' : 'Special series'
})
</script>

<template>
  <template v-for="(entry, index) in groups.main" :key="entry.code">
    <slot :entry="entry" :index="index" />
  </template>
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
