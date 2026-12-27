<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue'

const message = ref('')
let timer: number | undefined
async function show(text: string) {
  window.clearTimeout(timer)
  message.value = ''
  await nextTick()
  message.value = text
  timer = window.setTimeout(() => {
    message.value = ''
  }, 3000)
}
onBeforeUnmount(() => window.clearTimeout(timer))
defineExpose({ show })
</script>
<template>
  <div class="snackbar" role="status" aria-atomic="true">
    <Transition name="notice">
      <span v-if="message">{{ message }}</span>
    </Transition>
  </div>
</template>
<style scoped>
.snackbar {
  position: absolute;
  inset: auto var(--atlas-page-gutter) max(1rem, env(safe-area-inset-bottom));
  display: flex;
  justify-content: center;
  pointer-events: none;
  z-index: 12;
}
.snackbar span {
  background: var(--atlas-text);
  color: var(--atlas-surface);
  border-radius: var(--atlas-radius-control);
  font-size: var(--atlas-text-md);
  font-weight: 500;
  padding: 0.65rem 1rem;
  box-shadow: var(--atlas-panel-shadow);
  overflow-wrap: anywhere;
}
@media (prefers-reduced-motion: no-preference) {
  .notice-enter-active,
  .notice-leave-active {
    transition:
      opacity 160ms ease-out,
      transform 160ms ease-out;
  }
  .notice-enter-from,
  .notice-leave-to {
    opacity: 0;
    transform: translateY(0.3rem);
  }
}
</style>
