<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { select } from 'd3-selection'
import type { MapLayer, MapShape } from './layers'
import IconButton from '@/components/shared/IconButton.vue'
import { zoom, zoomIdentity, type D3ZoomEvent } from 'd3-zoom'

export interface Viewpoint {
  x: number
  y: number
  k: number
}

export interface MapItem {
  name: string
  label: string
  tone: string
}

const props = defineProps<{
  layer: MapLayer
  items: Map<string, MapItem>
  localCounts: Map<MapShape, number>
  selected?: MapShape
  selectedCode?: string
  contextState?: string
  world: boolean
  viewId: string
  initialView?: Viewpoint
  labels: 'auto' | 'codes' | 'names' | 'none'
  borders: boolean
}>()
const emit = defineEmits<{ choose: [shape: MapShape]; remember: [id: string, view: Viewpoint] }>()
const canvas = ref<SVGSVGElement>()
const controls = ref<HTMLElement>()
const controlBounds = shallowRef<{ left: number; top: number; bottom: number }>()
defineExpose({ focus: () => canvas.value?.focus({ preventScroll: true }) })
const transform = shallowRef(zoomIdentity)
const labelTransform = shallowRef(zoomIdentity)
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
let frame = 0
let beforeSelection: Viewpoint | undefined
let pendingTap: number | undefined
const pendingShape = shallowRef<MapShape>()

function stopMoving() {
  cancelAnimationFrame(frame)
  frame = 0
}

function clearTap() {
  window.clearTimeout(pendingTap)
  pendingShape.value = undefined
}

function capture(): Viewpoint {
  const [x, y] = transform.value.invert([width.value / 2, height.value / 2])
  return { x: x / fit.value, y: y / fit.value, k: transform.value.k }
}
function moveTo(destination: Viewpoint, animate = true) {
  if (!canvas.value || !fit.value) return
  stopMoving()
  const svg = select(canvas.value)
  const from = capture()
  const start = performance.now()
  function draw(now: number) {
    const t = !animate || reducedMotion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 280))
    const ease = 1 - (1 - t) ** 3
    const k = from.k * (destination.k / from.k) ** ease
    const x = from.x + (destination.x - from.x) * ease
    const y = from.y + (destination.y - from.y) * ease
    svg.call(
      behavior.transform,
      zoomIdentity
        .translate(width.value / 2 - x * k * fit.value, height.value / 2 - y * k * fit.value)
        .scale(k),
    )
    frame = t < 1 ? requestAnimationFrame(draw) : 0
    if (!frame) labelTransform.value = transform.value
  }
  draw(start)
}
const width = ref(0)
const height = ref(0)
const hover = ref('')
const position = ref({ left: '0', top: '0' })
function showHint(event: PointerEvent, shape: MapShape, title: string) {
  const box = canvas.value?.getBoundingClientRect()
  if (!box || !title || event.buttons || event.pointerType === 'touch') return
  const x = pointerPosition(event.clientX) - box.left
  const y = pointerPosition(event.clientY) - box.top
  const marker = isMarker(shape) ? nearestTarget(x, y) : undefined
  pointed.value = marker?.shape ?? shape
  hover.value = marker?.title ?? title
  position.value = {
    left: Math.min(x + 14, Math.max(4, box.width - 222)) + 'px',
    top: Math.max(4, y > 80 ? y - 68 : y + 14) + 'px',
  }
}
const fit = computed(
  () => Math.min(width.value / props.layer.width, height.value / props.layer.height) * 0.96,
)
const scale = computed(() => fit.value * transform.value.k)
function labelSize(zoom: number) {
  return width.value < 500 && zoom < 2 ? 11 : 13
}
const fontSize = computed(() => labelSize(transform.value.k))

