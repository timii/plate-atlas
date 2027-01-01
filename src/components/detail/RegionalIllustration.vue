<script setup lang="ts">
import { computed, useId } from 'vue'
import type { StandardPlate } from '@/utils/standardPlate'
import CaliforniaSerial from './CaliforniaSerial.vue'
import RegionalScene from './RegionalScene.vue'
import SerialEmblem from './SerialEmblem.vue'

const props = defineProps<{ plate: StandardPlate; height: number; expanded: boolean }>()
const id = useId()
const header = computed(() =>
  props.plate.top ? props.height * 0.21 : props.plate.artwork === 'colorado' ? 65 : 0,
)
const footer = computed(() =>
  props.plate.bottom || props.plate.artwork === 'maryland' ? props.height * 0.18 : 0,
)
const center = computed(() => (props.height + header.value - footer.value) / 2)
const inset = computed(() =>
  ['maine', 'yukon', 'palmetto', 'lincoln', 'gold'].includes(props.plate.artwork ?? '') ? 72 : 0,
)
// Reserve the separator's actual space, including on plates with unequal group lengths.
const groups = computed(() => {
  const { serial, emblem } = props.plate
  if (props.plate.artwork === 'outback')
    return serial.split(' ').map((text, i) => ({ text, x: 92 + i * 168, width: 132 }))

  if (!emblem && props.plate.artwork !== 'texas')
    return [{ text: serial, x: 260 + inset.value / 2, width: 468 - inset.value }]
  const split = serial.indexOf(' ')
  const left = serial.slice(0, split)
  const right = serial.slice(split + 1)
  const width = (392 * left.length) / (left.length + right.length)
  return [
    { text: left, x: 26 + width / 2, width },
    { text: right, x: 298 + width / 2, width: 392 - width },
  ]
})
const markX = computed(() => groups.value[0].width + 64)
const nunavut = computed(() => props.plate.artwork === 'nunavut')
</script>

