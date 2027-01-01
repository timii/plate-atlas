/// <reference types="vite/client" />

declare const __APP_VERSION__: string
declare const __BUILD_TIME__: string
declare const __COUNTRY_IMAGES__: Record<string, string[]>
declare const __PHOTO_SIZES__: Record<string, [number, number?]>
declare const __IMAGE_REVISIONS__: Record<string, string>

declare module 'virtual:plate-index' {
  const index: Record<string, import('./src/models/country.model').ICountryDetailCode[]>
  export default index
}

declare module 'virtual:plate-places' {
  const places: Record<string, Record<string, { short?: string; local: string }>>
  export default places
}