const isMarker = (shape: MapShape) => !props.world && !shape.path
const features = computed(() =>
  props.layer.shapes.map((shape) => {
    const item = props.items.get(shape.prefix ?? shape.primary ?? shape.codes[0] ?? '')
    const name = shape.city || shape.name || item?.name || 'Unassigned area'
    const code = shape.city
      ? shape.codes.length + ' codes'
      : shape.short || shape.primary || item?.label || ''
    const count = props.localCounts.get(shape)
    const title = count
      ? name + ' · ' + count + (count === 1 ? ' local code' : ' local codes')
      : !item
        ? props.world
          ? ''
          : shape.noPassengerSeries
            ? name + ' · No general passenger series'
            : name + (shape.related ? ' · Related codes in list' : ' · No verified code')
        : name +
          ' · ' +
          (isMarker(shape) && !shape.city
            ? shape.codes.slice(0, 3).join(', ') + (shape.codes.length > 3 ? ' …' : '')
            : code)
    const place =
      name.replace(/^(Kreisfreie Stadt|Landkreis|Stadtkreis|Kreis) /, '').split(' (')[0] ?? name
    // Bilingual numeric plates repeat the same digits. Keep both scripts in the details.
    const shortCode = code.replace(/^(\d+) \([۰-۹]+\)$/, '$1')
    const cityCode = shape.city && isSelected(shape) && props.selectedCode
    const label =
      props.labels === 'none'
        ? ''
        : props.labels === 'names'
          ? place
          : cityCode || shape.city || (props.labels === 'auto' ? shortCode : code)
    return { shape, item, label, title, place }
  }),
)

// Reserve the text footprint as labels appear, so neighboring codes never collide.
const pointed = shallowRef<MapShape>()
function clearHint() {
  hover.value = ''
  pointed.value = undefined
}
const visibleLabels = computed(() => {
  // reuse the layout while moving and resolve collisions at the final zoom
  const labelScale = fit.value * labelTransform.value.k
  if (!labelScale || props.labels === 'none') return []
  const compact = height.value < 320 && props.layer.borders && labelTransform.value.k < 2
  const size = labelSize(labelTransform.value.k)
  const placed: {
    x: number
    y: number
    half: number
    label: string
    shape: MapShape
    dx: number
    dy: number
  }[] = []
  const screen = (shape: MapShape) =>
    labelTransform.value.apply([shape.x * fit.value, shape.y * fit.value])
  const points = features.value.filter((f) => isMarker(f.shape)).map((f) => screen(f.shape))
  const priority = (shape: MapShape) =>
    shape === pointed.value || shape === cursor.value
      ? 3
      : isSelected(shape)
        ? 2
        : props.layer.islands || shape.city || (isMarker(shape) && !props.layer.outline)
          ? 1
          : 0
  const candidates = features.value
    .slice()
    .sort((a, b) => priority(b.shape) - priority(a.shape) || b.shape.r - a.shape.r)
  const halfWidth = (label: string) =>
    size * label.length * (/[\u0250-\uffff]/.test(label) ? 0.52 : 0.34)
  for (const feature of candidates) {
    const { shape, item } = feature
    if (!feature.label || !item) continue
    let label = feature.label
    const radius = shape.r * labelScale
    if (props.labels === 'auto' && labelTransform.value.k >= 3) {
      const detail =
        label.toLowerCase() === feature.place.toLowerCase()
          ? feature.place
          : label + ' · ' + feature.place
      if (radius >= halfWidth(detail) * 0.82) label = detail
    }
    const half = halfWidth(label)
    const [cx, cy] = screen(shape)
    if (cx < 0 || cx > width.value || cy < 0 || cy > height.value) continue
    const marker = isMarker(shape)
    const callout =
      !marker &&
      (!shape.inset || props.labels === 'names') &&
      radius <
        (compact && props.labels !== 'names'
          ? size * 0.32
          : Math.max(size * 0.48, half * (props.labels === 'names' ? 0.85 : 0.78)))
    if (callout && !priority(shape) && (labelTransform.value.k < 3 || radius < 2.5)) continue
    const offsets = marker
      ? [
          [0, -21],
          [0, 21],
          [half + 16, 0],
          [-half - 16, 0],
        ]
      : callout
        ? [
            [half + 18, -18],
            [-half - 18, -18],
            [half + 18, 18],
            [-half - 18, 18],
          ]
        : [[0, 0]]
    for (const [dx, dy] of offsets as [number, number][]) {
      const x = cx + dx,
        y = cy + dy
      if (x - half < 3 || x + half > width.value - 3 || y < 10 || y > height.value - 10) continue
      const box = controlBounds.value
      if (box && x + half > box.left - 4 && y + size > box.top && y - size < box.bottom) continue
      if (points.some(([mx, my]) => Math.abs(x - mx) < half + 5 && Math.abs(y - my) < size / 2 + 5))
        continue
      if (
        placed.some(
          (box) => Math.abs(x - box.x) < half + box.half + 5 && Math.abs(y - box.y) < size + 5,
        )
      )
        continue
      placed.push({ shape, label, half, x, y, dx, dy })
      break
    }
  }
  return placed
})

