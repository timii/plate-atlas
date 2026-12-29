import { readFileSync, readdirSync } from 'node:fs'
import { codeCoverage, countCoverage } from '../../src/components/map/coverage.js'

const data = (path) => new URL('../../src/data/' + path, import.meta.url)
const read = (file) => JSON.parse(readFileSync(data(file + '.json'), 'utf8'))
const local = new Set(readdirSync(data('subregions')))
const totals = countCoverage(new Map())
const countries = []
const exampleOnly = []
const gaps = []
const references = []
let unassigned = 0

for (const { code, country } of read('current-license-plates').countries) {
  const key = code.toLowerCase().replace(/\?$/, '')
  const details = read('countries/en/' + key)
  if (Array.isArray(details)) {
    const images = details.flatMap((group) => group.images)
    exampleOnly.push({
      country,
      key,
      categories: details.map((group) => group.category),
      images: images.length,
      untitled: images.filter((image) => !image.title?.trim()).length,
    })
    continue
  }
  const root = read('maps/' + key)
  const layers = local.has(key + '.json') ? read('subregions/' + key) : {}
  const coverage = codeCoverage(details, root, layers)
  const counts = countCoverage(coverage)
  for (const kind of Object.keys(totals)) totals[kind] += counts[kind]
  for (const layer of [root, ...Object.values(layers)]) {
    unassigned += layer.shapes.filter((shape) => !shape.codes.length && !shape.prefix).length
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

if (process.argv.includes('--json')) {
  console.log(
    JSON.stringify({ totals, unassigned, countries, exampleOnly, gaps, references }, null, 2),
  )
} else {
  const located = totals.boundary + totals.marker
  const total = located + gaps.length
  console.table(countries.sort((a, b) => b.unresolved - a.unresolved || b.parent - a.parent))
  console.table([totals])
  console.log(
    `${exampleOnly.length} example-only galleries excluded from registration totals. See --json for the inventory.`,
  )
  console.log(`${references.length} geographic references excluded from registration totals.`)
  console.log(`${located}/${total} codes located, ${gaps.length} without a direct location.`)
  console.log(
    `${unassigned} unassigned outlines counted separately. Use --json for individual codes.`,
  )
}
