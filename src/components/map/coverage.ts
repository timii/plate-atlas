import type { ICountryDetailCodesWithFormat } from '@/models/country.model'
import type { MapLayer, LocalLayers } from './layers'

export type Coverage = 'boundary' | 'marker' | 'parent' | 'historical' | 'special' | 'unresolved'

// One result per code, even when several towns share a series. A parent outline
// provides context for local codes but does not locate them.
export function codeCoverage(
  details: ICountryDetailCodesWithFormat,
  country: MapLayer,
  layers: LocalLayers,
): Map<string, Coverage> {
  const local = new Set(Object.values(details.groups ?? {}).flat())
  const locations = new Map<string, 'boundary' | 'marker'>()
  for (const layer of [country, ...Object.values(layers)]) {
    for (const shape of layer.shapes) {
      for (const code of shape.codes) {
        locations.set(code, shape.path ? 'boundary' : 'marker')
      }
    }
  }

  const coverage = new Map<string, Coverage>()
  for (const { code, kind } of details.entries) {
    if (kind === 'reference') continue
    coverage.set(code, locations.get(code) ?? kind ?? (local.has(code) ? 'parent' : 'unresolved'))
  }
  return coverage
}

export function countCoverage(
  coverage: Map<string, Coverage>,
  codes: Iterable<string> = coverage.keys(),
) {
  const counts = { boundary: 0, marker: 0, parent: 0, historical: 0, special: 0, unresolved: 0 }
  for (const code of codes) {
    const kind = coverage.get(code)
    if (kind) counts[kind]++
  }
  return counts
}
