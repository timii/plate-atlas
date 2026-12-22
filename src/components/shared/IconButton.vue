<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ label: string }>()
const button = ref<HTMLButtonElement>()
defineExpose({ focus: (options?: FocusOptions) => button.value?.focus(options) })
</script>

<template>
  <button ref="button" type="button" class="icon" :aria-label="label" :title="label">
    <slot />
  </button>
</template>

<style scoped>
.icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--atlas-touch-target);
  height: var(--atlas-touch-target);
  border: none;
  border-radius: var(--atlas-radius-control);
  background: transparent;
  color: inherit;
  cursor: pointer;
  transition:
    background-color 200ms ease,
    color 200ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .icon:hover:enabled {
    background: var(--atlas-control-hover);
  }
}

.icon:disabled {
  color: var(--atlas-muted-action);
  cursor: default;
}

.icon :slotted(svg) {
  width: var(--icon-size, 1.15rem);
  height: var(--icon-size, 1.15rem);
}

.icon:focus-visible {
  outline: 2px solid
    color-mix(in oklab, var(--tone, #97a0b5) 64%, var(--line, rgba(255, 255, 255, 0.24)));
  outline-offset: 3px;
}
</style>
