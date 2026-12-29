import legacyUkraine from '@/data/ua-legacy.json'

// Older links used phonetic transliterations. KK is still valid and now denotes Kyiv.
export function ukraineArea(code: string) {
  return Object.hasOwn(legacyUkraine, code)
    ? legacyUkraine[code as keyof typeof legacyUkraine]
    : code
}

// The atlas marks internal identifiers with a trailing question mark in the data.
export function countryCodeLabel(code: string) {
  return code.replace(/\?$/, '*')
}

// Accept the Greek and Ukrainian keyboard equivalents of letters printed on plates.
const plateLetters = 'αβεζηικμνορτυχавеікмнорстх'
export function seriesKey(value: string) {
  const code = value.trim().toLowerCase()
  if (/^[a-z]{2}[- ]?\d{2}$/.test(code)) return code.replace(/[- ]/, '')
  if (code.length !== 2) return code
  return code.replace(
    /./g,
    (letter) => 'abezhikmnoptyxabeikmhopctx'[plateLetters.indexOf(letter)] ?? letter,
  )
}

export function normalize(value: string) {
  return value.trim().toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '')
}
