<script setup lang="ts">
import EmptyState from '@/components/shared/EmptyState.vue'
import MapIcon from '@/assets/icons/MapIcon.vue'
import CodeChip from '@/components/shared/CodeChip.vue'
import type { ICountryDetailExampleImage } from '@/models/country.model'
import { getCachedDetailImageObjectUrl } from '@/pwa/offlineDetailImages'
import { useDetailsStore } from '@/stores/details'
import { photoSizes, pickMirroredAssetUrl, thumbnailUrl } from '@/utils/assetUrl'
import { storeToRefs } from 'pinia'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

type ExampleImage = ICountryDetailExampleImage

type PreviewImage = {
  failureKey: string
  placeholder: string
  localPath: string
  src: string
  title: string
}

defineProps<{
  hasCodes: boolean
}>()
const emit = defineEmits<{ showOnMap: [linkId: string] }>()
const previewTitleId = 'detail-example-preview-title'

function rememberMapLink(event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  if (event.currentTarget instanceof HTMLElement) emit('showOnMap', event.currentTarget.id)
}

const detailsStore = useDetailsStore()
const { exampleImages } = storeToRefs(detailsStore)
const areaNames = computed(
  () => new Map(detailsStore.details.map((area) => [area.code, area.name])),
)

const previewImage = ref<PreviewImage | null>(null)
const zoomed = ref(false)
const previewLoaded = ref(false)
const previewPanelRef = ref<HTMLElement | null>(null)
const previewCloseRef = ref<HTMLButtonElement | null>(null)
const previouslyFocusedEl = ref<HTMLElement | null>(null)
const failedPreviewKeys = ref<Record<string, true>>({})
const failedThumbnailKeys = ref<Record<string, true>>({})
const previewObjectUrls = ref<Record<string, string>>({})
const thumbnailObjectUrls = ref<Record<string, string>>({})
// restore the page scroll state after the preview modal closes
let previousBodyOverflow = ''

function imageTitle(imageObj: ExampleImage): string {
  return imageObj.title || 'Plate sample'
}

function imageKey(imageObj: ExampleImage, variant: 'preview' | 'thumb'): string {
  return `${variant}:${imageObj.url}`
}

function thumbnailSrc(imageObj: ExampleImage): string {
  const cachedSrc = thumbnailObjectUrls.value[imageKey(imageObj, 'thumb')]
  if (cachedSrc) {
    return cachedSrc
  }

  return thumbnailUrl(imageObj.thumbLocal)
}

function previewSource(imageObj: ExampleImage): PreviewImage {
  const localPath = imageObj.fullSizeLocal ?? imageObj.thumbLocal ?? ''

  return {
    failureKey: imageKey(imageObj, 'preview'),
    placeholder: hasThumbnailSource(imageObj) ? thumbnailSrc(imageObj) : '',
    localPath,
    src: previewObjectUrls.value[imageKey(imageObj, 'preview')] ?? pickMirroredAssetUrl(localPath),
    title: imageTitle(imageObj),
  }
}

// keep detail cards local-only so broken mirrors fall back to the inline placeholder
function hasThumbnailSource(imageObj: ExampleImage): boolean {
  return Boolean(imageObj.thumbLocal) && !failedThumbnailKeys.value[imageKey(imageObj, 'thumb')]
}

function hasPreviewSource(imageObj: PreviewImage): boolean {
  // keep preview overlays local-only so missing mirrors open the modal fallback instead
  return Boolean(imageObj.src) && !failedPreviewKeys.value[imageObj.failureKey]
}

function markFailedImage(
  failedKeys: typeof failedPreviewKeys | typeof failedThumbnailKeys,
  key: string,
) {
  if (failedKeys.value[key]) {
    return
  }

  failedKeys.value = {
    ...failedKeys.value,
    [key]: true,
  }
}

function rememberObjectUrl(
  store: typeof previewObjectUrls | typeof thumbnailObjectUrls,
  key: string,
  url: string,
) {
  const previousUrl = store.value[key]
  if (previousUrl && previousUrl !== url) {
    URL.revokeObjectURL(previousUrl)
  }

  store.value = {
    ...store.value,
    [key]: url,
  }
}

