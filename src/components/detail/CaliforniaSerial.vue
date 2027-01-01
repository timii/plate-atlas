<script setup lang="ts">
defineProps<{ expanded: boolean }>()
</script>

<template>
  <g fill="#cc292c">
    <g
      transform="translate(96 3) scale(1.47 1)"
      data-identifier
      stroke="currentColor"
      style="color: #cc292c"
      stroke-width="4"
      stroke-linecap="round"
      stroke-linejoin="round"
      fill="none"
    >
      <path
        d="M56 19C95 -19 8 21 5 51C3 68 27 59 44 43
      M64 36C57 29 32 59 44 53L65 36C41 71 82 43 102 10C89 14 51 71 83 48L98 34Q70 67 103 45
      M99 55Q134 11 143 12Q151 16 117 35C107 88 78 87 101 56Q116 40 122 39
      M141 33C124 34 114 61 130 51Q151 32 133 39Q139 47 155 35L141 52Q158 35 164 35
      M170 35L155 53Q200 20 176 45Q160 65 193 39L197 35Q164 73 211 37
      M222 35C216 29 191 58 202 53L224 35Q204 59 228 49"
      />
      <path d="M101 26l3 -3M200 26l3 -3M86 41L153 31" />
    </g>
    <text x="260" y="247" font-size="21">dmv.ca.gov</text>
  </g>
  <g v-if="expanded">
    <path d="M18 18H86V54H18Z" fill="#fff" stroke="#69747d" />
    <text x="52" y="46" font-size="27">MAR</text>
    <path d="M434 18H502V54H434Z" fill="#f3bf28" />
    <text x="468" y="45" font-size="23">2027</text>
    <path
      d="M110 22h12m276 0h12M110 236h12m276 0h12"
      stroke="#252528"
      stroke-width="10"
      stroke-linecap="round"
    />
  </g>
  <g
    stroke="currentColor"
    stroke-width="16"
    stroke-linejoin="bevel"
    fill="none"
    transform="translate(28 88)"
  >
    <path d="M1 12L13 0H35L47 12V44L35 56H13L1 44ZM13 56L1 68V103L13 115H35L47 103V68L35 56" />
    <path d="M69 121L88 0H98L117 121M76 78H110" />
    <path d="M141 115V0H175L187 12V44L175 56H141M175 56L187 68V103L175 115H141" />
    <path d="M256 28V12L244 0H222L210 12V103L222 115H244L256 103V87" />
    <path d="M280 21L302 0H308V122" />
    <path d="M346 27V12L358 0H380L392 12V42L346 93V115H398" />
    <path d="M417 23V12L429 0H451L463 12V44L451 56H431M451 56L463 68V103L451 115H429L417 103V90" />
  </g>
</template>
