<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ChevronDown from '@/assets/icons/ChevronDown.vue'
import Close from '@/assets/icons/Close.vue'
import IconButton from '@/components/shared/IconButton.vue'
import type { ICountryDetailCode } from '@/models/country.model'
import { useDetailsStore } from '@/stores/details'
import { northernIrelandFormat } from '@/utils/geographicSearch'
import { northernIrelandPlate, standardPlate, type RegionalPlates } from '@/utils/standardPlate'
import PlateIllustration from './PlateIllustration.vue'

const props = defineProps<{
  country: string
  area?: ICountryDetailCode
  illustrations?: RegionalPlates
  format: string
  flag: string
}>()
const store = useDetailsStore()
const northernIreland = computed(() => store.nation === 'Northern Ireland')
const plate = computed(() => {
  if (northernIreland.value) return northernIrelandPlate

  // show a tag from the selected nation instead of the default English office
  const area = store.nation ? store.mappedDetails[0] : props.area
  return standardPlate(props.country, area, props.illustrations)
})
const matchesArea = computed(
  () => props.area && !props.area.kind && props.area.code === plate.value.area,
)
const caption = computed(() => {
  const label = plate.value.label.replace(/\s+\([^()]+\)$/, '').replace(/(Front|Rear) plate$/, '$1')
  const compact = props.country === 'ang' ? label.replace(/ (Province|Municipality)$/, '') : label
  const [place, detail] = compact.split(' · ')
  if (store.nation)
    return {
      title: store.nation + ' plate',
      text: northernIreland.value ? 'Rear' : place + ' · Rear',
    }
  if (matchesArea.value) {
    if (props.illustrations) return { title: place + ' plate', text: detail ?? 'Passenger' }
    const side = props.country === 'uk' || props.country === 'd' ? 'Rear' : undefined
    return { title: place + ' plate', text: detail ?? side ?? 'Code ' + plate.value.area }
  }
  if (props.area) {
    const selected = props.area.kind ? props.area.code : props.area.name.split(' (')[0]
    return {
      title: plate.value.area ? place + ' shown' : 'Standard plate',
      text: 'No illustration for ' + selected,
    }
  }
  return { title: 'Standard plate', text: compact === 'National series' ? 'Nationwide' : compact }
})
const short = computed(() => plate.value.shape === 'short' || plate.value.shape === 'square')

const breakpoint = window.matchMedia('(max-width: 760px)')
const mobile = ref(breakpoint.matches)
const expanded = ref(false)
const panel = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()

function changeLayout() {
  if (panel.value instanceof HTMLDialogElement) panel.value.close()
  mobile.value = breakpoint.matches
}

breakpoint.addEventListener('change', changeLayout)
onBeforeUnmount(() => breakpoint.removeEventListener('change', changeLayout))

// rotation replaces the panel element while keeping the example expanded
watch(
  panel,
  (element, previous) => {
    if (element instanceof HTMLDialogElement) element.showModal()
    else if (element && previous instanceof HTMLDialogElement) {
      trigger.value?.focus({ preventScroll: true })
      element.parentElement?.scrollIntoView({ block: 'center' })
    }
  },
  { flush: 'post' },
)

function close() {
  if (!expanded.value) return
  if (panel.value instanceof HTMLDialogElement) panel.value.close()
  expanded.value = false
  trigger.value?.focus({ preventScroll: true })
}

function showGallery() {
  close()
  const gallery = document.getElementById('plate-examples')
  gallery?.focus({ preventScroll: true })
  gallery?.scrollIntoView()
}
</script>

<template>
  <div class="plate-example" @keydown.esc="close">
    <button
      ref="trigger"
      class="plate-toggle"
      type="button"
      :aria-expanded="expanded"
      :aria-haspopup="mobile ? 'dialog' : undefined"
      @click="expanded = !expanded"
    >
      <span class="thumbnail" :class="{ short, long: !plate.shape }">
        <PlateIllustration :plate="plate" :country="country" :flag="flag" :expanded="false" />
      </span>
      <span class="caption" aria-live="polite" aria-atomic="true">
        <strong>{{ caption.title }}</strong>
        <span>{{ caption.text }}</span>
      </span>
      <span class="action">{{ expanded ? 'Hide details' : 'View details' }}</span>
      <ChevronDown aria-hidden="true" />
    </button>
    <component
      :is="mobile ? 'dialog' : 'section'"
      v-if="expanded"
      ref="panel"
      class="plate-details"
      aria-label="Standard plate details"
      @cancel.prevent="close"
      @click.self="mobile && close()"
    >
      <div class="detail-body">
        <header>
          <h2>{{ caption.title }}</h2>
          <IconButton label="Close plate details" @click="close"><Close /></IconButton>
        </header>
        <div class="artwork" :class="{ short }">
          <PlateIllustration :plate="plate" :country="country" :flag="flag" expanded />
        </div>
        <div class="description">
          <p class="identification">
            <template v-if="plate.pattern">{{ plate.area }} · </template>
            {{ plate.label }} <span>· Illustration</span>
          </p>
          <p v-if="area && !matchesArea" class="fallback">
            No matching illustration for <bdi>{{ area.name }}</bdi
            >.
          </p>
          <p v-if="format">
            {{ northernIreland ? northernIrelandFormat : (plate.format ?? format) }}
          </p>
          <button
            v-if="mobile && store.exampleImages.length"
            class="gallery"
            type="button"
            @click="showGallery"
          >
            View plate examples ↓
          </button>
        </div>
      </div>
    </component>
  </div>