const behavior = zoom<SVGSVGElement, unknown>()
  .scaleExtent([1, 120])
  .clickDistance(4)
  .on('zoom', (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
    if (event.sourceEvent) {
      stopMoving()
      clearTap()
    }
    transform.value = event.transform
    hover.value = ''
  })
  .on('end', () => {
    if (!frame) labelTransform.value = transform.value
  })

function zoomBy(factor: number) {
  stopMoving()
  if (canvas.value) select(canvas.value).call(behavior.scaleBy, factor)
}

function setPanLimits() {
  const w = width.value
  const h = height.value
  behavior.translateExtent([
    [-w * 0.25, -h * 0.25],
    [props.layer.width * fit.value + w * 0.25, props.layer.height * fit.value + h * 0.25],
  ])
}

function reset(animate = true) {
  if (!canvas.value || !fit.value) return
  const w = width.value
  const h = height.value
  const mapWidth = props.layer.width * fit.value
  const mapHeight = props.layer.height * fit.value
  setPanLimits()
  const target = props.world && props.selected
  const bounds = canvas.value.querySelector<SVGPathElement>('.active path')?.getBBox()
  let k = 1
  let x = mapWidth / 2
  let y = mapHeight / 2
  if (props.layer.frame) {
    const [left, top, dx, dy] = props.layer.frame
    x = (left + dx / 2) * fit.value
    y = (top + dy / 2) * fit.value
    k = (0.94 * Math.min(w / dx, h / dy)) / fit.value
  } else if (target) {
    // Islands on opposite sides of the date line can span nearly the entire projection.
    if (bounds?.width && bounds.height && bounds.width < props.layer.width / 2) {
      k = (0.8 / fit.value) * Math.min(w / bounds.width, h / bounds.height)
      x = (bounds.x + bounds.width / 2) * fit.value
      y = (bounds.y + bounds.height / 2) * fit.value
    } else {
      k = target.r ? Math.min(w, h) / (6 * target.r * fit.value) : 35
      x = target.x * fit.value
      y = target.y * fit.value
    }
  }
  k = Math.max(1, Math.min(60, k))
  moveTo({ x: x / fit.value, y: y / fit.value, k }, animate)
}

function focusArea() {
  const shape = props.selected
  if (props.world || !canvas.value || !fit.value) return
  if (props.contextState) {
    beforeSelection ??= capture()
    reset()
    return
  }
  if (!shape) {
    if (beforeSelection) moveTo(beforeSelection)
    beforeSelection = undefined
    return
  }
  beforeSelection ??= capture()
  const marker = isMarker(shape)
  const k = marker
    ? 4
    : Math.min(
        32,
        Math.max(
          1,
          (Math.min(width.value, height.value) * 0.095) / Math.max(1, shape.r * fit.value),
        ),
      )
  // Shared series can select several offices or several district polygons.
  if (props.selectedCode) {
    // On a direct link the first resize runs before Vue has drawn the marker circles.
    const boxes = marker
      ? props.layer.shapes.filter(isSelected).map(({ x, y }) => ({ x, y, width: 0, height: 0 }))
      : Array.from(canvas.value.querySelectorAll<SVGPathElement>('.active path'), (path) =>
          path.getBBox(),
        )
    if (boxes.length > 1) {
      const left = Math.min(...boxes.map((b) => b.x))
      const right = Math.max(...boxes.map((b) => b.x + b.width))
      const top = Math.min(...boxes.map((b) => b.y))
      const bottom = Math.max(...boxes.map((b) => b.y + b.height))
      const zoomLevel = Math.max(
        1,
        Math.min(
          32,
          (0.65 * Math.min(width.value / (right - left), height.value / (bottom - top))) /
            fit.value,
        ),
      )
      moveTo({ x: (left + right) / 2, y: (top + bottom) / 2, k: zoomLevel })
      return
    }
  }
  const zoomLevel = props.selectedCode ? k : Math.max(transform.value.k, k)
  moveTo({ x: shape.x, y: shape.y, k: zoomLevel })
}
const observer = new ResizeObserver(([entry]) => {
  if (!entry || !canvas.value) return
  const previousFit = fit.value
  const { k } = transform.value
  const [x, y] = transform.value.invert([width.value / 2, height.value / 2])
  width.value = entry.contentRect.width
  height.value = entry.contentRect.height
  const tools = controls.value
  if (tools)
    controlBounds.value = {
      left: tools.offsetLeft,
      top: tools.offsetTop,
      bottom: tools.offsetTop + tools.offsetHeight,
    }
  if (!previousFit || !fit.value) {
    setPanLimits()
    if (props.initialView) moveTo(props.initialView, false)
    else reset(false)
    if (props.selected || props.contextState) focusArea()
    return
  }

  // Keep the same geographic center and relative zoom as the sheet moves.
  setPanLimits()
  const ratio = (k * fit.value) / previousFit
  select(canvas.value).call(
    behavior.transform,
    zoomIdentity.translate(width.value / 2 - x * ratio, height.value / 2 - y * ratio).scale(k),
  )
})