async function getCachedImageFallbackUrl(
  store: typeof previewObjectUrls | typeof thumbnailObjectUrls,
  key: string,
  sourceUrl: string,
): Promise<string> {
  if (!sourceUrl || store.value[key]) {
    return ''
  }

  const cachedObjectUrl = await getCachedDetailImageObjectUrl(sourceUrl)

  if (!cachedObjectUrl) {
    return ''
  }

  rememberObjectUrl(store, key, cachedObjectUrl)
  return cachedObjectUrl
}

function revokeObjectUrls(urls: Record<string, string>) {
  Object.values(urls).forEach((url) => {
    URL.revokeObjectURL(url)
  })
}

async function onThumbnailError(imageObj: ExampleImage) {
  if (!imageObj.thumbLocal) {
    return
  }

  const fallbackUrl = await getCachedImageFallbackUrl(
    thumbnailObjectUrls,
    imageKey(imageObj, 'thumb'),
    pickMirroredAssetUrl(imageObj.thumbLocal),
  )

  if (!fallbackUrl) {
    markFailedImage(failedThumbnailKeys, imageKey(imageObj, 'thumb'))
  }
}

async function onPreviewError(failureKey: string) {
  if (!previewImage.value?.localPath) {
    return
  }

  const current = previewImage.value
  const fallbackUrl = await getCachedImageFallbackUrl(
    previewObjectUrls,
    failureKey,
    pickMirroredAssetUrl(previewImage.value.localPath),
  )

  if (current !== previewImage.value) return
  if (fallbackUrl) {
    previewImage.value = {
      ...previewImage.value,
      src: fallbackUrl,
    }
    return
  }

  if (current.placeholder && current.placeholder !== current.src) {
    previewImage.value = { ...current, src: current.placeholder }
    return
  }
  markFailedImage(failedPreviewKeys, failureKey)
}

let preloadTimer: number | undefined

function cancelPreload() {
  window.clearTimeout(preloadTimer)
}

function preloadPreview(image: ExampleImage, event: PointerEvent) {
  cancelPreload()
  if (event.pointerType !== 'mouse' || !navigator.onLine) return

  const path = image.fullSizeLocal ?? image.thumbLocal
  if (!path || !photoSizes[path]?.[1] || photoSizes[path][0] > 512 * 1024) return
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string }
  }
  if (connection?.saveData || (connection?.effectiveType && connection.effectiveType !== '4g')) return

  // wait for a deliberate hover and let visible images take network priority
  preloadTimer = window.setTimeout(() => {
    const preview = new Image()
    preview.fetchPriority = 'low'
    preview.src = pickMirroredAssetUrl(path)
  }, 200)
}

function openPreview(imageObj: ExampleImage, event: MouseEvent) {
  cancelPreload()
  // touch browsers can activate the thumbnail without focusing it
  previouslyFocusedEl.value =
    event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  zoomed.value = false
  previewLoaded.value = false
  previewImage.value = previewSource(imageObj)
}

function closePreview() {
  previewImage.value = null
}

function countLabel(count: number): string {
  return count === 1 ? '1 example' : `${count} examples`
}

function formatCategoryHeading(category: string): string {
  const normalized = category.trim()
  const hasUppercase = /[A-Z]/.test(normalized)
  const hasLowercase = /[a-z]/.test(normalized)

  if (!hasUppercase || hasLowercase) {
    return normalized
  }

  const lowered = normalized.toLocaleLowerCase()

  return `${lowered.charAt(0).toLocaleUpperCase()}${lowered.slice(1)}`
}

