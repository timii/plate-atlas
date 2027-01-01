<script setup lang="ts">
defineProps<{ art: string }>()
const hills = 'M4 175L78 114L124 148L208 90L250 106L305 67L430 149L452 122L516 156V256H4Z'
const city =
  'M0 0V-26H24V-13H33V-44H39V-61H43V-44H49V-18H63V-34H88V-8H112V-31H128V-14H141V-50H151V-14H167V-23H182V0Z'
const pine = 'M0 0L-13 25H-8L-20 46H-11L-26 72H-4V87H4V72H26L11 46H20L8 25H13Z'
</script>
<template>
  <g>
    <g v-if="art === 'colorado'">
      <g transform="scale(1 .72)">
        <path d="M4 7H516V86L464 72L380 33L360 48L328 38L273 67L190 51L151 67L105 33L4 94Z" />
        <path
          d="M4 98L104 40L93 59L133 55L210 84L151 72L94 78L88 67ZM266 73L328 44L356 53L382 40L480 82L384 56L405 81L318 53Z"
          fill="#b9c9c4"
        />
      </g>
      <path d="M4 205H516V256H4Z" />
    </g>
    <g v-else-if="art === 'lake' || art === 'oregon' || art === 'rainier' || art === 'idaho'">
      <path :d="hills" :fill="art === 'oregon' ? '#d4c6df' : '#bcd9ed'" />
      <path
        d="M134 144L208 90L250 106L305 67L402 130L319 94L329 112L281 98L252 125L204 103Z"
        fill="#fff"
      />
      <path
        d="M4 132L89 179L125 177L212 212H304L424 168L516 134V256H4Z"
        :fill="art === 'idaho' ? '#173d70' : art === 'rainier' ? '#c3daeb' : '#83b7aa'"
        :transform="art === 'idaho' ? 'translate(0 99) scale(1 .62)' : undefined"
      />
      <path v-if="art === 'lake'" d="M4 202L516 194V256H4Z" fill="#317f9c" />
      <path v-if="art === 'lake'" d="M63 214H457L442 232L457 250H63L78 232Z" fill="#153b77" />
    </g>
    <g
      v-else-if="
        art === 'river' || art === 'farm' || art === 'ohio' || art === 'prairie' || art === 'bridge'
      "
    >
      <circle v-if="art === 'ohio' || art === 'prairie'" cx="260" cy="145" r="95" fill="#fbe7a4" />
      <path
        v-if="art === 'farm' || art === 'ohio'"
        :d="city"
        fill="white"
        transform="translate(5 96)"
      />
      <path d="M4 165Q121 222 260 195T516 169V256H4Z" fill="#acc276" />
      <path d="M4 245Q227 158 516 223V256H4Z" fill="#e1d484" />
      <path
        v-if="art === 'river' || art === 'ohio'"
        d="M166 256L328 218L239 197L356 216L281 256Z"
        fill="#90c2e0"
      />
      <path
        v-if="art === 'bridge'"
        d="M85 210V128L135 88L435 118V211H398V149L203 137V211H164V141H112V211Z"
        fill="#bd5c3c"
        opacity=".58"
      />
    </g>
    <g v-else-if="art === 'desert' || art === 'arch' || art === 'nevada'">
      <path d="M4 198L85 135L190 188L287 160L356 191L414 138L516 197V256H4Z" fill="#d1b3ac" />
      <path d="M4 190L86 214L192 190L319 210L478 159L516 187V256H4Z" fill="#f0be82" />
      <path
        v-if="art === 'desert'"
        d="M42 216V93M40 172Q17 171 17 150V135M44 145Q69 145 69 129V116"
        fill="none"
        stroke="#68834e"
        stroke-width="12"
        stroke-linecap="round"
      />
      <path
        v-if="art === 'arch'"
        d="M33 227L100 192L134 64Q310 -27 407 71L421 193L495 215H348Q393 53 239 70Q176 71 206 222Z"
        fill="#dc8046"
        opacity=".75"
      />
      <path v-if="art === 'nevada'" d="M4 200L134 219L360 192L516 209V256H4Z" fill="#b5c5ce" />
    </g>
    <g v-else-if="art === 'maine' || art === 'vermont'">
      <path
        :d="pine"
        :fill="art === 'maine' ? '#1a683d' : 'white'"
        :transform="art === 'maine' ? 'translate(52 61) scale(1.7)' : 'translate(62 14) scale(.48)'"
      />
      <path v-if="art === 'maine'" d="M50 13L55 29L73 33L55 38L50 53L45 38L27 33L45 29Z" />
    </g>
    <g v-else-if="art === 'new-york' || art === 'lincoln'">
      <path
        :d="city"
        :transform="art === 'lincoln' ? 'translate(100 93) scale(2 .8)' : 'translate(322 248)'"
        :fill="art === 'lincoln' ? '#fff' : '#8ea5be'"
      />
      <path
        v-if="art === 'new-york'"
        d="M4 220L37 181L77 210L89 207L89 248H4ZM99 248V200L166 232L217 248Z"
        fill="#9bb6cf"
      />
      <path
        v-else
        d="M7 242L7 165L32 145Q-5 52 47 51L75 61L72 82L85 105L77 109L74 136L55 140L63 162L98 209Z"
        fill="#95999b"
      />
    </g>
    <g v-else-if="art === 'alabama'">
      <path d="M4 123L97 83L168 94L234 73L316 97L429 64L516 90V256H4Z" fill="#8fb5bd" />
      <path d="M4 108Q131 85 310 159L441 102L516 124V256H4Z" fill="#668e74" />
      <path d="M4 157L86 144L273 207L455 159L516 146V256H4Z" fill="#285944" />
      <path d="M4 163L88 178L116 203L63 211L49 235L4 250Z" fill="#b9ac92" />
      <path :d="pine" transform="translate(36 62) scale(1.2)" fill="#244f3b" />
    </g>
    <g v-else-if="art === 'wave' || art === 'waves' || art === 'missouri'">
      <path v-if="art === 'missouri'" d="M4 6Q49 73 156 20Q220 -1 516 12V6Z" fill="#d0293a" />
      <path
        v-if="art === 'waves'"
        d="M45 15V52M33 28H57M23 33Q45 74 67 33"
        stroke="currentColor"
        stroke-width="6"
        fill="none"
      />
      <path
        v-for="i in art === 'waves' ? 5 : 1"
        :key="i"
        :transform="`translate(0 ${i * -20})`"
        d="M4 243Q64 196 237 239T516 228L516 246Q378 291 229 251T4 262Z"
        :fill="art === 'missouri' ? '#27448b' : '#66b2d8'"
        opacity=".65"
      />
    </g>
    <g v-else-if="art === 'rainbow'" stroke-width="14" fill="none" opacity=".7">
      <path
        v-for="(c, i) in ['#e43741', '#fc8a29', '#f5d431', '#38ac69', '#2c85cc', '#8a59aa']"
        :key="c"
        :stroke="c"
        :d="`M${18 + i * 19} 197Q260 ${-104 + i * 34} ${502 - i * 19} 197`"
      />
    </g>
    <g v-else-if="art === 'bell'" fill="#c6ced8">
      <path d="M174 31H346V57H174ZM189 196C229 165 186 63 260 60S291 159 331 196L343 212H177Z" />
      <path d="M260 87L275 148L261 151L277 212" stroke="white" stroke-width="5" fill="none" />
      <circle cx="260" cy="214" r="11" />
    </g>
    <path
      v-else-if="art === 'diamond'"
      d="M103 101L152 44H368L417 101L260 235ZM103 101H417M152 44L260 235L368 44M184 101L260 44L336 101"
      fill="#deedf3"
      stroke="#99bccb"
      stroke-width="5"
    />
    <g v-else-if="art === 'maryland'">
      <path fill="#f9ba22" d="M4 214H516V255H4Z" />
      <path
        v-for="i in 8"
        :key="i"
        :transform="`translate(${(i - 1) * 64 + 4} 214)`"
        d="M0 0L32 21V42H0ZM32 0H64V42L32 21Z"
      />
      <path d="M132 214H388V256H132Z" fill="white" />
      <path d="M132 214H260V235H388V256H260V235H132Z" fill="#b31c33" />
      <path d="M191 214V256M319 214V256" stroke="white" stroke-width="12" />
      <path d="M191 235V256M319 214V235" stroke="#b31c33" stroke-width="12" />
    </g>
    <g v-else-if="art === 'gold'">
      <path d="M4 186Q180 224 516 187V256H4Z" fill="#f3c844" />
      <path d="M18 200V156H23Q24 129 44 124V108H49V124Q70 129 71 156H76V200ZM9 200H86V212H9Z" />
      <path d="M22 158H72M31 165V195M46 165V195M61 165V195" stroke="#fff" stroke-width="5" />
      <path d="M10 247V13H456L468 28L484 26L473 44L510 69V247Z" stroke="currentColor" fill="none" stroke-width="4" />
    </g>
    <path
      v-else-if="art === 'montana'"
      d="M10 11H510V232L191 215L176 190L133 191L88 144L45 135L52 90L10 54Z"
      stroke="white"
      stroke-width="5"
      fill="none"
    />
    <g v-else-if="art === 'mosaic'" opacity=".35">
      <path
        v-for="i in 24"
        :key="i"
        :transform="`rotate(${i * 15} 260 136)`"
        d="M260 136L252 36L273 34Z"
        :fill="['#bc7129', '#95ad9b', '#5788b4'][i % 3]"
      />
    </g>
    <path
      v-else-if="art === 'granite'"
      d="M4 88L145 47L190 69L181 90L203 109L187 117L198 137L183 146L191 174L135 196L87 254H4Z"
      fill="#afbec1"
    />
    <path
      v-else-if="art === 'flight'"
      transform="translate(2 10) scale(.67)"
      d="M18 18H102M18 37H102M25 18V37M40 18V37M55 18V37M70 18V37M85 18V37M96 18V37M53 37L74 49H113M69 37L53 49H31"
      stroke="#7296ac"
      stroke-width="4"
      fill="none"
    />
    <g v-else-if="art === 'palmetto'">
      <path d="M24 64H86V137H24ZM20 64V211" fill="#1b3573" stroke="#1b3573" stroke-width="4" />
      <path
        d="M51 128L56 98L38 110Q38 100 52 95L36 91Q45 84 54 89L56 79L61 89Q73 84 78 91L64 95Q79 99 76 111L61 98L64 128Z"
        fill="white"
      />
      <path d="M30 77Q35 86 43 70Q39 91 30 77" fill="white" />
    </g>
    <g v-else-if="art === 'rushmore'" fill="#b7b9ba">
      <path d="M4 192L117 90L229 101L325 67L411 88L516 210H4Z" fill="#cacbcd" />
      <g v-for="i in 4" :key="i" :transform="`translate(${i * 94 - 6} ${(i % 2) * 17 + 54})`">
        <path
          d="M0 117L4 33L17 11L45 0L78 11L85 41L76 46L86 71L76 76L74 103L61 120L38 123L18 92Z"
          stroke="#999"
          stroke-width="3"
        />
        <path
          d="M29 44L54 43L46 50ZM65 43H77L70 50ZM60 49L72 76H54ZM42 86H70L62 91H47ZM18 64L40 110L20 97Z"
          fill="#898f94"
        />
      </g>
    </g>
    <path
      v-else-if="art === 'dairy'"
      d="M7 68L54 37L74 43L97 15L129 55L201 62H365L401 43H443V23L465 9L487 23V58L512 64Z"
      fill="#91bdcd"
    />
    <path
      v-else-if="art === 'wyoming'"
      d="M57 92Q123 52 234 95L389 82L458 117L425 172L378 156L358 215H318L295 179L161 172L136 215H105L103 150L65 166Z"
      fill="#405477"
    />
    <path
      v-else-if="art === 'outback'"
      d="M176 66L183 76L176 86L169 76ZM344 66L351 76L344 86L337 76Z"
    />
    <g v-else-if="art === 'swan'" data-identifier fill="white" font-size="21">
      <text x="146" y="30" textLength="148">WESTERN</text>
      <text x="383" y="30" textLength="164">AUSTRALIA</text>
      <circle cx="260" cy="27" r="23" fill="#efc954" />
      <path d="M243 24Q260 32 267 26Q256 4 277 16Q266 13 271 25Q263 46 243 24" fill="#111" />
    </g>
    <path
      v-else-if="art === 'quebec'"
      transform="translate(-23 0)"
      d="M159 51L149 40H168ZM155 39Q148 17 130 26Q132 5 154 25L158 5L166 25Q185 5 187 26Q170 18 164 39Z"
    />
    <g v-else-if="art === 'brunswick'">
      <path d="M4 12Q260 115 516 12V34Q260 144 4 34Z" fill="#f3cf54" />
      <path d="M4 34Q260 143 516 34V51Q260 153 4 51Z" fill="#93cce0" />
    </g>
    <path
      v-else-if="art === 'pitcher'"
      d="M161 204Q273 220 363 201L285 204Q285 179 259 200Q235 172 234 203Z"
      fill="#8f263b"
    />
    <g v-else-if="art === 'yukon'">
      <circle cx="38" cy="92" r="14" fill="#a16f4a" />
      <path
        d="M12 88L27 80L32 64L54 69L62 89ZM11 158L22 108L45 105L65 142H83V151L47 150L56 163L46 198H22L32 170Z"
        fill="#9d351b"
      />
      <path d="M44 151H93L81 163H58Z" />
    </g>
  </g>
</template>
