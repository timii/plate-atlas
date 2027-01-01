<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useMoreCountries } from '@/composables/useMoreCountries'
import { getToneStyle } from '@/constants/continentTone'
import { pickMirroredAssetUrl } from '@/utils/assetUrl'
import { resultsFor, remember, hitId, type Hit } from './lookup'
import LookupStatus from './LookupStatus.vue'
import CodeChip from '@/components/shared/CodeChip.vue'
const props = defineProps<{ query: string; continent: string }>()
defineEmits<{ open: [hit: Hit]; widen: [] }>()
const limits = ref<Record<string, number>>({})
const groups = computed(() =>
  resultsFor(props.query)
    .map((group) =>
      props.continent
        ? { ...group, rows: group.rows.filter((hit) => hit.country.continent === props.continent) }
        : group,
    )
    .filter((g) => g.rows.length),
)
const count = computed(() => groups.value.reduce((sum, group) => sum + group.rows.length, 0))
watch([() => props.query, () => props.continent], () => {
  limits.value = {}
})
function limit(title: string) {
  return (
    limits.value[title] ??
    (title === 'Saved areas' ? 4 : title === 'Areas' ? 24 : props.query ? 16 : 40)
  )
}

const vMoreCountries = useMoreCountries((title) => {
  if (!props.query && title === 'Countries and territories') limits.value[title] = limit(title) + 40
})

async function showMore(title: string, event: MouseEvent) {
  const section = (event.currentTarget as HTMLButtonElement).parentElement
  const previous = limit(title)
  limits.value[title] = previous + 40
  await nextTick()
  section?.querySelectorAll<HTMLButtonElement>('.hit')[previous]?.focus()
}
</script>
<template>
  <LookupStatus
    :query="query"
    :count="count"
    :hint="
      continent
        ? 'No matching country or area in ' + continent + '.'
        : 'Try a country, region or plate code.'
    "
    :widen="continent ? 'Search worldwide' : undefined"
    @widen="$emit('widen')"
  />
  <div v-if="count" :key="continent + query" class="matches">
    <section v-for="group in groups" :key="group.title">
      <div class="group-title">
        <h3>
          {{ group.title }} <span>{{ group.rows.length }}</span>
        </h3>
        <button
          v-if="group.title === 'Recent' && !continent"
          class="clear-recent"
          @click="remember()"
        >
          Clear recent
        </button>
      </div>
      <button
        v-for="hit in group.rows.slice(0, limit(group.title))"
        :key="hitId(hit)"
        class="hit"
        :style="getToneStyle(hit.country.continent)"
        @click="$emit('open', hit)"
      >
        <img
          v-if="hit.country.flagThumbLocal"
          :src="pickMirroredAssetUrl(hit.country.flagThumbLocal)"
          loading="lazy"
          alt=""
        />
        <span
          >{{ hit.name }}<small v-if="hit.area">{{ hit.country.country }}</small></span
        >
        <CodeChip
          :text="hit.code"
          accented
          :multiline="hit.code.length > 4"
          :class="{ 'long-code': hit.code.length > 4 }"
        />
      </button>
      <button
        v-if="group.rows.length > limit(group.title)"
        v-more-countries
        :data-group="group.title"
        class="more"
        @click="showMore(group.title, $event)"
      >
        Show more {{ group.title.toLowerCase() }}
      </button>
    </section>
  </div>
</template>
<style scoped>
.matches {
  min-height: 8rem;
  overflow-y: auto;
  scrollbar-width: thin;
  margin-inline: -0.35rem;
  flex: 1;
}
.group-title,
.hit {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  justify-content: space-between;
  padding: 0.5rem 0.4rem;
}
.group-title {
  color: var(--muted);
  font-size: 0.8rem;
}
h3 {
  font-weight: 500;
}
h3 span {
  color: var(--atlas-muted-action);
  margin-left: 0.3rem;
}
button {
  cursor: pointer;
  min-height: var(--atlas-touch-target);
  scroll-margin-top: 3rem;
}
.hit {
  width: 100%;
  text-align: left;
  border-bottom: 1px solid var(--atlas-panel-divider-subtle);
}
.hit > span:first-of-type {
  flex: 1;
}
.long-code {
  --code-chip-width: 7rem;
  flex: none;
}
.hit img {
  width: 1.55rem;
  max-height: 1.3rem;
  object-fit: contain;
}
.hit small {
  display: block;
  color: var(--muted);
  font-size: 0.81rem;
}
.hit:hover,
.more:hover {
  background: var(--atlas-control-hover);
}
button:focus-visible {
  outline-offset: -2px;
}
.more,
.clear-recent {
  color: var(--text);
  text-decoration: underline;
  text-underline-offset: 0.2rem;
}
.more {
  width: 100%;
}
@media (max-width: 850px) {
  .matches {
    flex: none;
    min-height: 0;
    overflow: visible;
  }
  .hit {
    min-height: 3rem;
  }
}
</style>
