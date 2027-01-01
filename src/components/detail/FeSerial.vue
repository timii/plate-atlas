<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ serial: string; expanded: boolean; seals: boolean }>()
const groups = computed(() => props.serial.split(' '))
const district = computed(() => groups.value[0])
const pitch = computed(() => (props.seals ? 396 : 432) / groups.value.join('').length)
const sealX = computed(() => 56 + district.value.length * pitch.value + 20)
function offset(i: number) {
  if (i < district.value.length) return 0
  if (!props.seals) return 14
  return i < district.value.length + 2 ? 44 : 54
}

// hand-drawn strokes in a 48 × 76 cell, keeping the distinctive terminals at thumbnail size
const strokes: Record<string, string> = {
  A: 'M5 75L20 6H28L43 75M10 54H38',
  B: 'M6 71V5H26Q41 5 41 21Q41 37 26 37H7M26 37Q43 37 43 54Q43 71 26 71H6',
  C: 'M42 23Q42 5 24 5Q6 5 6 23V53Q6 71 24 71Q42 71 42 53',
  D: 'M6 71V5H23Q42 5 42 25V51Q42 71 23 71Z',
  E: 'M44 5H6V71H44M6 37H37',
  F: 'M44 5H6V76M6 37H36',
  G: 'M42 23Q42 5 24 5Q6 5 6 23V53Q6 71 24 71Q42 71 42 53V39H24',
  H: 'M6 0V76M42 0V76M6 37H42',
  I: 'M7 5H41M24 5V71M7 71H41',
  J: 'M41 0V54Q41 71 24 71Q7 71 7 54V49',
  K: 'M6 0V76M43 3L6 44M22 28L44 74',
  L: 'M6 0V71H44',
  M: 'M5 76V5H8L24 45L40 5H43V76',
  N: 'M6 76V5H8L40 71H42V0',
  O: 'M6 23Q6 5 24 5Q42 5 42 23V53Q42 71 24 71Q6 71 6 53Z',
  P: 'M6 76V5H25Q42 5 42 23Q42 41 25 41H6',
  Q: 'M6 23Q6 5 24 5Q42 5 42 23V51Q42 69 24 69Q6 69 6 51ZM27 53L45 73',
  R: 'M6 76V5H25Q42 5 42 22Q42 39 25 39H6M24 39L43 74',
  S: 'M41 22Q41 5 24 5Q7 5 7 21C7 43 41 30 41 54Q41 71 24 71Q6 71 6 54',
  T: 'M2 5H46M24 5V76',
  U: 'M6 0V53Q6 71 24 71Q42 71 42 53V0',
  V: 'M5 1L21 71H27L43 1',
  W: 'M5 0L10 71H14L24 33L34 71H38L43 0',
  X: 'M5 2L43 74M43 2L5 74',
  Y: 'M5 2L24 39L43 2M24 39V76',
  Z: 'M4 5H42V9L6 67V71H44',
  0: 'M6 23Q6 5 24 5Q42 5 42 23V53Q42 71 24 71Q6 71 6 53ZM23 56L25 20',
  1: 'M5 20L22 5H27V71M5 71H45',
  2: 'M6 23Q6 5 24 5Q42 5 42 22C42 37 6 53 6 67V71H45',
  3: 'M4 5H40V9L22 34C48 32 49 71 24 71Q6 71 6 55',
  4: 'M33 2L6 49V53H46M35 32V76',
  5: 'M43 5H8V36Q42 28 42 53Q42 71 24 71Q6 71 6 55',
  6: 'M39 3L11 38Q6 44 6 53Q6 71 24 71Q42 71 42 53Q42 35 24 35Q15 35 11 38',
  7: 'M3 5H42V9L15 74',
  8: 'M24 37Q7 37 7 21Q7 5 24 5Q41 5 41 21Q41 37 24 37Q6 37 6 54Q6 71 24 71Q42 71 42 54Q42 37 24 37',
  9: 'M9 73L37 38Q42 32 42 23Q42 5 24 5Q6 5 6 23Q6 41 24 41Q33 41 37 38',
}
</script>

<template>
  <g stroke="currentColor" stroke-width="10" stroke-linejoin="round" fill="none">
    <g
      v-for="(letter, i) of groups.join('')"
      :key="i"
      :data-identifier="expanded && seals && i < district.length ? '' : undefined"
      :transform="`translate(${56 + i * pitch + offset(i)} 17) scale(${(pitch - 10) / 48} 1)`"
    >
      <path v-if="'ÄÖÜ'.includes(letter)" d="M10 -6h10m8 0h10" stroke-width="8" />
      <path :d="strokes[letter.normalize('NFD')[0]]" />
    </g>
  </g>
  <g v-if="seals" :transform="`translate(${sealX} 29)`">
    <circle r="17" fill="#f3bf37" stroke="#ad791b" />
    <g v-if="expanded">
      <circle r="13" fill="none" stroke="#392616" stroke-width="5" stroke-dasharray="1 5.8068" />
      <path d="M-8 -13Q0 -18 8 -13" stroke="#28231e" fill="none" stroke-width="3" />
      <circle r="8" fill="none" stroke="#52361a" />
      <text y="3.5" font-size="10">27</text>
    </g>
    <circle cy="46" r="21" fill="#e1e4eb" stroke="#8993a2" />
    <g v-if="expanded" transform="translate(0 46)">
      <circle r="16" stroke="#61697b" stroke-dasharray="1 2" stroke-width="4" fill="none" />
      <circle r="12" stroke="#9195a0" fill="#fff" />
      <path d="M-7 -8H7V2Q7 7 0 10Q-7 7 -7 2Z" fill="#bd2738" />
      <path d="M-4 -8H4V6H-4Z" fill="#fff" />
      <path d="M0 -6L3 -3V4H-3V-2Z" />
    </g>
  </g>
</template>