onMounted(() => {
  if (!canvas.value) return
  select(canvas.value).call(behavior).on('dblclick.zoom', null)
  observer.observe(canvas.value)
})
onBeforeUnmount(() => {
  clearTap()
  stopMoving()
  observer.disconnect()
  if (fit.value) emit('remember', props.viewId, beforeSelection ?? capture())
})

watch(() => [props.selected, props.selectedCode, props.contextState], focusArea, { flush: 'post' })

const cursor = shallowRef<MapShape>()
const targets = computed(() => features.value.filter((f) => f.item || !props.world))
const markers = computed(() => targets.value.filter(({ shape }) => isMarker(shape)))
// WebKit reports whole CSS pixels for touch. Use the center of the reported pixel.
function pointerPosition(value: number) {
  return Number.isInteger(value) ? value + 0.5 : value
}

function nearestTarget(x: number, y: number, candidates = markers.value) {
  let closest = 16
  let nearest: (typeof markers.value)[number] | undefined
  for (const candidate of candidates) {
    const { shape } = candidate
    if (shape.r * scale.value > 6) continue
    const [cx, cy] = transform.value.apply([shape.x * fit.value, shape.y * fit.value])
    const distance = Math.hypot(cx - x, cy - y)
    if (distance < closest) {
      nearest = candidate
      closest = distance
    }
  }
  return nearest
}

// Click events round coordinates to whole pixels, which can select a neighboring town.
let releasedMarker: MapShape | undefined

function startPointer() {
  cursor.value = undefined
  releasedMarker = undefined
}

function rememberMarker(event: PointerEvent) {
  const box = canvas.value?.getBoundingClientRect()
  if (box)
    releasedMarker = nearestTarget(
      pointerPosition(event.clientX) - box.left,
      pointerPosition(event.clientY) - box.top,
    )?.shape
}
const cursorTitle = computed(() => targets.value.find((f) => f.shape === cursor.value)?.title)
watch(
  () => props.layer,
  () => {
    cursor.value = undefined
  },
)

function startExploring() {
  if (!canvas.value?.matches(':focus-visible') || !fit.value) return
  const [x, y] = transform.value.invert([width.value / 2, height.value / 2])
  const distance = (s: MapShape) => Math.hypot(s.x * fit.value - x, s.y * fit.value - y)
  cursor.value = targets.value.reduce<MapShape | undefined>(
    (best, { shape }) => (!best || distance(shape) < distance(best) ? shape : best),
    undefined,
  )
}

function navigate(event: KeyboardEvent) {
  stopMoving()
  labelTransform.value = transform.value
  if (!canvas.value || event.altKey || event.ctrlKey || event.metaKey) return
  if (!cursor.value) startExploring()
  const current = cursor.value
  if (!current) return
  const directions: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  }
  const direction = directions[event.key]
  if (direction) {
    // Favor nearby anchors along the requested axis, even across a border.
    const [dx, dy] = direction
    let best = Infinity
    for (const { shape } of targets.value) {
      const x = shape.x - current.x
      const y = shape.y - current.y
      const along = x * dx + y * dy
      if (along <= 0) continue
      const score = along + Math.abs(x * dy - y * dx) * 2
      if (score < best) {
        cursor.value = shape
        best = score
      }
    }
  } else if (event.key === 'PageUp' || event.key === 'PageDown') {
    const index = targets.value.findIndex((f) => f.shape === current)
    const count = targets.value.length
    cursor.value =
      targets.value[(index + count + (event.key === 'PageDown' ? 1 : -1)) % count]!.shape
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    choose(current)
    return
  } else if (['+', '=', '-'].includes(event.key)) zoomBy(event.key === '-' ? 1 / 1.7 : 1.7)
  else return
  event.preventDefault()
  const target = cursor.value ?? current
  select(canvas.value).call(behavior.translateTo, target.x * fit.value, target.y * fit.value)
}