function onPreviewKeydown(event: KeyboardEvent) {
  if (!previewImage.value) {
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    closePreview()
    return
  }

  if (event.key !== 'Tab' || !previewPanelRef.value) {
    return
  }

  // keep tab focus inside the preview dialog
  const focusableElements = previewPanelRef.value.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )

  if (focusableElements.length === 0) {
    event.preventDefault()
    previewPanelRef.value.focus()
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

function onPreviewFocusIn(event: FocusEvent) {
  if (!previewImage.value || !previewPanelRef.value) {
    return
  }

  const target = event.target
  if (target instanceof Node && previewPanelRef.value.contains(target)) {
    return
  }

  // move focus back if something outside the dialog gets it
  previewCloseRef.value?.focus()
}

function addPreviewListeners() {
  document.addEventListener('keydown', onPreviewKeydown)
  document.addEventListener('focusin', onPreviewFocusIn)
}

function removePreviewListeners() {
  document.removeEventListener('keydown', onPreviewKeydown)
  document.removeEventListener('focusin', onPreviewFocusIn)
}

// keep the preview modal lifecycle in one place for scroll lock and focus handoff
watch(
  () => !!previewImage.value,
  async (value) => {
    if (value) {
      previousBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      addPreviewListeners()

      await nextTick()
      previewCloseRef.value?.focus()
      return
    }

    document.body.style.overflow = previousBodyOverflow
    removePreviewListeners()

    await nextTick()
    previouslyFocusedEl.value?.focus()
  },
)

onBeforeUnmount(() => {
  cancelPreload()
  document.body.style.overflow = previousBodyOverflow
  removePreviewListeners()
  revokeObjectUrls(previewObjectUrls.value)
  revokeObjectUrls(thumbnailObjectUrls.value)
})
</script>

<template>
  <section class="detail-examples" :class="{ mixed: hasCodes }">
    <h2 id="plate-examples" tabindex="-1">Plate examples</h2>

    <template v-if="exampleImages && exampleImages.length > 0">
      <section
        v-for="(imageCategory, groupIndex) in exampleImages"
        :key="imageCategory.category"
        class="group"
      >
        <header class="group-head">
          <h3>{{ formatCategoryHeading(imageCategory.category) }}</h3>
          <p v-if="!hasCodes || imageCategory.images.length > 1" class="group-count">
            {{ countLabel(imageCategory.images.length) }}
          </p>
        </header>

        <div class="samples" :class="{ 'samples--single': imageCategory.images.length === 1 }">
          <figure
            v-for="(imageObj, imageIndex) in imageCategory.images"
            :key="imageObj.url"
            class="sample"
          >
            <button
              type="button"
              class="sample-hit"
              :data-example-area="imageObj.areaCode"
              :aria-label="`Open preview for ${imageTitle(imageObj)}`"
              @pointerenter="preloadPreview(imageObj, $event)"
              @pointerleave="cancelPreload"
              @click="openPreview(imageObj, $event)"
            >
              <div class="plate-wrap">
                <img
                  v-if="hasThumbnailSource(imageObj)"
                  :src="thumbnailSrc(imageObj)"
                  :alt="`Example image for ${imageTitle(imageObj)}`"
                  loading="lazy"
                  @error="onThumbnailError(imageObj)"
                />
                <div v-else class="plate-fallback" aria-hidden="true">
                  <span>Image not cached</span>
                </div>
              </div>
              <span v-if="!hasCodes" class="sample-caption">{{ imageTitle(imageObj) }}</span>
            </button>
            <figcaption v-if="hasCodes">
              <p>{{ imageTitle(imageObj) }}</p>
              <RouterLink
                v-if="imageObj.areaCode && areaNames.has(imageObj.areaCode)"
                :id="`example-map-${groupIndex}-${imageIndex}`"
                class="example-map"
                @click.capture="rememberMapLink"
                :to="{
                  name: 'map',
                  params: { code: $route.params.code },
                  query: { area: imageObj.areaCode, continent: $route.query.continent },
                }"
              >
                <CodeChip
                  :text="imageObj.areaCode"
                  accented
                  :multiline="imageObj.areaCode.length > 6"
                />
                <span>{{ areaNames.get(imageObj.areaCode) }}</span>
                <span class="map-action"><MapIcon /> Show on map</span>
              </RouterLink>
            </figcaption>
          </figure>
        </div>
      </section>
    </template>

    <EmptyState
      v-else
      title="No examples available"
      message="There are currently no preview images for this country or territory"
    />
  </section>

  <div
    v-if="previewImage"
    class="preview-backdrop"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="previewTitleId"
    @click.self="closePreview"
  >
    <div ref="previewPanelRef" class="preview-panel" tabindex="-1">
      <div class="preview-head">
        <p :id="previewTitleId" class="preview-title">{{ previewImage.title }}</p>
        <button
          v-if="hasPreviewSource(previewImage)"
          type="button"
          class="preview-action"
          @click="zoomed = !zoomed"
        >
          {{ zoomed ? 'Fit image' : 'Zoom in' }}
        </button>
        <button
          ref="previewCloseRef"
          type="button"
          class="preview-action"
          aria-label="close preview"
          @click="closePreview"
        >
          Close
        </button>
      </div>
      <div
        class="preview-media"
        :class="{ zoomed }"
        :tabindex="zoomed ? 0 : undefined"
        :role="zoomed ? 'region' : undefined"
        :aria-label="zoomed ? 'Zoomed plate image' : undefined"
      >
        <div v-if="!hasPreviewSource(previewImage)" class="preview-fallback" role="status">
          <strong>Image not cached</strong>
          <span>This plate image has not been cached yet</span>
        </div>
        <template v-else>
          <img
            v-show="previewLoaded || !previewImage.placeholder"
            :src="previewImage.src"
            :alt="previewImage.title"
            @load="previewLoaded = true"
            @error="onPreviewError(previewImage.failureKey)"
          />
          <img
            v-if="!previewLoaded && previewImage.placeholder"
            :src="previewImage.placeholder"
            :alt="previewImage.title"
          />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-examples {
  --surface: var(--atlas-surface);
  --surface-2: var(--atlas-surface-2);
  --text: var(--atlas-text);
  --muted: var(--atlas-muted);
  --line: var(--atlas-line);
  width: 100%;
  display: grid;
  gap: var(--atlas-spacing-md);
}

