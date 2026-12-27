<script setup lang="ts">
import FieldLabel from '@/components/shared/FieldLabel.vue'
import { CONTINENT_TONE_MAP } from '@/constants/continentTone'
import { countries } from './lookup'

defineProps<{ selected: string }>()
defineEmits<{ select: [name: string] }>()
const options = [
  { name: '', tone: '', count: countries.length },
  ...Object.entries(CONTINENT_TONE_MAP).map(([name, tone]) => ({
    name,
    tone,
    count: countries.filter((c) => c.continent === name).length,
  })),
]
</script>
<template>
  <div class="continents" role="group" aria-label="Filter by continent">
    <FieldLabel text="Continent" />
    <button
      v-for="{ name, tone, count } in options"
      :key="name"
      type="button"
      :aria-label="name || 'Worldwide · All continents'"
      :aria-description="count + ' countries and territories'"
      :aria-pressed="selected === name"
      @click="$emit('select', name)"
    >
      <i v-if="tone" :style="{ background: tone }"></i>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <ellipse cx="12" cy="12" rx="4" ry="10" />
        <path d="M2 12h20" />
      </svg>
      {{ name || 'Worldwide' }}
      <span>{{ count }}</span>
      <svg v-if="selected === name" class="check" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m5 12 4 4L19 6" />
      </svg>
    </button>
  </div>
</template>
<style scoped>
.continents {
  border-top: 1px solid var(--atlas-panel-divider-subtle);
  padding-top: var(--atlas-spacing-sm);
  display: grid;
  gap: 0.125rem;
  max-height: calc(100dvh - 19rem);
  overflow-y: auto;
  overscroll-behavior: contain;
}
.continents p {
  margin-bottom: 0.25rem;
}
.continents button {
  display: grid;
  grid-template-columns: 1rem 1fr auto 1rem;
  align-items: center;
  gap: 0.65rem;
  padding: 0 0.65rem;
  text-align: left;
  min-height: var(--atlas-touch-target);
  cursor: pointer;
  border-radius: var(--atlas-radius-control);
  font-size: 0.875rem;
  color: var(--text);
  outline-offset: -2px;
}
.continents span {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  font-size: 0.8125rem;
}
.continents i {
  width: 0.625rem;
  height: 0.625rem;
  border-radius: 50%;
  justify-self: center;
}
.continents svg {
  width: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.continents .check {
  stroke-width: 2.5;
}
.continents button[aria-pressed='true'] {
  background: var(--atlas-control-hover);
  font-weight: 550;
}
@media (hover: hover) {
  .continents button:hover {
    background: color-mix(in oklab, var(--text) 10%, transparent);
  }
}
@media (max-height: 620px) {
  .continents {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    max-height: max(5rem, calc(100dvh - 11.25rem));
    padding: 0;
    border: 0;
  }
  .continents p,
  .continents span {
    display: none;
  }
  .continents button {
    grid-template-columns: 1rem 1fr 1rem;
    gap: 0.3rem;
    padding: 0 0.25rem;
    font-size: 0.8125rem;
  }
  @media (max-width: 360px) {
    .continents {
      gap: 0.125rem;
    }
    .continents button {
      gap: 0.15rem;
      padding: 0 0.15rem;
    }
  }
}
</style>