let lastTap = { x: 0, y: 0, time: -Infinity }
function tap(event: MouseEvent, shape?: MapShape) {
  if (!canvas.value) return
  const box = canvas.value.getBoundingClientRect()
  const x = event.clientX - box.left,
    y = event.clientY - box.top
  const twice =
    event.timeStamp - lastTap.time < 300 && Math.hypot(x - lastTap.x, y - lastTap.y) < 22
  clearTap()
  lastTap = { x, y, time: twice ? -Infinity : event.timeStamp }
  if (twice) {
    stopMoving()
    select(canvas.value).call(behavior.scaleBy, event.shiftKey ? 0.5 : 2, [x, y])
    return
  }
  // Extend small targets into empty water without covering another country's land.
  if (!shape && (props.world || props.layer.outline)) {
    shape = nearestTarget(x, y, targets.value)?.shape
  }
  const picked = shape
  if (!picked) return
  // acknowledge the first tap while allowing a second one to zoom
  pendingShape.value = picked
  pendingTap = window.setTimeout(() => {
    pendingShape.value = undefined
    choose(picked)
  }, 300)
}

function choose(shape: MapShape) {
  hover.value = ''
  if (shape === props.selected) focusArea()
  emit('choose', shape)
}

function isSelected(shape: MapShape) {
  return (
    props.selected === shape ||
    Boolean(props.selectedCode && shape.codes.includes(props.selectedCode))
  )
}
</script>

