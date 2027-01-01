<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const metaElement = ref<HTMLElement>()
const titleElement = ref<HTMLElement>()
const besideMeta = ref(false)

let observer: ResizeObserver | undefined
onMounted(() => {
  const column = metaElement.value
  const title = titleElement.value
  if (!column || !title) return

  // the metadata column always reserves the buttons' width, even when they move down
  observer = new ResizeObserver(() => {
    besideMeta.value = title.offsetWidth > column.clientWidth
  })
  observer.observe(column)
  observer.observe(title)
})
onUnmounted(() => observer?.disconnect())

const props = defineProps<{
  title: string
  meta?: string
  metaAccent?: string
  description?: string
}>()
</script>

<template>
  <header class="page-header" :class="{ 'page-header--with-actions': $slots.actions }">
    <div class="copy">
      <h1 ref="titleElement">{{ props.title }}</h1>
      <p v-if="props.meta || props.metaAccent" ref="metaElement" class="meta">
        <span v-if="props.meta">{{ props.meta }}</span>
        <span v-if="props.metaAccent" class="meta-accent">{{ props.metaAccent }}</span>
      </p>
      <p v-if="props.description" class="description">{{ props.description }}</p>
    </div>
    <div v-if="$slots.actions" class="actions" :class="{ 'beside-meta': besideMeta }">
      <slot name="actions" />
    </div>
  </header>
</template>

<style scoped>
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--atlas-spacing-md);
  margin-top: clamp(var(--atlas-spacing-sm), 2vw, var(--atlas-spacing-md));
}

.copy {
  min-width: 0;
  flex: 1 1 auto;
  max-width: 72rem;
}

h1 {
  overflow-wrap: anywhere;
  font-size: clamp(1.95rem, 4.8vw, 3.02rem);
  font-weight: 480;
  line-height: 1;
  letter-spacing: -0.032em;
}

.meta {
  margin-top: var(--atlas-spacing-xs);
  color: color-mix(in oklab, var(--text) 54%, var(--muted));
  font-size: 0.9rem;
  line-height: 1.35;
}

.meta-accent {
  color: color-mix(in oklab, var(--tone, #97a0b5) 64%, var(--text));
}

.description {
  margin-top: calc(var(--atlas-spacing-xs) + 0.05rem);
  color: var(--muted);
  line-height: 1.42;
  font-size: 0.95rem;
  max-width: 74ch;
}

.page-header--with-actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  row-gap: var(--atlas-spacing-xs);
}
.page-header--with-actions .copy {
  display: contents;
}
.page-header--with-actions h1 {
  width: fit-content;
  grid-column: 1 / -1;
  grid-row: 1;
}
.page-header--with-actions .meta {
  grid-column: 1;
  grid-row: 2;
  margin: 0;
  overflow-wrap: anywhere;
}
.actions {
  display: flex;
  grid-column: 2;
  grid-row: 1;
  gap: 0.25rem;
  /* keep the touch targets centered without increasing the title line height */
  margin-block: -0.4rem;
}
.actions.beside-meta {
  grid-row: 2;
  margin: 0;
}

@media (max-width: 760px) {
  .page-header {
    column-gap: var(--atlas-spacing-sm);
  }
  .meta {
    font-size: 0.86rem;
  }
}
</style>
