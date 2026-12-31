<script setup lang="ts">
import { computed, ref } from 'vue'
import StarEmpty from '@/assets/icons/StarEmpty.vue'
import StarFilled from '@/assets/icons/StarFilled.vue'
import Close from '@/assets/icons/Close.vue'
import IconButton from '@/components/shared/IconButton.vue'
import { saved, toggleSaved } from './lookup'
import type { Coverage } from './coverage'
import type { MapShape } from './layers'
import type { ICountryDetailCode, ICountryDetailExampleImage } from '@/models/country.model'

const props = defineProps<{
  country: string
  name: string
  shape?: MapShape
  code: string
  entries: ICountryDetailCode[]
  examples: ICountryDetailExampleImage[]
  shared: MapShape[]
  marker: boolean
  coverage?: Coverage
  mapUnavailable: boolean
}>()
const emit = defineEmits<{ clear: []; select: [code: string]; notify: [message: string] }>()
const close = ref<InstanceType<typeof IconButton>>()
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
const stateNames = computed(() => {
  if (props.country !== 'd') return ''
  const areas = props.shared.length ? props.shared : [props.shape]
  const names = new Set<string>()
  for (const area of areas) {
    if (area?.state) names.add(states[area.state])
  }
  return [...names].join(' · ')
})
const cityOverview = computed(() => !!props.shape?.city && !props.code)
const sharedNames = computed(() =>
  props.shared
    .map((s) => s.name)
    .filter(Boolean)
    .join(' · '),
)
const active = computed(() =>
  cityOverview.value ? '' : props.code || props.shape?.prefix || props.entries[0]?.code || '',
)
const label = computed(() => props.shape?.short || active.value)
const exampleCount = computed(() =>
  active.value ? props.examples.filter((image) => image.areaCode === active.value).length : 0,
)
const id = computed(() => props.country + '/' + active.value)
const favorite = computed(() => saved.value.includes(id.value))
const alternatives = computed(
  () =>
    props.entries[0]?.successors ??
    props.shape?.related ??
    (props.shape?.prefix
      ? props.entries.map((e) => e.code)
      : props.shared.length > 1
        ? []
        : (props.shape?.codes.filter((c) => c !== active.value) ?? [])),
)
const choicesTitle = computed(() => {
  const count = alternatives.value.length
  if (props.entries[0]?.successors)
    return count === 1 ? 'Current district code' : 'Current district codes'
  if (cityOverview.value)
    return count + (props.country === 'gu' ? ' community codes' : ' city codes')
  if (props.shape?.prefix) return count + ' codes with this prefix'
  const kind = props.shape?.related ? 'related' : 'other'
  return count + ' ' + kind + (count === 1 ? ' code' : ' codes')
})
const feedback = ref('')
async function copyCode() {
  feedback.value = ''
  const code = label.value
  try {
    await navigator.clipboard.writeText(code)
    emit('notify', 'Copied ' + code)
  } catch {
    feedback.value = 'Copy unavailable. Select the code to copy it manually.'
  }
}
function favoriteCode() {
  toggleSaved(id.value)
  emit(
    'notify',
    favorite.value
      ? 'Saved ' + label.value + ' to world map'
      : 'Removed ' + label.value + ' from saved areas',
  )
}
</script>
<template>
  <section class="selection" aria-live="polite">
    <div class="top">
      <h2 v-if="!active">{{ name }}</h2>
      <span v-if="active" class="plate">{{ label }}</span>
      <IconButton v-if="active" label="Copy code" @click="copyCode">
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
      </IconButton>
      <IconButton
        v-if="active && !shape?.prefix"
        :aria-pressed="favorite"
        :label="favorite ? 'Remove saved area' : 'Save area'"
        @click="favoriteCode"
      >
        <StarFilled v-if="favorite" /><StarEmpty v-else />
      </IconButton>
      <IconButton ref="close" class="dismiss" label="Clear selected area" @click="$emit('clear')">
        <Close />
      </IconButton>
    </div>
    <p v-if="feedback" role="status">{{ feedback }}</p>
    <small v-if="stateNames">{{ stateNames }}</small>
    <h2 v-if="active">{{ name }}</h2>
    <p v-if="country === 'ua' && active === 'KK'">Older KK plates may refer to Crimea.</p>
    <p v-if="shape && entries[0]?.kind === 'historical' && coverage !== 'historical'">
      Historical series
    </p>
    <p v-if="country === 'gu' && shape?.city">
      The outline covers {{ shape.city }}. Each community has its own prefix.
    </p>
    <p v-else-if="shape?.city && !marker">
      The outline shows the city. Individual district borders aren’t shown.
    </p>
    <p v-else-if="shape?.related && country === 'hr'">
      The 2008 schedule listed ŽU here. The current assignment is unconfirmed.
    </p>
    <p v-else-if="shape?.related && country === 'gh'">
      This code belonged to the larger region before the split. Local issuance is unconfirmed.
    </p>
    <p v-else-if="shape?.related">
      Related codes are listed below. Their issuing area may differ from this boundary.
    </p>
    <p v-else-if="shape?.noPassengerSeries">No general passenger plates are documented here.</p>
    <p v-else-if="!entries.length">No verified registration code for this boundary.</p>
    <p v-else-if="country === 'n' && entries[0]?.kind === 'special'">
      Nationwide series · No local issuing area
    </p>
    <p v-else-if="entries[0]?.kind === 'reference'">
      {{
        country === 'f'
          ? 'Not a verified department code for this plate system.'
          : 'Reference only · Excluded from registration totals'
      }}
    </p>
    <p v-else-if="coverage === 'historical'">Historical series · No current boundary</p>
    <p v-else-if="entries[0]?.contextState">
      State authority · {{ states[entries[0].contextState] }}
      <template v-if="!mapUnavailable"> highlighted for context</template>
    </p>
    <p v-else-if="coverage === 'special'">Special series · No local assignment</p>
    <p v-else-if="mapUnavailable && !shape">Map unavailable · Plate details are still available</p>
    <p v-else-if="coverage === 'parent'">Region only · No verified local position</p>
    <p v-else-if="!shape">List only · No verified location</p>
    <p v-else-if="country === 'cn' && active === '沪R' && marker">
      {{ shared.length > 1 ? 'Islands · ' + sharedNames : 'Island · ' + shape?.name }}
    </p>
    <p v-else-if="marker && country === 'lar' && ['11', '37', '45', '55'].includes(active)">
      Area reference · {{ shape?.name }} · Issuing office unconfirmed
    </p>
    <p v-else-if="shared.length > 1">
      {{ shared.length }} {{ marker ? 'town markers' : 'areas' }}
      <template v-if="sharedNames"> · {{ sharedNames }}</template>
    </p>
    <p v-else-if="marker && country === 'cn' && entries[0]?.alias">
      Administrative seat · {{ entries[0].alias }}
    </p>
    <p v-else-if="marker && country === 'ma'">District marker · {{ shape.name }}</p>
    <p v-else-if="marker && country === 's'">Historical seat · {{ shape.name }}</p>
    <p v-else-if="marker && country === 'bru'">Older registration series only</p>
    <p v-else-if="marker && country === 'al'">Former district seat · {{ shape.name }}</p>
    <p v-else-if="marker && country === 'uk' && active === 'HW'">Reserved for island residents</p>
    <p v-else-if="marker && country === 'mgl' && active === 'БН'">District marker · Ulaanbaatar</p>
    <p v-else-if="marker && country === 'ind' && active.startsWith('DL-')">
      Locality · {{ shape.name }}
    </p>
    <p v-else-if="marker">
      {{ country === 'ci' ? 'Historical registration town' : 'Town marker' }}
      <template v-if="shape.name && shape.name !== name"> · {{ shape.name }}</template>
    </p>
    <p v-else-if="shape.primary && active !== shape.primary">
      Alternative code{{ entries[0]?.alias ? ' · ' + entries[0].alias : '' }} · Primary
      {{ shape.primary }}
    </p>
    <details
      v-if="alternatives.length"
      :open="wide || cityOverview || !!shape?.related || !!entries[0]?.successors"
    >
      <summary>{{ choicesTitle }}</summary>
      <div class="choices">
        <button v-for="other in alternatives" :key="other" @click="$emit('select', other)">
          {{ other }}
        </button>
      </div>
    </details>
    <RouterLink
      v-if="exampleCount"
      class="details-link example-link"
      :to="{
        name: 'detail',
        params: { code: country },
        query: { area: active, continent: $route.query.continent },
        hash: '#plate-examples',
      }"
      >{{ exampleCount === 1 ? 'View plate example' : `View ${exampleCount} examples` }}</RouterLink
    >
    <RouterLink
      class="details-link"
      :to="{
        name: 'detail',
        params: { code: country },
        query: {
          area: active && !shape?.prefix ? active : undefined,
          continent: $route.query.continent,
        },
      }"
      >{{ exampleCount ? 'Plate details' : 'View plate details' }}
      <span aria-hidden="true">→</span></RouterLink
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
.top button {
  flex: none;
}
button[aria-pressed='true'] {
  color: var(--atlas-favorite);
}
.dismiss {
  margin-left: auto;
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
  cursor: pointer;
  border-radius: var(--atlas-radius-control);
  min-height: 2rem;
  padding: 0.25rem 0.55rem;
  border: 1px solid var(--line);
  font-size: 0.83rem;
  font-weight: 500;
}
.choices button:hover {
  background: var(--atlas-control-hover);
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
.example-link {
  margin-right: 1rem;
  text-decoration: underline;
  text-underline-offset: 0.24em;
  text-decoration-color: var(--tone);
}
@media (max-width: 850px) {
  .selection {
    max-height: none;
    overflow: visible;
  }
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