<template>
  <div class="canvas">
    <svg
      ref="canvas"
      class="geography"
      :class="{ regional: !world }"
      tabindex="0"
      role="application"
      aria-describedby="map-guide"
      @focus="startExploring"
      @blur="cursor = undefined"
      @pointerdown="startPointer"
      @keydown="navigate"
      @click="tap($event)"
      :aria-label="world ? 'World map of registration codes' : 'Regional registration codes'"
    >
      <defs>
        <pattern
          id="no-code"
          patternUnits="userSpaceOnUse"
          :width="7 / (scale || 1)"
          :height="7 / (scale || 1)"
        >
          <rect width="100%" height="100%" fill="#363140" />
          <line
            x1="0"
            y1="0"
            :x2="7 / (scale || 1)"
            :y2="7 / (scale || 1)"
            stroke="#51495e"
            :stroke-width="1 / (scale || 1)"
          />
        </pattern>
      </defs>
      <g :transform="transform.toString()">
        <g :transform="`scale(${fit})`">
          <path v-if="layer.outline" class="country-outline" :d="layer.outline" />
          <g
            v-for="({ shape, item, title }, i) in features"
            :key="i"
            :class="{
              active: isSelected(shape),
              pending: pendingShape === shape,
              available: item,
              unmatched: !item && !world,
              'state-context': contextState && shape.state === contextState,
            }"
            :style="{ '--fill': item?.tone }"
            :data-code="item && (shape.prefix ?? shape.codes[0])"
            :data-region="
              localCounts.has(shape) ? (shape.prefix ?? shape.codes[0] ?? shape.id) : undefined
            "
            @pointermove="showHint($event, shape, title)"
            @pointerup="isMarker(shape) && rememberMarker($event)"
            @mouseleave="clearHint"
            @click.stop="
              (item || !world) && tap($event, isMarker(shape) ? (releasedMarker ?? shape) : shape)
            "
          >
            <circle
              v-if="isMarker(shape) && scale"
              class="marker"
              :class="{ 'city-marker': !layer.outline }"
              :cx="shape.x"
              :cy="shape.y"
              :r="(isSelected(shape) ? 8 : 5) / scale"
            />
            <circle
              v-if="isMarker(shape) && !layer.outline && scale"
              class="marker-hit"
              :cx="shape.x"
              :cy="shape.y"
              :r="15 / scale"
            />
            <path v-if="shape.path" :d="shape.path" />
            <circle
              v-if="
                (world || layer.islands) &&
                item &&
                scale &&
                shape.r * scale < 2.5 &&
                (shape.r < 40 || selected === shape)
              "
              :cx="shape.x"
              :cy="shape.y"
              :r="(selected === shape ? 6 : width < 500 ? 2 : 3) / scale"
            />
          </g>
          <circle
            v-if="cursor && scale"
            class="cursor"
            :cx="cursor.x"
            :cy="cursor.y"
            :r="13 / scale"
          />
          <path v-if="borders && layer.borders" :d="layer.borders" class="state-lines" />
          <g
            v-if="scale"
            class="labels"
            :class="{ places: layer.outline, compact: layer.borders && height < 320 }"
            :font-size="fontSize / scale"
          >
            <g
              v-for="{ shape, label, dx, dy, half } in visibleLabels"
              :key="shape.id || shape.path"
              :class="{ callout: dx !== 0 || dy !== 0 }"
            >
              <line
                v-if="dx !== 0 || dy !== 0"
                :x1="shape.x + (isMarker(shape) ? (Math.sign(dx) * 5) / scale : 0)"
                :y1="shape.y + (isMarker(shape) ? (Math.sign(dy) * 5) / scale : 0)"
                :x2="shape.x + (dx - Math.sign(dx) * half) / scale"
                :y2="
                  shape.y + (dy - (isMarker(shape) ? (Math.sign(dy) * fontSize) / 2 : 0)) / scale
                "
              />
              <text
                :x="shape.x + dx / scale"
                :y="shape.y + dy / scale"
                @click.stop="tap($event, shape)"
              >
                {{ label }}
              </text>
            </g>
          </g>
        </g>
      </g>
    </svg>
    <div id="map-guide" :class="cursor ? 'keyboard-guide' : 'sr-only'">
      <strong aria-live="polite">{{ cursorTitle }}</strong>
      Arrows to explore · Page Up/Down to cycle · +/− to zoom · Enter to select
    </div>
    <div class="tools" ref="controls" :class="{ horizontal: height < 138 }">
      <IconButton label="Zoom in" :disabled="transform.k >= 120" @click="zoomBy(1.7)">
        <svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14" /></svg>
      </IconButton>
      <IconButton label="Zoom out" :disabled="transform.k <= 1" @click="zoomBy(1 / 1.7)">
        <svg viewBox="0 0 24 24"><path d="M5 12h14" /></svg>
      </IconButton>
      <IconButton label="Reset map view" @click="reset()">
        <svg viewBox="0 0 24 24"><path d="M3 4v6h6M3.5 10a8.5 8.5 0 1 1 2 8" /></svg>
      </IconButton>
    </div>
    <div v-if="hover" class="hint" :style="position">{{ hover }}</div>
  </div>
</template>

