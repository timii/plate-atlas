<script setup lang="ts">
defineProps<{ name: string }>()
const star = 'M0 -29L7 -9H28L11 4L17 24L0 12L-17 24L-11 4L-28 -9H-7Z'
</script>

<template>
  <g>
    <g v-if="name === 'vic'">
      <path d="M-51 -73H51L0 9Z" />
      <text fill="white" y="-30" font-size="29">VIC</text>
    </g>
    <g v-else-if="name === 'tasmania'">
      <path d="M-34 18L-31 -11L-21 -4L-26 -21L-9 -7L-4 12ZM6 10L20 -17L19 -3L32 -10L28 9Z" fill="#d2a52c" />
      <path d="M-32 22Q-21 15 0 20T34 13Q26 34 1 25T-32 22Z" fill="#5675a5" />
      <path d="M-21 -23Q-18 -41 2 -35Q-11 -35 -21 -23M-14 -20Q-2 -37 12 -23Q3 -27 -14 -20M-9 -7L-2 -5V-1ZM10 -7L3 -5V-1ZM-3 12H3L0 15Z" fill="#171717" />
    </g>
    <g v-else-if="name === 'dc'" fill="#bf1530">
      <path d="M-31 -5H31V4H-31ZM-31 12H31V21H-31Z" />
      <path
        v-for="i in 3"
        :key="i"
        :d="star"
        :transform="`translate(${(i - 2) * 22} -19) scale(.34)`"
      />
    </g>
    <g v-else-if="name === 'alaska'">
      <path d="M-34 -24H34V24H-34Z" />
      <path
        v-for="p in ['-23 -7', '-15 -4', '-8 2', '0 6', '0 13', '11 14', '14 6', '23 -16']"
        :key="p"
        :d="star"
        fill="#ffcc25"
        :transform="`translate(${p}) scale(.107)`"
      />
    </g>
    <path v-else-if="name === 'star'" :d="star" />
    <g v-else-if="name === 'tristar'">
      <circle r="33" stroke="white" stroke-width="2" fill="none" />
      <path
        v-for="i in 3"
        :key="i"
        :d="star"
        :transform="`rotate(${i * 120}) translate(0 -16) scale(.44)`"
      />
    </g>
    <path
      v-else-if="name === 'fir'"
      d="M0 -106L-11 -64L-6 -66L-22 -33L-13 -36L-31 2L-19 -3L-35 33L-21 28L-38 62L-5 52V96H6V52L38 64L22 28L34 32L19 -4L30 1L12 -37L21 -33L6 -65L11 -62Z"
      fill="#24583e"
    />
    <g v-else-if="name === 'peach' || name === 'oranges'">
      <circle
        :cx="name === 'peach' ? 0 : -11"
        r="26"
        :fill="name === 'peach' ? '#ffad76' : '#ffb229'"
      />
      <circle v-if="name === 'oranges'" cx="13" cy="12" r="23" fill="#ef7f13" />
      <path d="M-2 -18Q-26 -21 -33 -43Q-3 -44 -2 -18Q5 -45 31 -43Q28 -26 -2 -18" fill="#438133" />
    </g>
    <g v-else-if="name === 'rose' || name === 'magnolia'">
      <circle v-if="name === 'magnolia'" r="35" fill="#345984" />
      <ellipse
        v-for="i in 5"
        :key="i"
        :transform="`rotate(${i * 72})`"
        rx="12"
        ry="17"
        cy="-13"
        :fill="name === 'rose' ? '#ef91a5' : '#fff'"
      />
      <circle r="7" fill="#edb431" />
    </g>
    <g v-else-if="name === 'sun'" fill="none" stroke="currentColor" stroke-width="3">
      <circle r="11" />
      <path
        v-for="i in 4"
        :key="i"
        :transform="`rotate(${90 * i})`"
        d="M-8 -9V-25M-3 -10V-32M3 -10V-32M8 -9V-25"
      />
    </g>
    <g v-else-if="name === 'bc'">
      <path fill="#fff" stroke="currentColor" d="M-32 -22H32V22H-32Z" />
      <path stroke="#b62936" stroke-width="6" d="M-32 -12H32M0 -22V-2" />
      <path
        stroke="currentColor"
        fill="none"
        stroke-width="4"
        d="M-32 4Q-16 -2 0 4T32 4M-32 14Q-16 8 0 14T32 14"
      />
      <path fill="#ffb629" d="M-18 22A18 18 0 0 1 18 22Z" />
    </g>
    <path
      v-else-if="name === 'crown'"
      d="M-21 20H21L28 -11L14 3L0 -13L-14 3L-28 -11ZM-20 23H20V27H-20ZM-2 -32H2V-27H7V-23H2V-16H-2V-23H-7V-27H-2Z"
    />
    <path v-else-if="name === 'nevada'" d="M-28 -32H24L19 17L14 14L10 34L-28 1Z" />
    <path
      v-else-if="name === 'jersey'"
      d="M-8 -35L16 -29L10 -10L16 0L6 24L-5 36L-5 23L-19 18L-21 5L-9 -6L-16 -19Z"
    />
    <path
      v-else-if="name === 'ny'"
      d="M-34 12L-26 3L-31 -6L-9 -8L-5 -14L-9 -18L5 -32L17 -33L20 16L35 11L16 24L12 12Z"
    />
    <path
      v-else-if="name === 'wv'"
      d="M-33 10L-21 3L-12 -17L-8 -32L-6 -12L7 -12V-18L32 -13L12 -3L5 15L-15 30Z"
    />
    <path
      v-else-if="name === 'schooner'"
      fill="#6099bc"
      d="M-36 19H37L26 30H-23ZM-5 -48V14H-34ZM0 -42L34 14H0Z"
    />
    <g v-else-if="name === 'wheat'" fill="#e1ae38">
      <path d="M-2 -33H2V42H-2Z" />
      <path
        v-for="n in 4"
        :key="n"
        :transform="`translate(0 ${n * 13 - 45})`"
        d="M0 10Q-21 4 -19 -10Q0 -7 0 10Q2 -9 19 -10Q22 6 0 10Z"
      />
    </g>
    <path
      v-else-if="name === 'island'"
      d="M-24 -30H24V9Q23 27 0 36Q-23 27 -24 9Z"
      fill="#f3cf83"
      stroke="#a4282b"
      stroke-width="5"
    />
    <path
      v-else-if="name === 'bison'"
      fill="#705533"
      d="M-34 -5L-22 -22L-7 -26L8 -16L27 -13L34 3L25 22H19L15 5H-4L-9 24H-16L-20 10L-28 15Z"
    />
    <path
      v-else-if="name === 'rider'"
      d="M-33 25L-19 -2L-12 -11L-28 -32L-6 -16L1 -28L-3 -40L12 -37L7 -30L9 -13L22 -15L34 3L25 5L17 -3L26 19L14 13L7 2L-9 4L-18 19Z"
    />
    <text v-else-if="name === 'anniversary'" y="9" font-size="30" fill="#ad2335">250</text>
    <g v-else-if="name === 'seal'" opacity=".45">
      <circle r="32" fill="#dae0ee" stroke="#777" stroke-width="3" />
      <path :d="star" fill="#999" />
    </g>
  </g>
</template>
