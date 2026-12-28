// One result per code, even when several towns share a series. A parent outline
// provides context for local codes but does not locate them.
export function codeCoverage(details, country, layers) {
  const local = new Set(Object.values(details.groups ?? {}).flat())
  const locations = new Map()
  for (const layer of [country, ...Object.values(layers)]) {
    for (const shape of layer.shapes) {
      for (const code of shape.codes) {
        locations.set(code, shape.path ? 'boundary' : 'marker')
      }
    }
  }

  return new Map(
    details.entries
      .filter((entry) => entry.kind !== 'reference')
      .map(({ code, kind }) => [
        code,
        locations.get(code) ?? kind ?? (local.has(code) ? 'parent' : 'unresolved'),
      ]),
  )
}

export function countCoverage(coverage, codes = coverage.keys()) {
  const counts = { boundary: 0, marker: 0, parent: 0, historical: 0, special: 0, unresolved: 0 }
  for (const code of codes) counts[coverage.get(code)]++
  return counts
}