<template>
  <CaliforniaSerial v-if="plate.artwork === 'california'" :expanded="expanded" />
  <g v-else-if="nunavut || plate.artwork === 'nwt'">
    <!-- The two bears face opposite ways and have different leg and head profiles. -->
    <path
      v-if="nunavut"
      d="M8 75L44 45Q64 9 170 12L276 24Q363 1 477 19Q532 28 500 124L494 167L511 240L444 244L393 199Q367 180 353 220L335 245H275L282 207Q282 184 250 204L210 243H146L164 208Q167 193 129 192L68 242H12L98 152L96 95L31 92Z"
      fill="#fffff8"
      stroke="#d7bb27"
      stroke-width="7"
      stroke-linejoin="round"
    />
    <path
      v-else
      d="M7 67Q25 3 98 9L236 25L377 9Q414 8 438 26L465 19L480 47L513 76L489 98L447 90Q406 120 448 169L506 250H421L362 207L347 248H263L280 211Q226 185 190 244H94L119 203L76 208L63 250H8L25 158Z"
      fill="#ddf3f8"
      stroke="#1b3361"
      stroke-width="6"
      stroke-linejoin="round"
    />
    <text :x="nunavut ? 287 : 212" y="71" font-size="38">{{ plate.top }}</text>
    <g v-if="nunavut">
      <path d="M394 41L397 51H408L400 58L403 68L394 62L385 68L388 58L380 51H391Z" />
      <text x="169" y="165" font-size="106" textLength="130" lengthAdjust="spacingAndGlyphs">{{
        plate.serial.slice(0, 3)
      }}</text>
      <text x="385" y="165" font-size="106" textLength="130" lengthAdjust="spacingAndGlyphs">{{
        plate.serial.slice(4)
      }}</text>
      <path
        d="M268 82H284V101H310V114H283V122H294V135H286L292 164H277L274 144L270 164H256L262 135H254V122H266V114H241V101H268Z"
        fill="#c62632"
      />
    </g>
    <g v-else>
      <text x="222" y="166" font-size="116" textLength="354" lengthAdjust="spacingAndGlyphs">{{
        plate.serial
      }}</text>
      <text x="220" y="193" font-size="24">{{ plate.bottom }}</text>
    </g>
  </g>
  <g v-else-if="plate.artwork === 'texas'">
    <g transform="translate(46 40)">
      <path d="M0 -34L8 -10H34L13 5L21 30L0 15L-21 30L-13 5L-34 -10H-8Z" />
      <path
        v-for="i in 5"
        :key="i"
        :transform="`rotate(${i * 72})`"
        d="M0 0V-28L7 -9Z"
        fill="white"
      />
    </g>
    <text x="260" y="53" font-size="57" textLength="203" lengthAdjust="spacingAndGlyphs">{{
      plate.top
    }}</text>
    <path
      d="M215 109H228V123L233 126L238 125L243 128L248 126L253 129L254 135L258 142L249 148L244 155L246 163L236 160L230 151L226 145L220 144L216 149L208 143L202 133H215Z"
    />
    <text
      v-for="group in groups"
      :key="group.x"
      :x="group.x"
      y="194"
      font-size="164"
      letter-spacing="9"
      :textLength="group.width"
      lengthAdjust="spacingAndGlyphs"
      >{{ group.text }}</text
    >
    <text x="260" y="244" font-size="24" letter-spacing="1.5">{{ plate.bottom }}</text>
    <path
      v-if="expanded"
      d="M95 21h15m300 0h15M95 237h15m300 0h15"
      stroke="#929fa5"
      stroke-width="10"
      stroke-linecap="round"
    />
  </g>
  <g v-else>
    <template v-if="plate.sky">
      <linearGradient :id="id" x2="0" y2="1">
        <stop :stop-color="plate.sky" />
        <stop v-if="plate.topColor === '#fff'" offset=".16" :stop-color="plate.sky" />
        <stop offset=".62" :stop-color="plate.paper ?? '#fff'" />
      </linearGradient>
      <rect x="3" y="3" rx="8" width="514" :height="height - 6" :fill="`url(#${id})`" />
    </template>
    <rect
      v-if="plate.topPaper"
      x="4"
      y="4"
      rx="5"
      width="512"
      :height="header"
      :fill="plate.topPaper"
    />
    <rect
      v-if="plate.bottomPaper"
      x="4"
      :y="height - footer - 4"
      rx="5"
      width="512"
      :height="footer"
      :fill="plate.bottomPaper"
    />
    <RegionalScene v-if="plate.artwork" :art="plate.artwork" />
    <text
      v-if="plate.top && plate.artwork !== 'swan'"
      x="260"
      :y="header * 0.82"
      :font-size="header * 0.69"
      :fill="plate.topColor ?? 'currentColor'"
      :textLength="plate.artwork === 'flight' ? 332 : Math.min(422, header * 0.49 * plate.top.length)"
      lengthAdjust="spacingAndGlyphs"
      >{{ plate.top }}</text
    >
    <SerialEmblem
      v-if="plate.emblem"
      :name="plate.emblem"
      :transform="`translate(${markX} ${center})`"
    />
    <text
      v-for="group in groups"
      :key="group.x"
      :x="group.x"
      :y="center"
      dominant-baseline="central"
      :font-size="Math.min(164, (height - header - footer) * 0.97)"
      :textLength="group.width"
      lengthAdjust="spacingAndGlyphs"
      letter-spacing="5"
      :stroke="plate.artwork || plate.sky ? (plate.paper ?? '#fff') : 'none'"
      stroke-width="4"
      paint-order="stroke"
      >{{ group.text }}</text
    >
    <g v-if="plate.emblem === 'tasmania'" :fill="plate.bottomColor">
      <text
        x="109"
        y="172"
        font-size="24"
        style="font-weight: 400"
        textLength="122"
        lengthAdjust="spacingAndGlyphs"
        >Tasmania –</text
      >
      <!-- Hand-lettered “Explore the possibilities” on the H-series plate. -->
      <g
        transform="translate(178 151)"
        fill="none"
        :stroke="plate.bottomColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path
          d="M14 2L2 1L3 20L14 18M2 11L11 10M17 8L27 20M27 7L16 20
          M31 8L32 26M32 13C43 -3 48 22 32 19M46 0L47 20
          M57 7C48 7 49 23 58 20C66 17 63 7 57 7M67 8L68 20Q69 7 76 8
          M79 15C98 10 82 2 79 12Q76 25 91 18"
        />
        <path
          d="M106 3Q105 25 113 19M101 10L112 8M116 1L117 20Q126 -3 127 20
          M131 15C150 11 135 2 131 12Q129 25 143 17"
        />
        <path
          d="M155 8L156 26M155 13C167 -4 173 21 156 19
          M176 8C168 6 167 23 177 20C185 17 181 7 176 8
          M194 8C185 5 181 13 190 14S194 23 185 19M207 7C198 6 195 12 203 14S207 22 198 19
          M212 9L213 20M212 3V4M218 1L219 20C219 7 230 3 229 14Q228 21 219 20
          M234 9V20M234 3V4M240 0L241 19M247 8L248 20M247 3V4
          M255 3Q254 24 262 19M251 10L261 8M266 9L267 20M266 3V4
          M271 15C290 10 275 2 271 12Q269 25 283 17M295 8C286 4 282 13 291 14S295 23 286 19"
        />
      </g>
    </g>
    <text
      v-else-if="plate.bottom"
      x="260"
      :y="height - footer * 0.33"
      :fill="plate.bottomColor ?? 'currentColor'"
      :font-style="plate.artwork === 'alabama' ? 'italic' : undefined"
      :font-size="footer * 0.65"
      :textLength="Math.min(468, footer * 0.47 * plate.bottom.length)"
      lengthAdjust="spacingAndGlyphs"
      >{{ plate.bottom }}</text
    >
  </g>
</template>