</template>

<style scoped>
.plate-example {
  container-type: inline-size;
  grid-column: 1/-1;
  min-width: 0;
  background: color-mix(in oklab, var(--tone) 8%, var(--surface));
  border: 1px solid color-mix(in oklab, var(--tone) 26%, var(--line));
  border-radius: var(--atlas-radius-control);
}
.plate-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  text-align: left;
  min-height: 3.75rem;
  padding: 0.55rem 0.85rem;
  gap: 0.95rem;
  font-size: var(--atlas-text-md);
  cursor: pointer;
  border-radius: inherit;
}
.plate-toggle:focus-visible,
.gallery:focus-visible {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}
.thumbnail {
  display: grid;
  place-items: center;
  width: min(6.5rem, 38%);
  flex: none;
}
.thumbnail.long {
  /* reserve space for the label and chevron on narrow screens */
  width: min(40%, 160px);
}
.thumbnail.short :deep(svg) {
  max-width: 5rem;
}
.caption {
  display: grid;
  min-width: 0;
  flex: 1;
  gap: 0.08rem;
  color: var(--muted);
  font-size: 0.8125rem;
  line-height: 1.45;
}
.caption span {
  overflow-wrap: anywhere;
}
.caption strong {
  overflow-wrap: anywhere;
  font-size: 0.9rem;
  color: var(--text);
  font-weight: 520;
}
.plate-toggle > svg {
  margin: 0;
  color: var(--muted);
  flex: none;
}
.plate-toggle[aria-expanded='true'] > svg {
  transform: rotate(180deg);
}
.action {
  color: var(--muted);
}
@media (hover: hover) {
  .plate-toggle:hover {
    background: var(--atlas-control-hover);
  }
  .plate-toggle:hover .action,
  .plate-toggle:hover > svg {
    color: var(--text);
  }
  .gallery:hover {
    text-decoration-color: currentColor;
  }
}
.detail-body {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 1.75rem;
  align-items: center;
  padding: 1.5rem;
  border-top: 1px solid var(--line);
}
header {
  display: none;
}
.artwork {
  width: 100%;
  max-width: 32.5rem;
  margin: auto;
}
.artwork.short {
  max-width: 20rem;
}
.description {
  color: var(--muted);
  line-height: 1.5;
  font-size: 0.9rem;
  overflow-wrap: anywhere;
}
.fallback {
  margin-bottom: 0.5rem;
}
.identification {
  color: var(--text);
  font-weight: 500;
  margin-bottom: 0.3rem;
}
.identification span {
  white-space: nowrap;
  color: var(--muted);
  font-weight: 400;
  font-size: var(--atlas-text-md);
}
.gallery {
  min-height: var(--atlas-touch-target);
  color: var(--text);
  text-decoration: underline;
  text-decoration-color: var(--tone);
  text-underline-offset: 0.25em;
  cursor: pointer;
}
@container (max-width: 14rem) {
  .plate-toggle {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .thumbnail,
  .thumbnail.long {
    width: min(100%, 160px);
  }
  .caption {
    grid-column: 1;
  }
  .plate-toggle > svg {
    grid-column: 2;
    grid-row: 1 / 3;
  }
}

@media (max-width: 760px) {
  .plate-toggle {
    gap: min(0.7rem, 2.5vw);
    padding: 0.5rem min(0.65rem, 3vw);
  }
  .action {
    display: none;
  }
  .caption strong {
    font-size: var(--atlas-text-md);
  }
  :global(html:has(dialog.plate-details[open])) {
    overflow: hidden;
  }
  dialog {
    position: fixed;
    margin: auto auto 0;
    width: 100%;
    max-width: 100%;
    max-height: 90dvh;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: none contain;
    color: var(--text);
    background: var(--atlas-dialog-bg);
    border-radius: 1rem 1rem 0 0;
    box-shadow: var(--atlas-dialog-shadow);
  }
  dialog::backdrop {
    background: var(--atlas-backdrop);
  }
  .detail-body {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    padding: 0.6rem 1.1rem calc(1.25rem + env(safe-area-inset-bottom));
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-right: -0.5rem;
  }
  h2 {
    overflow-wrap: anywhere;
    font-size: 1.05rem;
    font-weight: 520;
  }
}
</style>
