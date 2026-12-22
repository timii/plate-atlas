<script setup lang="ts">
import { ref } from 'vue'
import ChevronDown from '@/assets/icons/ChevronDown.vue'
import ChevronUp from '@/assets/icons/ChevronUp.vue'
import IconButton from '@/components/shared/IconButton.vue'

const level = defineModel<number>({ required: true })
defineProps<{ title: string }>()
const handle = ref<HTMLButtonElement>()
const sheet = ref<HTMLElement>()
let suppressClick = false
function cycle(event: MouseEvent) {
  if (event.detail && suppressClick) return
  level.value = level.value === 2 ? 1 : level.value + 1
}

function collapse() {
  handle.value?.focus({ preventScroll: true })
  level.value = 0
}
let drag:
  | {
      start: number
      last: number
      time: number
      velocity: number
      height: number
      stops: [number, number, number]
    }
  | undefined

function start(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || !handle.value) return
  suppressClick = false
  const target = handle.value
  const container = sheet.value!
  const height = container.offsetHeight
  container.classList.add('dragging')
  // Measure the responsive middle position before the first drag frame.
  container.style.height = 'var(--sheet-middle)'
  const middle = container.offsetHeight
  container.style.height = ''
  target.setPointerCapture(event.pointerId)
  drag = {
    start: event.clientY,
    last: event.clientY,
    time: event.timeStamp,
    velocity: 0,
    height,
    stops: [target.offsetHeight, middle, container.parentElement!.clientHeight],
  }
}

function move(event: PointerEvent) {
  if (!drag || !handle.value?.hasPointerCapture(event.pointerId)) return
  const dt = event.timeStamp - drag.time
  if (dt > 0) drag.velocity = (event.clientY - drag.last) / dt
  drag.time = event.timeStamp
  drag.last = event.clientY
  const [min, , max] = drag.stops
  const container = sheet.value!
  container.style.height =
    Math.max(min, Math.min(max, drag.height + drag.start - event.clientY)) + 'px'
}

function end(event: PointerEvent) {
  if (!drag || !handle.value?.hasPointerCapture(event.pointerId)) return
  const velocity = event.timeStamp - drag.time < 100 ? drag.velocity : 0
  const distance = drag.start - event.clientY
  suppressClick = Math.abs(distance) > 5
  if (event.type === 'pointerup' && suppressClick) {
    const [min, middle, max] = drag.stops
    const height = drag.height + distance
    const closest = height < (min + middle) / 2 ? 0 : height < (middle + max) / 2 ? 1 : 2
    level.value =
      closest === level.value && Math.abs(velocity) > 0.45
        ? Math.max(0, Math.min(2, level.value - Math.sign(velocity)))
        : closest
  }
  sheet.value!.classList.remove('dragging')
  sheet.value!.style.height = ''
  drag = undefined
}
</script>

<template>
  <section ref="sheet" class="sheet" :data-level="level">
    <div class="sheet-bar">
      <button
        ref="handle"
        class="handle"
        :aria-label="
          title + ' · ' + ['collapsed', 'half open', 'expanded'][level] + '. Change panel size'
        "
        @pointerdown="start"
        @pointermove="move"
        @pointerup="end"
        @pointercancel="end"
        @keydown.up.prevent="level = Math.min(2, level + 1)"
        @keydown.down.prevent="level = Math.max(0, level - 1)"
        @click="cycle"
      >
        <span>{{ title }}</span>
        <ChevronDown v-if="level === 2" aria-hidden="true" />
        <ChevronUp v-else aria-hidden="true" />
      </button>
      <slot name="action" />
      <IconButton
        v-if="level === 1"
        class="collapse-panel"
        label="Collapse panel"
        @click="collapse"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8l6 6 6-6M5 19h14" /></svg>
      </IconButton>
    </div>
    <slot />
  </section>
</template>
<style scoped>
.sheet {
  display: contents;
}
.sheet-bar,
.sheet-bar .collapse-panel,
.handle {
  display: none;
}
@media (max-width: 850px) {
  .sheet-bar {
    display: flex;
    align-items: center;
    flex: none;
    padding-right: var(--atlas-page-gutter);
  }
  .handle {
    flex: 1;
    min-width: 0;
  }
}
@media (max-width: 639px), (max-width: 850px) and (min-height: 501px) {
  .sheet {
    position: absolute;
    inset: auto 0 0;
    display: flex;
    flex-direction: column;
    z-index: 3;
    height: var(--sheet-height);
    background: var(--atlas-elevated-bg);
    border-radius: 1rem 1rem 0 0;
    border-top: 1px solid var(--line);
    box-shadow: 0 -4px 18px #09070d33;
    overflow: hidden;
  }
  .handle {
    position: relative;
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    height: var(--atlas-touch-target);
    padding-inline: var(--atlas-page-gutter);
    cursor: ns-resize;
    touch-action: none;
    user-select: none;
    gap: 0.5rem;
  }
  .handle span {
    font-weight: 500;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .sheet-bar::before {
    content: '';
    position: absolute;
    top: 0.35rem;
    left: calc(50% - 1.15rem);
    width: 2.3rem;
    height: 0.22rem;
    border-radius: 0.2rem;
    background: var(--muted);
    opacity: 0.65;
  }
  /* Keep the title, slotted country action and collapse icon below the grip. */
  .sheet-bar > :deep(button) {
    padding-top: 0.5rem;
  }
  .sheet-bar:has(.collapse-panel) {
    padding-right: 0.25rem;
  }
  .sheet-bar .collapse-panel {
    display: inline-flex;
    flex: none;
    margin-left: 0.25rem;
  }
  .handle svg {
    flex: none;
    margin: 0;
    color: var(--muted);
  }
  .collapse-panel svg {
    fill: none;
    stroke: var(--muted);
    stroke-width: 2;
  }
  .handle:focus-visible,
  .collapse-panel:focus-visible {
    outline-offset: -3px;
  }
  @media (prefers-reduced-motion: no-preference) {
    .sheet:not(.dragging) {
      transition: height 0.21s cubic-bezier(0.22, 0.75, 0.22, 1);
    }
  }
  .sheet[data-level='0']:not(.dragging) :deep(aside) {
    display: none;
  }
}
</style>
