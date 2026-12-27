// The atlas marks internal identifiers with a trailing question mark in the data.
export function countryCodeLabel(code: string) {
  return code.replace(/\?$/, '*')
}

// Greek plates use letters with Latin lookalikes. Keep the original script in URLs and favorites.
const plateLetters = 'αβεζηικμνορτυχ'
export function seriesKey(value: string) {
  const code = value.trim().toLowerCase()
  if (/^[a-z]{2}[- ]?\d{2}$/.test(code)) return code.replace(/[- ]/, '')
  if (code.length !== 2) return code
  return code.replace(
    /[αβεζηικμνορτυχ]/g,
    (letter) => 'abezhikmnoptyx'[plateLetters.indexOf(letter)]!,
  )
}

export function normalize(value: string) {
  return value.trim().toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '')
}
