// The atlas marks internal identifiers with a trailing question mark in the data.
export function countryCodeLabel(code: string) {
  return code.replace(/\?$/, '*')
}

export function normalize(value: string) {
  return value.trim().toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '')
}
