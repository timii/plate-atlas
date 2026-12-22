/// <reference types="vite/client" />

declare module 'virtual:plate-index' {
  const index: Record<
    string,
    (import('./src/models/country.model').ICountryDetailCode & {
      short?: string
      local?: string
    })[]
  >
  export default index
}