.group {
  border-top: 1px solid color-mix(in oklab, var(--line) 58%, transparent);
  padding-top: calc(var(--atlas-spacing-sm) + 0.04rem);
  display: grid;
  gap: var(--atlas-spacing-sm);
}

.mixed {
  margin-block: var(--atlas-spacing-md);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  align-items: start;
}
#plate-examples {
  grid-column: 1 / -1;
  font-size: 1.3rem;
  font-weight: 560;
  scroll-margin-top: 5rem;
}
.mixed .group {
  min-width: 0;
  padding-top: var(--atlas-spacing-md);
}
.mixed .samples {
  grid-template-columns: minmax(0, 1fr);
}
.mixed h3 {
  font-weight: 540;
  font-size: 0.96rem;
}
.mixed .sample-hit {
  scroll-margin-top: 8rem;
  cursor: zoom-in;
}
.mixed .sample-hit:focus-visible,
.example-map:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.mixed .plate-wrap {
  width: 100%;
  height: 6rem;
}
.mixed .plate-wrap img {
  max-width: 15rem;
}
.mixed figcaption {
  margin-top: var(--atlas-spacing-sm);
  color: var(--muted);
  font-size: 0.875rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.example-map,
.map-action {
  display: flex;
  align-items: center;
  gap: var(--atlas-spacing-xs);
}
.example-map {
  --code-chip-width: auto;
  overflow-wrap: anywhere;
  min-height: var(--atlas-touch-target);
  color: var(--text);
  flex-wrap: wrap;
  gap: var(--atlas-spacing-sm);
  margin-top: var(--atlas-spacing-xs);
}
.map-action {
  margin-left: auto;
  text-decoration: underline;
  text-underline-offset: 0.24em;
  text-decoration-color: var(--tone);
}
.map-action svg {
  width: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
}

.group-head {
  overflow-wrap: anywhere;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--atlas-spacing-sm);
  padding-bottom: calc(var(--atlas-spacing-xs) + 0.04rem);
}

.detail-examples:not(.mixed) .group-head h3 {
  margin: 0;
  font-size: clamp(0.88rem, 0.84rem + 0.18vw, 0.96rem);
  font-weight: 520;
  letter-spacing: 0;
  color: color-mix(in oklab, var(--text) 92%, var(--muted));
  line-height: 1.3;
  min-width: 0;
}

.group-count {
  margin: 0;
  font-size: 0.78rem;
  color: color-mix(in oklab, var(--text) 56%, var(--muted));
  line-height: 1.2;
  white-space: nowrap;
  flex-shrink: 0;
}

.samples {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: var(--atlas-spacing-sm);
}

.sample {
  align-self: start;
  transition:
    color 160ms ease,
    opacity 160ms ease;
}

.sample:hover {
  color: var(--text);
}

