<script setup lang="ts">
import { computed, ref } from 'vue'
import StarEmpty from '@/assets/icons/StarEmpty.vue'
import StarFilled from '@/assets/icons/StarFilled.vue'
import Close from '@/assets/icons/Close.vue'
import { saved, toggleSaved } from './lookup'
import type { MapShape } from './MapCanvas.vue'
import type { ICountryDetailCode } from '@/models/country.model'

const props = defineProps<{
  country: string
  name: string
  shape?: MapShape
  code: string
  entries: ICountryDetailCode[]
  shared: MapShape[]
  marker: boolean
}>()
defineEmits<{ clear: []; select: [code: string] }>()
const close = ref<HTMLButtonElement>()
const wide = window.matchMedia('(min-width:851px)').matches
defineExpose({ focus: () => close.value?.focus({ preventScroll: true }) })
const states: Record<string, string> = {
  SH: 'Schleswig-Holstein',
  HH: 'Hamburg',
  NI: 'Niedersachsen',
  HB: 'Bremen',
  NW: 'Nordrhein-Westfalen',
  HE: 'Hessen',
  RP: 'Rheinland-Pfalz',
  BW: 'Baden-Württemberg',
  BY: 'Bayern',
  SL: 'Saarland',
  BE: 'Berlin',
  BB: 'Brandenburg',
  MV: 'Mecklenburg-Vorpommern',
  SN: 'Sachsen',
  ST: 'Sachsen-Anhalt',
  TH: 'Thüringen',
}
const active = computed(() => props.code || props.shape?.prefix || props.entries[0]?.code || '')
const label = computed(() => props.shape?.short || active.value)
const id = computed(() => props.country + '/' + active.value)
const favorite = computed(() => saved.value.includes(id.value))
const alternatives = computed(() =>
  props.shape?.prefix
    ? props.entries.map((e) => e.code)
    : props.shared.length > 1
      ? []
      : (props.shape?.codes.filter((c) => c !== active.value) ?? []),
)
const feedback = ref('')
async function copyCode() {
  try {
    await navigator.clipboard.writeText(label.value)
    feedback.value = 'Copied ' + label.value
  } catch {
    feedback.value = 'Copy unavailable. Select the code to copy it manually.'
  }
}
function favoriteCode() {
  toggleSaved(id.value)
  feedback.value = favorite.value ? 'Saved to world map' : 'Removed from saved areas'
}
</script>
<template>
  <section class="selection" aria-live="polite">
    <div class="top">
      <span v-if="active" class="plate">{{ label }}</span>
      <button v-if="active" aria-label="Copy code" title="Copy code" @click="copyCode">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          aria-hidden="true"
        >
          <rect x="8" y="8" width="12" height="13" rx="2" />
          <path d="M15 5V4Q15 3 14 3H5Q3 3 3 5V14Q3 16 5 16" />
        </svg>
      </button>
      <button
        v-if="active && !shape?.prefix"
        :aria-pressed="favorite"
        :aria-label="favorite ? 'Remove saved area' : 'Save area'"
        :title="favorite ? 'Remove saved area' : 'Save area'"
        @click="favoriteCode"
      >
        <StarFilled v-if="favorite" /><StarEmpty v-else />
      </button>
      <button
        ref="close"
        class="dismiss"
        aria-label="Clear selected area"
        title="Clear selected area"
        @click="$emit('clear')"
      >
        <Close />
      </button>
    </div>
    <p v-if="feedback" role="status">{{ feedback }}</p>
    <small v-if="shape?.state && country === 'd'">{{ states[shape.state] }}</small>
    <h2>{{ name }}</h2>
    <p v-if="!entries.length">No verified registration code for this boundary.</p>
    <p v-else-if="!shape">
      {{ entries[0]?.kind === 'special' ? 'Special registration' : 'List only' }} · No verified
      issuing boundary.
    </p>
    <p v-else-if="marker">
      {{ country === 'ci' ? 'Historical registration town' : 'Registration town' }} · Marker only
    </p>
    <p v-else-if="shared.length > 1">
      {{ shared.length }} areas ·
      {{
        shared
          .map((s) => s.name)
          .filter(Boolean)
          .join(' · ')
      }}
    </p>
    <p v-else-if="shape.primary && active !== shape.primary">
      Alternative code{{ entries[0]?.alias ? ' · ' + entries[0].alias : '' }} · Primary
      {{ shape.primary }}
    </p>
    <details v-if="alternatives.length" :open="wide">
      <summary>
        {{ alternatives.length }}
        {{
          shape?.prefix
            ? 'codes with this prefix'
            : alternatives.length === 1
              ? 'other code'
              : 'other codes'
        }}
      </summary>
      <div class="choices">
        <button v-for="other in alternatives" :key="other" @click="$emit('select', other)">
          {{ other }}
        </button>
      </div>
    </details>
    <RouterLink class="details-link" :to="{ name: 'detail', params: { code: country } }"
      >View plate details <span aria-hidden="true">→</span></RouterLink
    >
  </section>
</template>
<style scoped>
.selection {
  padding: 0.75rem 0.85rem;
  border-radius: 0.65rem;
  background: color-mix(in oklab, var(--tone) 15%, var(--surface));
  border: 1px solid color-mix(in oklab, var(--tone) 35%, transparent);
  max-height: 46%;
  overflow: auto;
  scrollbar-width: thin;
}
summary {
  color: var(--muted);
  font-size: 0.85rem;
  line-height: 2.5rem;
  cursor: pointer;
}
details:not([open]) {
  display: inline-block;
  margin-right: 1rem;
}
.top,
.choices {
  display: flex;
  align-items: center;
}
.top {
  margin: -0.3rem -0.55rem 0.4rem 0;
}
.plate {
  min-width: 4rem;
  padding: 0.2rem 0.65rem 0.2rem 0.7rem;
  max-width: 55%;
  border: 2px solid #222735;
  outline: 2px solid #f4f4f1;
  color: #151921;
  background: #f4f4f1;
  border-radius: 0.28rem;
  letter-spacing: 0.05em;
  text-align: center;
  line-height: 1.12;
  font-size: 1.2rem;
  font-weight: 650;
  margin-right: 0.65rem;
  user-select: all;
}
button {
  display: grid;
  place-items: center;
  min-height: 2.5rem;
  min-width: 2.5rem;
  cursor: pointer;
  border-radius: 0.4rem;
  color: var(--text);
}
button:hover {
  background: var(--atlas-control-hover);
}
button[aria-pressed='true'] {
  color: var(--atlas-favorite);
}
.dismiss {
  margin-left: auto;
}
svg {
  width: 1.15rem;
  height: 1.15rem;
}
h2 {
  font-size: 1.04rem;
  line-height: 1.3;
  font-weight: 550;
}
small,
p {
  display: block;
  color: var(--muted);
  font-size: 0.82rem;
}
p {
  margin-top: 0.3rem;
}
.choices {
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.4rem;
}
.choices button {
  min-height: 2rem;
  padding: 0.25rem 0.55rem;
  border: 1px solid var(--line);
  font-size: 0.83rem;
  font-weight: 500;
}
.details-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.45rem;
  font-weight: 500;
  font-size: 0.86rem;
}
.details-link:hover {
  text-decoration: underline;
}
@media (max-width: 850px) {
  .selection {
    max-height: none;
    overflow: visible;
  }
  .top button,
  .choices button,
  .details-link {
    min-height: var(--atlas-touch-target);
    min-width: var(--atlas-touch-target);
  }
  .choices {
    gap: 0.15rem;
  }
  .top {
    margin-bottom: 0.2rem;
  }
}
</style>
