<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import Close from '@/assets/icons/Close.vue'
import { countries, lastUpdate } from '@/data/current-license-plates.json'
import { useAppUpdatesStore } from '@/stores/appUpdates'
import AppUpdate from './AppUpdate.vue'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const updates = useAppUpdatesStore()
const version = __APP_VERSION__
const buildTime = new Date(__BUILD_TIME__).toLocaleString(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})
// an update can reload directly on the map before the overview initializes its store
const lastUpdatedLabel = new Date(lastUpdate).toLocaleDateString(undefined, {
  dateStyle: 'long',
  timeZone: 'UTC',
})

const panelRef = ref<HTMLElement | null>(null)
const closeButtonRef = ref<HTMLButtonElement | null>(null)
const previouslyFocusedElement = ref<HTMLElement | null>(null)
const creatorUrl = 'https://github.com/timii'
const repositoryUrl = 'https://github.com/timii/plate-atlas'
const licenseUrl = `${repositoryUrl}/blob/main/LICENSE`
const noticeUrl = `${repositoryUrl}/blob/main/NOTICE.md`
const correctionUrl = `${repositoryUrl}/issues/new/choose`
const pullRequestUrl = `${repositoryUrl}/pulls`
const sources = [
  { label: 'Wikimedia Commons', href: 'https://commons.wikimedia.org/' },
  { label: 'Wikipedia', href: 'https://www.wikipedia.org/' },
  { label: 'Plate Shack', href: 'https://www.plateshack.com/' },
  { label: "Olav's Plates", href: 'https://www.olavsplates.com/' },
  { label: 'License Plate Mania', href: 'https://www.licenseplatemania.com/' },
  { label: 'World License Plates', href: 'https://www.worldlicenseplates.com/' },
]
let previousBodyOverflow = ''

function closeDialog() {
  emit('close')
}

// keep keyboard focus inside the dialog while it is open
function trapFocus(event: KeyboardEvent) {
  if (!props.open || !panelRef.value || event.key !== 'Tab') {
    return
  }

  const focusableElements = panelRef.value.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
  )

  if (focusableElements.length === 0) {
    event.preventDefault()
    panelRef.value.focus()
    return
  }

  const firstFocusable = focusableElements[0]
  const lastFocusable = focusableElements[focusableElements.length - 1]
  const activeElement = document.activeElement

  if (event.shiftKey && activeElement === firstFocusable) {
    event.preventDefault()
    lastFocusable.focus()
    return
  }

  if (!event.shiftKey && activeElement === lastFocusable) {
    event.preventDefault()
    firstFocusable.focus()
  }
}

function onDocumentKeydown(event: KeyboardEvent) {
  if (!props.open) {
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    closeDialog()
    return
  }

  trapFocus(event)
}

function onDocumentFocusIn(event: FocusEvent) {
  if (!props.open || !panelRef.value) {
    return
  }

  const target = event.target
  if (target instanceof Node && panelRef.value.contains(target)) {
    return
  }

  closeButtonRef.value?.focus()
}

function addDialogListeners() {
  document.addEventListener('keydown', onDocumentKeydown)
  document.addEventListener('focusin', onDocumentFocusIn)
}

function removeDialogListeners() {
  document.removeEventListener('keydown', onDocumentKeydown)
  document.removeEventListener('focusin', onDocumentFocusIn)
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      // restore focus to the triggering action after the dialog closes
      previouslyFocusedElement.value =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      previousBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      addDialogListeners()

      await nextTick()
      closeButtonRef.value?.focus()
      return
    }

    document.body.style.overflow = previousBodyOverflow
    removeDialogListeners()

    await nextTick()
    previouslyFocusedElement.value?.focus()
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = previousBodyOverflow
  removeDialogListeners()
})
</script>

