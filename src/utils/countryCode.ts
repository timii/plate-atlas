// The atlas marks internal identifiers with a trailing question mark in the data.
export function countryCodeLabel(code: string) {
  return code.replace(/\?$/, '*')
}
