import { type Coverage, codeCoverage, countCoverage } from '../../src/components/map/coverage'
import { galleryStatus, inventoryFor } from './inventory'
import { normalizeCountryCode } from '../../src/utils/favoriteStorage'
import { files, readDetails, readLayers, readMap, overview } from '../data'

const local = new Set(files('subregions'))
const totals = countCoverage(new Map())
const countries = []
const inventory = []
const exampleOnly = []
const gaps = []
const references = []
const outlines = []

for (const { code, country } of overview().countries) {
  const key = normalizeCountryCode(code)
  const details = readDetails(key)
  if (Array.isArray(details)) {
    const images = details.flatMap((group) => group.images)
    exampleOnly.push({
      country,
      key,
      review: galleryStatus.get(key),
      categories: details.map((group) => group.category),
      images: images.length,
      untitled: images.filter((image) => !image.title?.trim()).length,
    })
    continue
  }
  inventory.push({ key, country, ...inventoryFor(key, details) })
  const root = readMap(key)
  const layers = local.has(key) ? readLayers(key) : {}
  const coverage = codeCoverage(details, root, layers)
  const counts = countCoverage(coverage)
  for (const kind of Object.keys(totals) as Coverage[]) totals[kind] += counts[kind]
  for (const layer of [root, ...Object.values(layers)]) {
    for (const shape of layer.shapes) {
      if (shape.codes.length || shape.prefix) continue
      const status = shape.noPassengerSeries
        ? 'no passenger series'
        : shape.id && details.groups?.[shape.id]
          ? 'local'
          : shape.related
            ? 'related'
            : 'unverified'
      outlines.push({ country, id: shape.id, name: shape.name, status })
    }
  }
  countries.push({ country, ...counts })
  for (const entry of details.entries) {
    const status = coverage.get(entry.code)
    if (entry.kind === 'reference') {
      references.push({ country, code: entry.code, name: entry.name })
    } else if (status !== 'boundary' && status !== 'marker') {
      gaps.push({ country, code: entry.code, name: entry.name, status })
    }
  }
}

const unassigned = outlines.length
if (process.argv.includes('--json')) {
  console.log(
    JSON.stringify(
      { totals, unassigned, outlines, countries, inventory, exampleOnly, gaps, references },
      null,
      2,
    ),
  )
} else {
  const located = totals.boundary + totals.marker
  const total = located + gaps.length
  console.table(countries.sort((a, b) => b.unresolved - a.unresolved || b.parent - a.parent))
  console.table([totals])
  console.log(
    'Parents with at least one ordinary local entry. Office inventories can still be partial.',
  )
  console.table(
    inventory.flatMap(({ country, groups, local, scope }) =>
      scope
        ? [
            {
              country,
              parents: scope.parents,
              represented: groups,
              local,
            },
          ]
        : [],
    ),
  )
  const undocumented = inventory.filter((row) => !row.source).length
  console.log(
    `${undocumented} indexed directories have no linked source note. See --json for details.`,
  )
  console.log(
    `${exampleOnly.length} example-only galleries excluded from registration totals. See --json for the inventory.`,
  )
  console.log(`${references.length} reference entries excluded from registration totals.`)
  console.log(`${located}/${total} codes located, ${gaps.length} without a direct location.`)
  const unverified = outlines.filter((shape) => shape.status === 'unverified').length
  console.log(
    `${unassigned} outlines without a direct code, ${unverified} unverified. See --json for details.`,
  )
}