<template>
  <Teleport to="body">
    <Transition name="about-dialog">
      <div v-if="props.open" class="about-overlay" @click.self="closeDialog">
        <section
          id="about-dialog-panel"
          ref="panelRef"
          class="about-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-dialog-title"
          tabindex="-1"
        >
          <header class="about-head">
            <div class="about-title-block">
              <h2 id="about-dialog-title" class="about-title">About Plate Atlas</h2>
              <p class="about-subtitle">Version {{ version }} · Built {{ buildTime }}</p>
            </div>
            <button
              ref="closeButtonRef"
              type="button"
              class="close-button"
              aria-label="Close the about dialog"
              @click="closeDialog"
            >
              <Close class="close-icon" />
            </button>
          </header>

          <AppUpdate v-if="updates.supported" />

          <dl class="meta-list">
            <div class="meta-item">
              <dt>Plate data updated</dt>
              <dd>{{ lastUpdatedLabel }}</dd>
            </div>

            <div class="meta-item">
              <dt>Created by</dt>
              <dd>
                <a :href="creatorUrl" class="inline-link" target="_blank" rel="noreferrer">timii</a>
              </dd>
            </div>

            <div class="meta-item">
              <dt>Code license</dt>
              <dd>
                <a :href="licenseUrl" class="inline-link" target="_blank" rel="noreferrer">MIT</a>
              </dd>
            </div>
          </dl>

          <section class="about-section">
            <h3>Sources</h3>
            <p class="section-copy">
              {{ countries.length }} countries and territories. Illustrations simplify plate designs.
              A country example may show a different region from your selection.
              Images and reference data remain subject to their original source terms.
              <a :href="noticeUrl" class="inline-link" target="_blank" rel="noreferrer">
                View asset notice
              </a>
            </p>
            <div class="source-links">
              <a
                v-for="source in sources"
                :key="source.label"
                :href="source.href"
                class="inline-link"
                target="_blank"
                rel="noreferrer"
              >
                {{ source.label }}
              </a>
            </div>
          </section>

          <section class="about-section">
            <h3>Contributing</h3>
            <p class="section-copy">
              Use GitHub issues for corrections or open a pull request when you want to improve the
              data.
            </p>
            <div class="action-links">
              <a :href="correctionUrl" class="action-link" target="_blank" rel="noreferrer">
                Report a correction
              </a>
              <a :href="pullRequestUrl" class="action-link" target="_blank" rel="noreferrer">
                Open a pull request
              </a>
            </div>
          </section>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.about-overlay {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: grid;
  place-items: center;
  padding: var(--atlas-spacing-md);
  background: var(--atlas-backdrop);
}

.about-panel {
  container-type: inline-size;
  grid-template-columns: minmax(0, 1fr);
  overflow-wrap: anywhere;
  width: min(42rem, calc(100vw - 2rem));
  max-height: calc(100dvh - 2 * var(--atlas-spacing-md));
  overflow-y: auto;
  padding: var(--atlas-spacing-md);
  border: 1px solid color-mix(in oklab, var(--atlas-line) 74%, #0b0810 26%);
  border-radius: var(--atlas-radius-panel);
  background: var(--atlas-dialog-bg);
  box-shadow: 0 14px 32px rgba(4, 3, 8, 0.24);
  display: grid;
  gap: var(--atlas-spacing-md);
}

.about-head {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: var(--atlas-spacing-sm);
  padding-bottom: calc(var(--atlas-spacing-xs) + 0.08rem);
  border-bottom: 1px solid color-mix(in oklab, var(--atlas-line) 60%, transparent);
}

.about-title-block {
  min-width: 0;
  display: grid;
  gap: 0.22rem;
}

.about-title {
  margin: 0;
  font-size: clamp(1rem, 0.96rem + 0.24vw, 1.12rem);
  font-weight: 540;
  line-height: 1.2;
  color: var(--atlas-text);
}

.about-subtitle {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.45;
  color: color-mix(in oklab, var(--atlas-text) 76%, var(--atlas-muted));
}

.close-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  margin: -0.12rem -0.12rem 0 0;
  border: none;
  border-radius: var(--atlas-radius-option);
  background: transparent;
  color: color-mix(in oklab, var(--atlas-text) 66%, var(--atlas-muted));
  cursor: pointer;
  transition:
    background-color 160ms ease,
    color 160ms ease;
  flex-shrink: 0;
}

.close-icon {
  width: 0.92rem;
  height: 0.92rem;
  flex: 0 0 auto;
}

@media (hover: hover) and (pointer: fine) {
  .close-button:hover {
    background: var(--atlas-control-hover);
    color: var(--atlas-text);
  }
}

.close-button:focus-visible {
  outline: 2px solid color-mix(in oklab, var(--atlas-page-tone, #6f87d9) 64%, var(--atlas-line));
  outline-offset: 3px;
  color: var(--atlas-text);
}

@media (hover: none), (pointer: coarse) {
  .close-button {
    width: min(var(--atlas-touch-target), 18vw);
    height: min(var(--atlas-touch-target), 18vw);
    margin: -0.16rem -0.16rem 0 0;
  }
}

.meta-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--atlas-spacing-sm);
}

.meta-item {
  display: grid;
  gap: 0.3rem;
  padding: calc(var(--atlas-spacing-sm) - 0.04rem);
  border: 1px solid color-mix(in oklab, var(--atlas-line) 56%, transparent);
  border-radius: var(--atlas-radius-control);
  background: color-mix(in oklab, var(--atlas-surface) 80%, transparent);
}