.sample-hit {
  display: flex;
  flex-direction: column;
  width: 100%;
  border: 1px solid transparent;
  border-radius: 0.44rem;
  background: transparent;
  padding: 0.08rem;
  text-align: left;
  cursor: pointer;
  color: inherit;
  transition:
    border-color 160ms ease,
    background-color 160ms ease;
}

.sample-hit:focus-visible {
  outline: none;
}

@supports selector(.sample:has(.sample-hit:focus-visible)) {
  .sample:has(.sample-hit:focus-visible) {
    color: var(--text);
  }
}

@supports not selector(.sample:has(.sample-hit:focus-visible)) {
  .sample:focus-within {
    color: var(--text);
  }
}

@media (hover: hover) and (pointer: fine) {
  .sample-hit:hover {
    border-color: color-mix(in oklab, var(--line) 38%, transparent);
    background: color-mix(in oklab, var(--surface) 10%, transparent);
  }
}

@supports selector(.sample:has(.sample-hit:focus-visible)) {
  .sample:has(.sample-hit:focus-visible) .sample-hit {
    border-color: color-mix(in oklab, var(--tone, #97a0b5) 54%, var(--line));
    background: color-mix(in oklab, var(--surface) 10%, transparent);
  }
}

@supports not selector(.sample:has(.sample-hit:focus-visible)) {
  .sample:focus-within .sample-hit {
    border-color: color-mix(in oklab, var(--tone, #97a0b5) 54%, var(--line));
    background: color-mix(in oklab, var(--surface) 10%, transparent);
  }
}

.plate-wrap {
  border: 1px solid color-mix(in oklab, var(--line) 34%, transparent);
  border-radius: 0.38rem;
  background: color-mix(in oklab, var(--surface-2) 42%, transparent);
  height: 7rem;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: calc(var(--atlas-spacing-sm) - 0.12rem);
}

.plate-wrap img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.plate-fallback,
.preview-fallback {
  width: 100%;
  height: 100%;
  border: 1px dashed color-mix(in oklab, var(--line) 74%, #ffffff 26%);
  border-radius: var(--atlas-radius-option);
  background: color-mix(in oklab, var(--surface) 96%, #0b0a12 4%);
  color: var(--muted);
  display: grid;
  place-items: center;
  text-align: center;
  padding: var(--atlas-spacing-sm);
}

.plate-fallback span {
  font-size: 0.78rem;
  line-height: 1.3;
}

.sample-caption {
  display: block;
  min-height: 2.15rem;
  padding: calc(var(--atlas-spacing-xs) + 0.22rem) 0 0.02rem;
  font-size: 0.8125rem;
  line-height: 1.38;
  color: color-mix(in oklab, var(--text) 56%, var(--muted));
  overflow-wrap: anywhere;
}

.preview-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: var(--atlas-backdrop);
  display: grid;
  place-items: center;
  padding: var(--atlas-spacing-md);
}

.preview-panel {
  grid-template-columns: minmax(0, 1fr);
  max-height: calc(100dvh - 2rem);
  grid-template-rows: auto minmax(0, 1fr);
  width: min(54rem, calc(100vw - 2rem));
  border: 1px solid color-mix(in oklab, var(--line) 52%, #0b0810 48%);
  border-radius: var(--atlas-radius-panel);
  background: color-mix(in oklab, var(--atlas-panel-bg) 80%, #100c14 20%);
  box-shadow: 0 6px 14px rgba(3, 2, 7, 0.16);
  padding: calc(var(--atlas-spacing-xs) + 0.08rem);
  display: grid;
  gap: calc(var(--atlas-spacing-xs) + 0.04rem);
}

.preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--atlas-spacing-sm);
  padding: 0 0.04rem;
}

.preview-title {
  margin: 0 auto 0 0;
  min-width: 0;
  font-size: 0.74rem;
  font-weight: 500;
  line-height: 1.32;
  color: color-mix(in oklab, var(--text) 56%, var(--muted));
  overflow-wrap: anywhere;
}

.preview-action {
  min-height: 1.9rem;
  border: 1px solid var(--atlas-action-border-subtle);
  border-radius: var(--atlas-radius-control);
  background: color-mix(in oklab, var(--atlas-action-surface-subtle) 76%, transparent);
  color: color-mix(in oklab, var(--text) 74%, var(--muted));
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 0;
  padding: 0.18rem 0.58rem;
  justify-self: end;
  cursor: pointer;
  transition:
    border-color 160ms ease,
    color 160ms ease,
    background-color 160ms ease;
  flex-shrink: 0;
}

.preview-action:hover {
  border-color: color-mix(in oklab, var(--tone, #97a0b5) 48%, var(--line));
  color: var(--text);
  background: color-mix(in oklab, var(--atlas-action-surface-subtle) 92%, var(--surface));
}

.preview-action:active {
  border-color: color-mix(in oklab, var(--tone, #97a0b5) 54%, var(--line));
  background: color-mix(in oklab, var(--atlas-action-surface-subtle) 84%, var(--surface));
}

.preview-action:focus-visible {
  outline: none;
  border-color: color-mix(in oklab, var(--tone, #97a0b5) 62%, var(--line));
  box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--tone, #97a0b5) 56%, var(--line));
}

/* expand the touch target without inflating the desktop button shape */
@media (hover: none), (pointer: coarse) {
  .preview-action {
    min-height: var(--atlas-touch-target);
  }
}

.preview-panel img {
  display: block;
  width: 100%;
  max-height: min(70vh, 34rem);
  object-fit: contain;
}

.preview-media {
  border-radius: 0.38rem;
  background: transparent;
  max-height: min(70dvh, 34rem);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 0;
}

.preview-media.zoomed img {
  width: 200%;
  max-width: none;
  max-height: none;
}

.preview-fallback {
  min-height: 16rem;
  gap: var(--atlas-spacing-xs);
}

.preview-fallback strong {
  color: var(--text);
  font-size: 0.94rem;
}

.preview-fallback span {
  font-size: 0.82rem;
  line-height: 1.4;
}

@media (min-width: 980px) {
  .samples {
    grid-template-columns: repeat(auto-fill, minmax(15.5rem, 1fr));
    gap: var(--atlas-spacing-sm);
  }

  .group {
    padding-top: calc(var(--atlas-spacing-sm) + 0.06rem);
  }

  .plate-wrap {
    height: 7.4rem;
  }
}

@media (max-width: 760px) {
  .samples {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--atlas-spacing-sm);
  }

  .plate-wrap {
    height: 6.6rem;
  }

  .sample-caption {
    min-height: 2.15rem;
  }

  .detail-examples:not(.mixed) .group-head h3 {
    font-size: 0.84rem;
  }

  .preview-backdrop {
    padding: calc(var(--atlas-spacing-sm) + 0.1rem);
  }

  .preview-panel {
    width: min(100%, calc(100vw - 1.2rem));
    padding: calc(var(--atlas-spacing-xs) + 0.06rem);
    gap: calc(var(--atlas-spacing-xs) + 0.06rem);
  }

  .preview-head {
    gap: calc(var(--atlas-spacing-xs) + 0.06rem);
    padding-bottom: 0;
  }

  .preview-media {
    padding: 0;
  }

  .preview-panel img {
    max-height: min(64vh, 28rem);
  }
}

@media (max-width: 560px) {
  .group-head {
    flex-wrap: nowrap;
    align-items: center;
    gap: var(--atlas-spacing-sm);
  }

  .detail-examples:not(.mixed) .group-head h3 {
    flex: 1 1 auto;
    min-width: 0;
    font-size: 0.82rem;
  }

  .group-count {
    margin-left: 0;
    font-size: var(--atlas-text-sm);
  }

  .samples {
    grid-template-columns: minmax(0, 1fr);
  }

  .plate-wrap {
    height: 7.2rem;
  }

  .preview-head {
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--atlas-spacing-xs);
  }

  .preview-title {
    flex-basis: 100%;
    font-size: 0.77rem;
    line-height: 1.28;
    padding-top: 0;
  }

  .preview-action {
    min-height: var(--atlas-touch-target);
    padding-inline: 0.68rem;
  }

  .preview-panel {
    width: calc(100vw - 1rem);
    padding: calc(var(--atlas-spacing-xs) + 0.04rem);
    gap: calc(var(--atlas-spacing-xs) + 0.04rem);
  }

  .preview-backdrop {
    padding: 0.5rem;
  }

  .preview-media {
    border-radius: 0.44rem;
  }

  .preview-panel img {
    max-height: min(58vh, 22rem);
  }
}
</style>
