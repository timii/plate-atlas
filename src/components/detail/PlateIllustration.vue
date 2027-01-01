<script setup lang="ts">
import { computed, nextTick, useId, type Directive } from 'vue'
import type { StandardPlate } from '@/utils/standardPlate'
import serbianCodes from '@/data/serbian-codes.json'
import FeSerial from './FeSerial.vue'
import RegionalIllustration from './RegionalIllustration.vue'

const props = defineProps<{
  plate: StandardPlate
  country: string
  expanded: boolean
  flag: string
}>()
const id = useId()
const regional = computed(() => ['usa', 'cdn', 'aus'].includes(props.country))
const bear = computed(() => ['nunavut', 'nwt'].includes(props.plate.artwork ?? ''))
const height = computed(() => {
  switch (props.plate.shape) {
    case 'square':
      return 336
    case 'short':
      return 260
    case 'medium':
      return props.country === 'aus' ? 186 : 174
    default:
      return 110
  }
})
const eu = computed(() =>
  'a b bg hr cy cz dk est fin f d gr h irl i lv lt l m nl pl p ro sk slo e s'
    .split(' ')
    .includes(props.country),
)
const bandWidth = computed(() => {
  if (!props.plate.band) return 0
  if (props.country === 'hkj') return 96
  if (props.country === 'brn') return 110
  if (props.country === 'kg') return 134
  if (props.country === 'mc') return 120
  return height.value > 130 ? 70 : 44
})
const plainBand = computed(
  () => props.country === 'rh' || /^#f[af]/i.test(props.plate.bandColor ?? ''),
)
const stackedBand = computed(() => ['cu', 'rh', 'q', 'irq', 'kwt'].includes(props.country))
// an emblem or a plain identifier strip should never acquire a national flag
const flagBand = computed(() =>
  'am az ge il ir kz nep tj tm uz by fo gbm is md n ua ang bf cgo dy eak eat eau eaz eth g gh gw lb mw rg rim rm rmm rn ru sn ssd tg wag wal'
    .split(' ')
    .includes(props.country),
)
const rightWidth = computed(() =>
  ['rus', 'ir', 'kz', 'lar', 'rmm', 'brn'].includes(props.country)
    ? 100
    : props.plate.side !== undefined
      ? 50
      : 0,
)
const center = computed(
  () => (520 - rightWidth.value + (props.plate.bandRight ? -1 : 1) * bandWidth.value) / 2,
)
const width = computed(() => 520 - bandWidth.value - rightWidth.value - 44)
const cyrillic: Record<string, string> = serbianCodes
const groups = computed(() => props.plate.serial.split(' '))
const lowerGroups = computed(() => props.plate.line?.split(' '))
const header = computed(() => (props.plate.top ? height.value * 0.2 : 0))
const footer = computed(() => (props.plate.bottom ? height.value * 0.18 : 0))
const row = computed(
  () => (height.value - header.value - footer.value) / (props.plate.line ? 2 : 1),
)
// leave room for accents and taller scripts above and below the baseline
const serialSize = computed(() =>
  Math.min(
    row.value *
      (/[^\u0000-\u04ff]/u.test(props.plate.serial + (props.plate.line ?? '')) ? 0.73 : 0.92),
    148,
  ),
)
// measure after the mobile dialog opens and only condense serials that would overflow
const vFitSerial: Directive<SVGTextElement, number> = (element, { value }) => {
  nextTick(() => {
    element.removeAttribute('textLength')
    if (element.getComputedTextLength() > value) element.setAttribute('textLength', String(value))
  })
}
</script>