.meta-item dt {
  color: color-mix(in oklab, var(--atlas-text) 66%, var(--atlas-muted));
  font-size: 0.8rem;
  font-weight: 500;
  line-height: 1.3;
}

.meta-item dd {
  margin: 0;
  color: var(--atlas-text);
  font-size: 0.94rem;
  line-height: 1.4;
  font-weight: 500;
}

.about-section {
  display: grid;
  gap: var(--atlas-spacing-sm);
  padding-top: var(--atlas-spacing-md);
  border-top: 1px solid color-mix(in oklab, var(--atlas-line) 60%, transparent);
}

.about-section h3 {
  margin: 0;
  font-size: 0.88rem;
  font-weight: 540;
  line-height: 1.3;
  color: color-mix(in oklab, var(--atlas-text) 92%, var(--atlas-muted));
}

.section-copy {
  margin: 0;
  font-size: 0.94rem;
  line-height: 1.55;
  color: color-mix(in oklab, var(--atlas-text) 88%, var(--atlas-muted));
}

.source-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem var(--atlas-spacing-sm);
}

.inline-link {
  color: color-mix(in oklab, var(--atlas-text) 90%, #ffffff 10%);
  text-decoration: none;
  border-bottom: 1px solid color-mix(in oklab, var(--atlas-line) 72%, #ffffff 8%);
  transition:
    color 160ms ease,
    border-color 160ms ease;
}

.inline-link:hover {
  color: var(--atlas-text);
  border-color: color-mix(in oklab, var(--atlas-text) 40%, var(--atlas-line));
}

.action-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem var(--atlas-spacing-sm);
}

.action-link {
  display: inline-flex;
  align-items: center;
  min-height: 1.9rem;
  padding: 0.14rem 0;
  color: color-mix(in oklab, var(--atlas-text) 90%, #ffffff 10%);
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.35;
  text-decoration: none;
  border-bottom: 1px solid color-mix(in oklab, var(--atlas-line) 72%, #ffffff 8%);
  transition:
    color 160ms ease,
    border-color 160ms ease;
}

.action-link:hover {
  color: var(--atlas-text);
  border-color: color-mix(in oklab, var(--atlas-text) 40%, var(--atlas-line));
}

.action-link:focus-visible,
.inline-link:focus-visible {
  outline: 2px solid color-mix(in oklab, var(--atlas-page-tone, #6f87d9) 64%, var(--atlas-line));
  outline-offset: 3px;
  border-radius: var(--atlas-radius-option);
}

.about-dialog-enter-active,
.about-dialog-leave-active {
  transition: opacity 180ms ease;
}

.about-dialog-enter-active .about-panel,
.about-dialog-leave-active .about-panel {
  transition:
    transform 180ms ease,
    opacity 180ms ease;
}

.about-dialog-enter-from,
.about-dialog-leave-to {
  opacity: 0;
}

.about-dialog-enter-from .about-panel,
.about-dialog-leave-to .about-panel {
  opacity: 0;
  transform: translateY(10px);
}

@media (max-width: 640px) {
  .about-overlay {
    align-items: end;
    padding: var(--atlas-spacing-sm) var(--atlas-spacing-sm)
      calc(var(--atlas-spacing-sm) + env(safe-area-inset-bottom, 0px));
  }

  .about-panel {
    width: min(100%, 34rem);
    max-height: calc(
      100dvh - var(--atlas-spacing-sm) - var(--atlas-spacing-sm) - env(safe-area-inset-bottom, 0px)
    );
    overflow-y: auto;
    padding: calc(var(--atlas-spacing-sm) + 0.1rem);
    gap: calc(var(--atlas-spacing-sm) + 0.08rem);
    border-radius: 0.68rem 0.68rem 0.56rem 0.56rem;
  }

  .about-head {
    padding-bottom: var(--atlas-spacing-sm);
  }

  .about-subtitle {
    color: var(--atlas-muted);
  }

  .meta-list {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .about-section {
    padding-top: calc(var(--atlas-spacing-sm) + 0.08rem);
  }

  .meta-list + .about-section {
    padding-top: calc(var(--atlas-spacing-sm) - 0.04rem);
  }

  .meta-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--atlas-spacing-xs) 0;
    border: none;
    border-radius: 0;
    background: transparent;
  }

  .meta-item dt {
    font-weight: 400;
    color: var(--atlas-muted);
    font-size: 0.9rem;
  }

  .meta-item dd {
    text-align: right;
  }

  .action-links {
    gap: 0.45rem var(--atlas-spacing-sm);
  }

  .action-link {
    min-height: var(--atlas-touch-target);
    padding: 0.14rem 0;
  }
}

@container (width < 10rem) {
  .meta-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .meta-item dd {
    text-align: left;
  }
}
</style>
