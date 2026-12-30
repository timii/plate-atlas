/// <reference types="vite/client" />

declare const __APP_VERSION__: string
declare const __BUILD_TIME__: string
declare const __IMAGE_REVISIONS__: Record<string, string>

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