<template>
  <svg
    class="plate-art"
    :class="{ expanded, bear }"
    :viewBox="`0 0 520 ${height}`"
    :style="{ color: plate.ink ?? '#151617' }"
    text-anchor="middle"
    fill="currentColor"
    role="img"
    :aria-label="
      [
        'Illustration',
        country === 'kg' ? plate.band : plate.top,
        plate.serial,
        country === 'srb' && plate.area ? cyrillic[plate.area] : undefined,
        plate.line,
        plate.side,
        plate.bottom,
        plate.stamp,
      ]
        .filter(Boolean)
        .join(' ')
    "
  >
    <defs v-if="expanded">
      <linearGradient :id="id" x2="0" y2="1">
        <stop stop-color="#01030a" stop-opacity=".2" />
        <stop offset=".18" stop-color="#fff" stop-opacity=".1" />
        <stop offset=".65" stop-color="#fff" stop-opacity="0" />
        <stop offset="1" stop-color="#10121b" stop-opacity=".16" />
      </linearGradient>
    </defs>
    <rect
      v-if="!bear"
      x="2"
      y="2"
      width="516"
      :height="height - 4"
      rx="10"
      :fill="plate.paper ?? '#fbfbf8'"
    />
    <g v-if="plate.band" :transform="`translate(${plate.bandRight ? 518 - bandWidth : 2} 2)`">
      <rect :width="bandWidth" :height="height - 4" rx="5" :fill="plate.bandColor ?? '#093d99'" />
      <g v-if="eu" fill="#ffda40" transform="translate(22 29)">
        <g
          v-for="i in 12"
          :key="i"
          :transform="`rotate(${i * 30}) translate(0 -14) rotate(${-i * 30})`"
        >
          <path
            v-if="expanded"
            d="M0 -3 0.8 -1 3 -1 1.3 .5 2 2.8 0 1.4 -2 2.8 -1.3 .5 -3 -1 -.8 -1Z"
          />
          <circle v-else r="2" />
        </g>
      </g>
      <image
        v-else-if="flag && flagBand"
        :href="flag"
        x="6"
        :y="height * (plate.band.trim() ? 0.18 : 0.38)"
        :width="bandWidth - 12"
        :height="bandWidth * 0.52"
      />
      <g v-if="country === 'brn'">
        <image :href="flag" x="12" y="25" width="94" height="56" />
        <rect x="12" y="25" width="94" height="56" fill="none" stroke="#afb1c0" />
      </g>
      <g v-else-if="country === 'kg'">
        <text x="66" y="60" font-size="63" data-identifier>{{ plate.band }}</text>
        <image :href="flag" x="24" y="68" width="42" height="26" />
        <text x="91" y="92" font-size="26">KG</text>
        <path d="M133 2V104" stroke="currentColor" stroke-width="3" />
      </g>
      <g v-else-if="country === 'ksa'">
        <path d="M0 0V256" stroke="currentColor" stroke-width="4" />
        <path
          d="M35 40V18M16 22Q35 6 54 22M19 30Q35 12 51 30M35 18 26 8M35 18 44 8M15 38Q30 49 55 54M55 38Q40 49 15 54"
          fill="none"
          stroke="currentColor"
          stroke-width="4"
        />
        <text x="35" y="73" font-size="15">السعودية</text>
        <text v-for="(letter, i) in plate.band" :key="i" x="35" :y="110 + i * 34" font-size="37">
          {{ letter }}
        </text>
        <rect x="12" y="188" width="46" height="18" fill="#adb3be" />
        <circle cx="35" cy="228" r="16" />
      </g>
      <g v-else-if="country === 'rl'" fill="white">
        <text x="22" y="25" font-size="16">{{ plate.band }}</text>
        <path d="M22 34 12 45H16L8 54H13L5 63H20L17 71H27L24 63H39L31 54H36L28 45H32Z" />
        <text x="22" y="89" font-size="12">خصوصي</text>
      </g>
      <g v-else-if="country === 'pk'">
        <path d="M8 172V91M21 172V74M49 172V74M62 172V91" stroke="#f8efe2" stroke-width="3" />
        <path d="M3 172 35 127 67 172Z" fill="#f3eadc" />
        <path d="M35 127 45 172H25Z" fill="#a2a3ae" />
      </g>
      <g v-else-if="country === 'mc'">
        <rect
          x="25"
          y="15"
          width="82"
          height="140"
          rx="8"
          fill="#fff"
          stroke="currentColor"
          stroke-width="3"
        />
        <g v-for="rowIndex in 3" :key="rowIndex" :transform="`translate(39 ${rowIndex * 21 + 7})`">
          <path
            v-for="i in 5"
            :key="i"
            :transform="`translate(${(i - 1) * 13.5} 0)`"
            d="M0 -10 6 0 0 10 -6 0Z"
            fill="#bc2326"
          />
        </g>
        <text x="66" y="100" font-size="22">{{ plate.stamp }}</text>
        <rect x="29" y="104" width="74" height="47" fill="currentColor" />
        <text x="66" y="141" fill="white" font-size="34">{{ plate.band }}</text>
      </g>
      <g v-else-if="stackedBand" :fill="plainBand ? '#182638' : 'white'">
        <text
          v-for="(letter, i) in plate.band"
          :key="i"
          :x="bandWidth / 2"
          :y="((i + 0.79) * (height - 4)) / plate.band.length"
          :font-size="(height * 0.85) / plate.band.length"
        >
          {{ letter }}
        </text>
      </g>
      <g v-else-if="country === 'hkj'" fill="#151617">
        <text x="48" y="46" font-size="32">{{ plate.band }}</text>
        <text x="48" y="80" font-size="19">JORDAN</text>
        <path d="M95 0V106" stroke="currentColor" stroke-width="3" />
      </g>
      <g v-else-if="country === 'irq kr'" font-size="20">
        <text x="22" y="45">IRQ</text>
        <text x="22" y="75">KR</text>
      </g>
      <text
        v-else
        :x="bandWidth / 2"
        :y="height * 0.79"
        :font-size="Math.min(bandWidth * 0.62, ((bandWidth - 5) * 1.25) / plate.band.length)"
        :fill="plainBand ? '#182638' : 'white'"
      >
        {{ plate.band }}
      </text>
    </g>
    <g v-if="country === 'brn'">
      <text x="461" y="43" font-size="32">{{ plate.side }}</text>
      <text x="461" y="90" font-size="32" textLength="98" lengthAdjust="spacingAndGlyphs">
        BAHRAIN
      </text>
    </g>
    <g v-else-if="country === 'wal'" fill="white">
      <rect x="468" y="2" width="50" height="106" fill="#141414" />
      <text v-for="(letter, i) in plate.side" :key="i" x="493" :y="32 + i * 33" font-size="30">
        {{ letter }}
      </text>
    </g>
    <g v-else-if="country === 'lar'">
      <text x="462" y="68" font-size="42">{{ plate.side }}</text>
    </g>
    <g v-else-if="country === 'rmm'">
      <text
        v-for="(part, i) in plate.side?.split(' ')"
        :key="i"
        x="465"
        :y="45 + i * 43"
        font-size="35"
      >
        {{ part }}
      </text>
    </g>
    <g v-else-if="country === 'kz'">
      <path d="M420 2V108" stroke="currentColor" stroke-width="3" />
      <text x="468" y="81" font-size="75" textLength="76" lengthAdjust="spacingAndGlyphs">
        {{ plate.side }}
      </text>
    </g>
    <g v-else-if="country === 'ir'">
      <path d="M420 2V108" stroke="currentColor" stroke-width="3" />
      <text x="468" y="34" font-size="26">ایران</text>
      <text x="468" y="88" font-size="52">{{ plate.side }}</text>
    </g>
    <g v-else-if="country === 'rus'">
      <path d="M420 2V108" stroke="currentColor" stroke-width="3" />
      <text x="468" y="60" font-size="54" textLength="78" lengthAdjust="spacingAndGlyphs">
        {{ plate.side }}
      </text>
      <text x="447" y="92" font-size="20">RUS</text>
      <image :href="flag" x="472" y="72" width="35" height="22" />
    </g>
    <g v-else-if="plate.side !== undefined">
      <rect x="468" y="2" width="50" height="106" rx="5" fill="#093d99" />
      <text
        v-for="(part, i) in plate.side.split(' ')"
        :key="i"
        x="493"
        :y="plate.side.includes(' ') ? 42 + i * 41 : 91"
        fill="#fff"
        :font-size="Math.min(26, 56 / Math.max(part.length, 1))"
      >
        {{ part }}
      </text>
      <circle v-if="country === 'i'" cx="493" cy="27" r="13" fill="#ebc84b" />
    </g>

    <g :class="{ lettering: !regional || plate.artwork === 'california' }">
      <FeSerial
        v-if="['d', 'eth', 'eak'].includes(country)"
        :seals="country === 'd'"
        :serial="plate.serial"
        :expanded="expanded"
      />
      <RegionalIllustration
        v-else-if="regional"
        :plate="plate"
        :height="height"
        :expanded="expanded"
      />
      <g v-else-if="country === 'ksa'">
        <path d="M2 130H448M252 2V258" stroke="currentColor" stroke-width="4" />
        <text x="127" y="95" font-size="93">{{ groups[0] }}</text>
        <text x="350" y="90" font-size="60">{{ groups.slice(1).join(' ') }}</text>
        <text x="127" y="235" font-size="98" textLength="218" lengthAdjust="spacingAndGlyphs">
          {{ lowerGroups?.[0] }}
        </text>
        <text x="350" y="235" font-size="98" textLength="164" lengthAdjust="spacingAndGlyphs">
          {{ lowerGroups?.[1] }}
        </text>
      </g>
      <g v-else-if="country === 'afg'">
        <text x="68" y="76" font-size="53">{{ groups[0] }}</text>
        <text x="264" y="100" font-size="98">{{ groups[1] }}</text>
        <text x="454" y="75" font-size="60">{{ groups[2] }}</text>
        <g fill="none" stroke="#87948a" stroke-width="2">
          <path
            d="M28 148V123H54V132H60V102H76V132H82V123H108V148H76V140A8 8 0 0 0 60 140V148ZM25 123H57M79 123H111M58 103H78M60 113H76M22 152H114"
          />
          <path
            d="M34 128V143M41 128V143M48 128V143M88 128V143M95 128V143M102 128V143M68 117V127M68 102V95H75"
          />
        </g>
        <text x="68" y="217" font-size="46">{{ plate.area }}</text>
        <text x="264" y="221" font-size="99" textLength="246" lengthAdjust="spacingAndGlyphs">
          {{ lowerGroups?.[1] }}
        </text>
        <text x="454" y="215" font-size="44">{{ lowerGroups?.[2] }}</text>
      </g>
      <g v-else-if="country === 'cy'" font-size="92">
        <text x="162" y="88" textLength="192" lengthAdjust="spacingAndGlyphs">{{ groups[0] }}</text>
        <text
          v-for="(part, i) in plate.stamp?.split('/')"
          :key="i"
          x="285"
          :y="56 + i * 29"
          font-size="26"
        >
          {{ part }}
        </text>
        <text x="405" y="88" textLength="175" lengthAdjust="spacingAndGlyphs">{{ groups[1] }}</text>
      </g>
      <g v-else-if="country === 'fl'" font-size="90">
        <text x="96" y="88">{{ groups[0] }}</text>
        <path d="M173 47H207V74L190 82 173 74Z" fill="#d22e3f" />
        <path d="M173 47H207V64H173Z" fill="#f9d833" />
        <path
          d="M179 44 175 32Q190 19 205 32L201 44Z"
          fill="#bc2131"
          stroke="#eee"
          stroke-width="3"
        />
        <path d="M190 19V41M185 23H195M179 43H201" stroke="#f7dd60" stroke-width="3" />
        <text x="355" y="88" textLength="242" lengthAdjust="spacingAndGlyphs">{{ groups[1] }}</text>
      </g>
      <g v-else-if="country === 'srb' && plate.area">
        <text x="110" y="87" font-size="80" textLength="96" lengthAdjust="spacingAndGlyphs">
          {{ plate.area }}
        </text>
        <path d="M174 18H210V47Q210 59 192 64Q174 59 174 47Z" fill="#c62025" />
        <path d="M192 18V63M174 40H210" stroke="white" stroke-width="4" />
        <path
          d="M179 24H185V34H179M205 24H199V34H205M179 46H185V55H180M205 46H199V55H204"
          stroke="white"
          stroke-width="2"
          fill="none"
        />
        <text x="192" y="91" font-size="24">{{ cyrillic[plate.area] }}</text>
        <text x="363" y="87" font-size="86" textLength="272" lengthAdjust="spacingAndGlyphs">
          {{ groups[1] }}
        </text>
      </g>
      <g v-else-if="country === 'rsm'">
        <path d="M26 53Q8 86 55 113Q102 86 84 53" fill="none" stroke="#558253" stroke-width="6" />
        <path
          d="M33 53H77V84L55 103 33 84Z"
          fill="#61aace"
          stroke="currentColor"
          stroke-width="3"
        />
        <path d="M42 81V63M55 77V58M68 81V63" stroke="white" stroke-width="7" />
        <path d="M39 44 33 25 48 32 55 17 62 32 77 25 71 44Z" fill="#c39944" />
        <text
          v-for="(part, i) in plate.bottom?.split('\n')"
          :key="i"
          x="55"
          :y="132 + i * 16"
          font-size="12"
          textLength="82"
          lengthAdjust="spacingAndGlyphs"
        >
          {{ part }}
        </text>
        <text x="304" y="136" font-size="146" textLength="378" lengthAdjust="spacingAndGlyphs">
          {{ plate.serial }}
        </text>
      </g>
      <g
        v-else-if="country === 'nl' && plate.serial === 'GHK-12-Z'"
        transform="translate(67 20)"
        fill="none"
        stroke="currentColor"
        stroke-width="10"
      >
        <path
          d="M47 22Q47 5 26 5Q5 5 5 24V48Q5 66 26 66Q47 66 47 49V36H27
          M68 0V71M108 0V71M68 35H108M132 0V71M174 2L132 43M151 25L175 69
          M187 36H208M221 16L237 5H241V71M264 20Q264 5 284 5Q304 5 304 20V24L264 61V66H306
          M324 36H345M363 5H405V8L363 63V66H407"
        />
      </g>
      <g v-else-if="country === 'j' && plate.line === 'さ 12-34'">
        <text
          x="260"
          y="94"
          font-size="83"
          :textLength="Math.min(385, plate.serial.length * 49)"
          lengthAdjust="spacingAndGlyphs"
        >
          {{ plate.serial }}
        </text>
        <text x="63" y="203" font-size="81">さ</text>
        <text x="301" y="231" font-size="166" textLength="366" lengthAdjust="spacingAndGlyphs">
          12-34
        </text>
        <g v-if="expanded" fill="#999c9b" stroke="#626668" stroke-width="2">
          <circle cx="87" cy="38" r="8" />
          <circle cx="433" cy="38" r="8" />
          <path d="M81 38h12m-6 -6v12M427 38h12m-6 -6v12" />
        </g>
      </g>
      <g v-else>
        <rect
          v-if="plate.topPaper"
          x="4"
          y="4"
          width="512"
          :height="header"
          rx="6"
          :fill="plate.topPaper"
        />
        <rect
          v-if="plate.bottomPaper"
          x="4"
          :y="height - footer - 4"
          width="512"
          :height="footer"
          rx="6"
          :fill="plate.bottomPaper"
        />
        <image
          v-if="['br', 'py', 'ra', 'rou'].includes(country)"
          :href="flag"
          x="459"
          y="9"
          width="43"
          height="25"
        />
        <text
          v-if="plate.top"
          :x="country === 'q' ? 474 : center"
          :y="header * 0.87"
          :font-size="header * 0.72"
          :fill="plate.topColor ?? 'currentColor'"
          :textLength="Math.min(width, header * 0.49 * plate.top.length)"
          lengthAdjust="spacingAndGlyphs"
        >
          {{ plate.top }}
        </text>
        <text
          :x="center"
          :y="header + row * (country === 'bd' ? 0.6 : 0.5)"
          dominant-baseline="central"
          :font-size="serialSize"
          v-fit-serial="width"
          :letter-spacing="/^[A-Z0-9 -]+$/.test(plate.serial) ? 3 : undefined"
          lengthAdjust="spacingAndGlyphs"
        >
          {{ plate.serial }}
        </text>
        <text
          v-if="plate.line"
          :x="center"
          :y="header + row * 1.5"
          dominant-baseline="central"
          :font-size="serialSize"
          v-fit-serial="width"
          lengthAdjust="spacingAndGlyphs"
        >
          {{ plate.line }}
        </text>
        <text
          v-if="plate.bottom"
          :fill="plate.bottomColor ?? 'currentColor'"
          :x="center"
          :y="height - footer * 0.33"
          :font-size="footer * 0.68"
          :textLength="Math.min(width, footer * 0.47 * plate.bottom.length)"
          lengthAdjust="spacingAndGlyphs"
        >
          {{ country === 'vi' ? plate.bottom.toUpperCase() : plate.bottom }}
        </text>
      </g>
    </g>
    <rect
      v-if="expanded && !bear"
      x="5"
      y="5"
      width="510"
      :height="height - 10"
      rx="8"
      :fill="`url(#${id})`"
      stroke="#888"
      stroke-opacity=".4"
      stroke-width="2"
    />
    <rect
      v-if="!bear"
      x="2"
      y="2"
      width="516"
      :height="height - 4"
      rx="10"
      fill="none"
      :stroke="plate.border ?? '#191a1c'"
      stroke-width="4"
    />
  </svg>
</template>

<style scoped>
.plate-art {
  display: block;
  width: 100%;
  height: auto;
  font-family: Arial, sans-serif;
  border-radius: 2% / 8%;
  box-shadow: 0 0 0 1px #ffffff42;
}
.plate-art :deep(text) {
  font-weight: 700;
}
.plate-art.bear {
  box-shadow: none;
}
.expanded .lettering {
  filter: drop-shadow(0 1.5px 1px #16192752);
}
</style>
