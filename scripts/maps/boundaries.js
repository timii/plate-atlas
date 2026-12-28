import { readFileSync } from 'node:fs'
import { unzipSync } from 'fflate'

// COD place codes are source IDs, not registration numbers. Check names independently.
const spellings = {
  dz: {
    Bashar: 'Béchar',
    Tinduf: 'Tindouf',
    Tilimsen: 'Tlemcen',
    'Bordj Badji Mokhtar': 'Bordj Baji Mokhtar',
    Timimoune: 'Timimoun',
  },
  rmm: { Timbuktu: 'Tombouctou', Taoudenni: 'Taoudeni' },
  kz: { 'Abay Region': 'Abai Region', 'Jambyl Region': 'Zhambyl Region' },
}
const normalize = (name) => name.normalize('NFD').replace(/\p{M}/gu, '')
const existing = (key) => JSON.parse(readFileSync('src/data/maps/' + key + '.json'))

function administrativeLayer(iso, key, longitudeScale, source, project, entries) {
  const name = iso + '_admin1.geojson'
  const zip = unzipSync(source(iso + '_admin_boundaries.geojson.zip'), {
    filter: (file) => file.name === name,
  })
  const { features } = JSON.parse(new TextDecoder().decode(zip[name]))
  const byName = new Map(
    entries.map(({ code, name }) => {
      const area = name.split(' (')[0]
      return [normalize(key === 'rmm' ? area.replace(/ (District|Region)$/, '') : area), code]
    }),
  )
  const seen = new Set()
  for (const feature of features) {
    const { adm1_name: place, adm1_pcode: id } = feature.properties
    const code = byName.get(normalize(spellings[key][place] ?? place))
    if (!code || seen.has(code)) throw new Error('Unmatched or duplicate area ' + place)
    seen.add(code)
    feature.properties = { id, codes: [code] }
  }
  if (seen.size !== entries.length) throw new Error('Missing boundaries for ' + key)
  const { layer } = project(features, longitudeScale)

  // Existing deep links use the shape index. Keep that order and append newly located codes.
  const order = new Set(existing(key).shapes.map((s) => s.codes[0]))
  for (const { code } of entries) order.add(code)
  const shapes = new Map(layer.shapes.map((s) => [s.codes[0], s]))
  layer.shapes = Array.from(order, (code) => {
    const shape = shapes.get(code)
    if (!shape) throw new Error('Lost boundary for ' + code)
    const { path, x, y, r, codes } = shape
    return { codes, path, x, y, r }
  })
  return layer
}

const overseas = { 'FR-GP': '971', 'FR-MQ': '972', 'FR-GF': '973', 'FR-RE': '974', 'FR-YT': '976' }

async function france(records, project) {
  const { width, shapes } = existing('f')
  const mainland = shapes.filter((s) => !Object.values(overseas).includes(s.codes[0]))
  if (mainland.length !== 96) throw new Error('Unexpected base map for France')
  const parts = new Map()
  for await (const { geometry, properties } of records(
    'ne.zip',
    'ne_10m_admin_1_states_provinces',
  )) {
    const code = overseas[properties.iso_3166_2?.replaceAll('\0', '')]
    if (!code) continue
    const feature = { type: 'Feature', geometry, properties: { id: code, codes: [code] } }
    parts.set(code, project([feature], Math.cos((properties.latitude * Math.PI) / 180)).layer)
  }
  // Separate, independently scaled insets below Corsica, ordered by department number.
  const size = width / Object.keys(overseas).length
  const top = 4000
  const insets = Object.values(overseas).map((code, index) => {
    const layer = parts.get(code)
    if (!layer) throw new Error('Missing French overseas department ' + code)
    const [shape] = layer.shapes
    const scale = (0.78 * size) / Math.max(layer.width, layer.height)
    const x = (n) => Math.round(size * (index + 0.5) + scale * (n - layer.width / 2))
    const y = (n) => Math.round(top + size / 2 + scale * (n - layer.height / 2))
    return {
      codes: [code],
      inset: true,
      path: shape.path.replace(/(\d+) (\d+)/g, (_, a, b) => x(a) + ' ' + y(b)),
      x: x(shape.x),
      y: y(shape.y),
      r: Math.floor(scale * shape.r),
    }
  })
  return { width, height: top + size, shapes: mainland.concat(insets) }
}

export async function boundaries(source, records, project, atlas, output) {
  for (const [iso, key, scale] of [
    ['dza', 'dz', 0.88],
    ['mli', 'rmm', 0.96],
    ['kaz', 'kz', 0.67],
  ]) {
    output(key, administrativeLayer(iso, key, scale, source, project, atlas(key)))
  }
  output('f', await france(records, project))
}
