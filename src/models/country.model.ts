import type { RegionalPlates } from '@/utils/standardPlate'

export interface ICountry {
  code: string // country code (such as "A" for Austria)
  country: string // country name
  // TODO: replace with array of continents for countries such as Turkey that are a part of both Europe and Asia
  continent: string // continent name the country is in
  fromYear: string // year the country code was introduced
  previousCodes: string // list of previously used country codes
  notes: string // extra notes about the country
  flagThumb: string // small version of the country flag
  flag: string // "normal" sized version of the flag
  flagThumbLocal?: string // relative local path for the overview flag thumb
  flagLocal?: string // relative local path for the full flag image
}

export interface ICountryData {
  lastUpdate: string // calendar date of the last dataset change
  countries: ICountry[] // list of countries
}

export interface ICountryDetailExampleImage {
  areaCode?: string // link a pictured series only when the current code is known
  title?: string
  url: string
  thumbLocal?: string // relative local path for the detail card image
  fullSizeLocal?: string // relative local path for the detail preview image
}

// Example groups can stand alone or accompany a regional code table.
export interface ICountryDetailExampleImages {
  category: string // category name of the example images (something like "current" or "used from YEAR to YEAR")
  images: ICountryDetailExampleImage[] // list of example license plates (as urls of images + optional title) that fit into the category
}

// used for countries that have regions/areas in their license plates
export interface ICountryDetailCode {
  alias?: string
  successors?: string[] // current codes for areas formerly covered by this series
  contextState?: string // state authority shown for orientation only
  kind?: 'historical' | 'special' | 'reference'
  code: string // area/region code (such as "A" for Augsburg in Germany)
  name: string // name of the area/region
}

export interface ICountryDetailCodesWithFormat {
  illustrations?: RegionalPlates
  format: string // description of where the regional identifier appears on the plate
  entries: ICountryDetailCode[] // list of area/region codes for the country
  groups?: Record<string, string[]> // parent code, prefix or outline ID to local identifiers
  examples?: ICountryDetailExampleImages[]
}

export type ICountryDetails = ICountryDetailCodesWithFormat | ICountryDetailExampleImages[]

export function isOfTypeExampleImages(
  data: ICountryDetails,
): data is ICountryDetailExampleImages[] {
  return (
    Array.isArray(data) &&
    data.length > 0 &&
    data.every(
      (item) => !!item && typeof item === 'object' && 'category' in item && 'images' in item,
    )
  )
}

export function isOfTypeCodes(data: ICountryDetails): data is ICountryDetailCodesWithFormat {
  return (
    !!data &&
    typeof data === 'object' &&
    'format' in data &&
    typeof data.format === 'string' &&
    'entries' in data &&
    Array.isArray(data.entries) &&
    data.entries.length > 0 &&
    data.entries.every(
      (item) => !!item && typeof item === 'object' && 'code' in item && 'name' in item,
    )
  )
}
