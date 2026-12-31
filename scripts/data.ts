import { readFileSync, readdirSync } from 'node:fs'
import type { LocalLayers, MapLayer } from '../src/components/map/layers'
import type { ICountryData, ICountryDetails } from '../src/models/country.model'
import type { StandardPlate } from '../src/utils/standardPlate'

const data = (path: string) => new URL('../src/data/' + path, import.meta.url)

function read<T>(path: string): T {
  return JSON.parse(readFileSync(data(path + '.json'), 'utf8'))
}

export function files(directory: string) {
  return readdirSync(data(directory))
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.replace(/\.json$/, ''))
}

export const overview = () => read<ICountryData>('current-license-plates')
export const readDetails = (key: string) => read<ICountryDetails>('countries/en/' + key)
export const readMap = (key: string) => read<MapLayer>('maps/' + key)
export const readLayers = (key: string) => read<LocalLayers>('subregions/' + key)
export const illustrations = (continent: string) =>
  read<Record<string, StandardPlate>>('plates/' + continent.toLowerCase())
export const legacyCodes = () => read<Record<string, string>>('ua-legacy')

export function readDirectory(key: string) {
  const country = readDetails(key)
  if (Array.isArray(country)) throw new Error('Expected regional codes for ' + key)
  return country
}

export function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Missing expected fixture value')
  return value
}