<style scoped>
.canvas {
  position: relative;
  min-width: 0;
  overflow: hidden;
  background: var(--surface);
}
@media (prefers-reduced-motion: no-preference) {
  .geography {
    animation: map-arrive 0.25s ease-out;
  }
}
@keyframes map-arrive {
  from {
    opacity: 0.35;
    transform: scale(0.97);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.geography {
  position: absolute;
  width: 100%;
  height: 100%;
  overflow: hidden;
  touch-action: none;
  cursor: grab;
  user-select: none;
}
.geography:focus-visible {
  outline-offset: -3px;
}
.geography .cursor {
  fill: none;
  stroke: white;
  stroke-width: 3;
  filter: drop-shadow(0 0 2px black);
  pointer-events: none;
}
.keyboard-guide {
  position: absolute;
  bottom: 0.4rem;
  left: 0.4rem;
  max-width: calc(100% - 4.5rem);
  pointer-events: none;
  background: var(--atlas-panel-bg);
  padding: 0.4rem 0.65rem;
  font-size: 0.8rem;
  border-radius: var(--atlas-radius-control);
}
.keyboard-guide strong {
  display: block;
}
.geography:active {
  cursor: grabbing;
}
.geography path,
circle {
  fill: #38323f;
  fill-rule: evenodd;
  stroke: var(--surface);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}
.regional .available path {
  fill: color-mix(in oklab, var(--fill) 76%, #a1a1b3);
  stroke: #262334;
  stroke-width: 0.65;
}
.regional .state-context path {
  fill: #a4e2d4;
}
.regional .unmatched path {
  fill: url(#no-code);
}
.regional .unmatched,
.available {
  cursor: pointer;
}
.available path,
.available circle {
  fill: color-mix(in oklab, var(--fill) 87%, #acb8bb);
}
@media (hover: hover) and (pointer: fine) {
  .regional .available:not(.active):hover path,
  .available:not(.active):hover path,
  .available:not(.active):hover circle {
    fill: color-mix(in oklab, var(--fill) 70%, white);
  }
}
.geography .state-lines {
  fill: none;
  stroke: #191f2c;
  stroke-width: 1.9;
  pointer-events: none;
}
.geography .country-outline {
  fill: color-mix(in oklab, var(--tone) 32%, var(--surface));
  stroke: var(--tone);
}
.regional .marker {
  stroke: var(--surface);
  stroke-width: 1.5;
}
.regional .available:not(.active) .city-marker {
  fill: var(--surface);
  stroke: #fff8df;
  stroke-width: 2;
}
.geography .available circle.marker-hit {
  fill: transparent;
  stroke: none;
}
.geography .pending path,
.geography .pending circle,
.regional .active path,
.active path,
.active circle {
  fill: #fff8df;
  stroke: #393024;
  stroke-width: 2;
}
.labels {
  text-anchor: middle;
  dominant-baseline: central;
  pointer-events: none;
  fill: var(--atlas-surface-2);
  paint-order: stroke;
  stroke: rgb(255 255 255 / 28%);
  stroke-width: 0.18em;
  stroke-linejoin: round;
}
.labels.compact {
  stroke: color-mix(in oklab, var(--tone) 55%, white);
  stroke-width: 0.26em;
}
.labels .callout line {
  stroke: var(--text);
  stroke-width: 1.2;
  vector-effect: non-scaling-stroke;
}
.labels .callout,
.labels.places {
  fill: var(--text);
  stroke: var(--surface);
  stroke-width: 0.35em;
}
.labels text {
  font-weight: 580;
}
.labels .callout text {
  pointer-events: all;
  cursor: pointer;
}
.tools,
.hint {
  position: absolute;
  background: var(--atlas-panel-bg);
  border: 1px solid var(--line);
  border-radius: var(--atlas-radius-control);
}
.tools {
  top: var(--atlas-spacing-sm);
  right: var(--atlas-spacing-sm);
}
.tools button {
  display: flex;
  border-radius: 0;
  outline-offset: -3px;
}
.tools button + button {
  border-top: 1px solid var(--line);
}
button svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.hint {
  width: max-content;
  max-width: min(13rem, 90%);
  max-height: 4rem;
  overflow: hidden;
  font-size: var(--atlas-text-md);
  padding: 0.3rem 0.6rem;
  pointer-events: none;
}
@media (pointer: coarse) {
  .hint {
    display: none;
  }
}
@media (min-width: 851px) and (pointer: fine) {
  .tools button {
    width: 2.4rem;
    height: 2.4rem;
  }
}
.tools {
  box-shadow: 0 2px 12px #08080b33;
  background: color-mix(in oklab, var(--atlas-elevated-bg) 94%, transparent);
  border-radius: 0.7rem;
  overflow: hidden;
}
@media (max-width: 850px) {
  .tools {
    top: auto;
    bottom: 0.85rem;
    right: 0.7rem;
  }
  .keyboard-guide {
    bottom: 1.55rem;
  }
  .geography.regional {
    width: calc(100% - 3.65rem);
    overflow: visible;
  }
}
@media (min-width: 560px) and (max-width: 850px) and (max-height: 500px) {
  .geography:not(.regional) {
    width: calc(100% - 3.65rem);
    overflow: visible;
  }
}
@media (max-height: 400px) and (max-width: 850px) {
  .tools {
    bottom: 0.15rem;
  }
  .tools.horizontal {
    display: flex;
  }
  .tools.horizontal button + button {
    border-top: none;
    border-left: 1px solid var(--line);
  }
}
</style>
