<script setup lang="ts">
import { computed } from 'vue'
import EmptyState from '@/components/shared/EmptyState.vue'

const props = defineProps<{ query: string; count: number; hint: string; widen?: string }>()
defineEmits<{ widen: [] }>()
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
  <button v-if="!count && widen" type="button" @click="$emit('widen')">{{ widen }}</button>
</template>
<style scoped>
button {
  cursor: pointer;
  min-height: var(--atlas-touch-target);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
</style>
