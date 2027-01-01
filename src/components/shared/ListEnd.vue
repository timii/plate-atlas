<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const emit = defineEmits<{ more: [] }>()
const marker = ref<HTMLElement>()
let observer: IntersectionObserver | undefined

// tabbing beyond the current batch must work even before the next intersection callback
function onFocus(event: FocusEvent) {
  const sibling = marker.value?.previousElementSibling
  const last = sibling?.classList.contains('list-batch') ? sibling.lastElementChild : sibling
  if (event.target instanceof Node && last?.contains(event.target)) extend()
}

function extend() {
  if (!observer) return
  observer.disconnect()
  observer = undefined
  emit('more')
}

onMounted(() => {
  const end = marker.value!
  end.parentElement?.addEventListener('focusin', onFocus)
  // scrollMargin also preloads inside the map sheet and its nested results pane
  const options = { rootMargin: '600px', scrollMargin: '600px' }
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) extend()
  }, options)
  observer.observe(end)
})

onBeforeUnmount(() => {
  marker.value?.parentElement?.removeEventListener('focusin', onFocus)
  observer?.disconnect()
  observer = undefined
})
</script>

<template>
  <span ref="marker" class="list-end" aria-hidden="true" />
</template>

<style scoped>
.list-end {
  display: block;
  height: 1px;
  pointer-events: none;
}
</style>
