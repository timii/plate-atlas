<script setup lang="ts" generic="T">
import { computed } from 'vue'
import ListEnd from './ListEnd.vue'

const props = defineProps<{ rows: T[]; limit: number; revision?: object }>()
defineEmits<{ more: [] }>()

// reuse completed batches so one append doesn't recreate thousands of links
const size = 40
const ends = computed(() => {
  const count = Math.min(props.rows.length, props.limit)
  return Array.from({ length: Math.ceil(count / size) }, (_, i) => Math.min((i + 1) * size, count))
})
</script>

<template>
  <div v-for="(end, index) in ends" :key="index" v-memo="[rows, end, revision]" class="list-batch">
    <slot :batch="rows.slice(index * size, end)" />
  </div>
  <ListEnd v-if="limit < rows.length" :key="limit" @more="$emit('more')" />
</template>

<style scoped>
.list-batch {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: inherit;
  contain: layout style;
}
</style>
