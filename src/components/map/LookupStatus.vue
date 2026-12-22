<script setup lang="ts">
import { computed } from 'vue'
import EmptyState from '@/components/shared/EmptyState.vue'

const props = defineProps<{ query: string; count: number; hint: string }>()
const announcement = computed(() => {
  const query = props.query.trim()
  if (!query) return ''
  if (!props.count) return `No matches for “${query}”. ${props.hint}`
  return `${props.count} ${props.count === 1 ? 'match' : 'matches'} for “${query}”.`
})
</script>

<template>
  <!-- Keep one live region mounted as the results change. -->
  <p role="status" class="sr-only">{{ announcement }}</p>
  <EmptyState v-if="!count" title="No matches" :message="hint" aria-live="off" />
</template>
