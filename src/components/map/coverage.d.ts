import type { ICountryDetailCodesWithFormat } from '@/models/country.model'
import type { MapLayer } from './MapCanvas.vue'
import type { LocalLayers } from './layers'

export type Coverage = 'boundary' | 'marker' | 'parent' | 'historical' | 'special' | 'unresolved'

export function codeCoverage(
  details: ICountryDetailCodesWithFormat,
  country: MapLayer,
  layers: LocalLayers,
): Map<string, Coverage>

export function countCoverage(
  coverage: Map<string, Coverage>,
  codes?: Iterable<string>,
): Record<Coverage, number>
