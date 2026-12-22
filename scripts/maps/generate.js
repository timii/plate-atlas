// Run from the repository root with the public extracts listed in README.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { unzipSync } from 'fflate'
import shapefile from 'shapefile'
import { topology } from 'topojson-server'
import { merge, mesh } from 'topojson-client'
import { presimplify, simplify } from 'topojson-simplify'
import polylabel from 'polylabel'

const directory = process.argv[2]
if (!directory) throw new Error('Provide the directory containing the boundary extracts')
const source = (name) => readFileSync(join(directory, name))
const config = (name) => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url)))
const atlas = (key) => JSON.parse(readFileSync('src/data/countries/en/' + key + '.json')).entries
const output = (key, layer) => {
  const { shapes, ...rest } = layer
  const rows = shapes.map((shape) => JSON.stringify(shape))
  writeFileSync(
    'src/data/maps/' + key + '.json',
    JSON.stringify(rest).slice(0, -1) + ',"shapes":[\n' + rows.join(',\n') + '\n]}\n',
  )
  console.log(key, shapes.length, 'shapes,', new Set(shapes.flatMap((s) => s.codes)).size, 'codes')
}

async function* records(zip, stem) {
  const entries = unzipSync(source(zip), {
    filter: (f) => [stem + '.shp', stem + '.dbf'].some((s) => f.name.endsWith(s)),
  })
  const find = (ext) => Object.entries(entries).find(([name]) => name.endsWith(ext))[1]
  const reader = await shapefile.open(find('.shp'), find('.dbf'), { encoding: 'utf-8' })
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return
    yield value
  }
}

const polygons = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)

// Dissolve shared edges before simplifying, then quantize to integer SVG coordinates.
function project(features, longitudeScale) {
  const t = topology({ areas: { type: 'FeatureCollection', features } }, 100000)
  const [west, south, east, north] = t.bbox
  const scale = 4000 / Math.max((east - west) * longitudeScale, north - south)
  const point = ([x, y]) => [
    Math.round((x - west) * longitudeScale * scale),
    Math.round((north - y) * scale),
  ]
  const line = (points) =>
    points
      .map(point)
      .map((pair) => pair.join(' '))
      .join(' ')
  const groups = new Map()
  for (const g of t.objects.areas.geometries) {
    const id = g.properties.id
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(g)
  }
  const simple = simplify(presimplify(t), 4 / (scale * scale))
  const shapes = []
  for (const group of groups.values()) {
    const geometry = merge(simple, group)
    const rings = polygons(geometry).map((p) => p.map((r) => r.map(point)))
    const anchors = rings.map((p) => polylabel(p, 1)).sort((a, b) => b.distance - a.distance)
    if (!anchors.length) throw new Error('Empty geometry ' + group[0].properties.id)
    const [x, y] = anchors[0].map(Math.round)
    const path = rings
      .flat()
      .map((r) => 'M' + r.map((p) => p.join(' ')).join(' ') + 'Z')
      .join('')
    shapes.push({ ...group[0].properties, path, x, y, r: Math.floor(anchors[0].distance) })
  }
  const layer = { width: point([east, south])[0], height: point([east, south])[1], shapes }
  if (features[0].properties.state) {
    const borders = mesh(
      simple,
      simple.objects.areas,
      (a, b) => a.properties.state !== b.properties.state,
    )
    layer.borders = borders.coordinates.map((r) => 'M' + line(r)).join('')
  }
  return { layer, point }
}

async function germany() {
  const assignments = config('districts')
  const split = new Set(
    Object.keys(assignments)
      .filter((id) => id.length === 8)
      .map((id) => id.slice(0, 5)),
  )
  const districts = new Map()
  const features = []
  for (const stem of ['VG250_KRS', 'VG250_GEM']) {
    for await (const f of records('de250.zip', stem)) {
      const { AGS, GF, GEN, BEZ, LKZ } = f.properties
      if (GF !== 4) continue
      const district = AGS.slice(0, 5)
      if (stem === 'VG250_KRS') {
        const qualified = /kreis|region|verband/i.test(GEN)
        districts.set(district, qualified ? GEN : BEZ + ' ' + GEN)
      }
      if (split.has(district) !== (stem === 'VG250_GEM')) continue
      const id = assignments[AGS] ? AGS : district
      const codes = assignments[id]
      if (!codes) throw new Error('Unknown district ' + id)
      const name = id.length === 8 ? GEN : districts.get(id)
      features.push({ ...f, properties: { id, name, state: LKZ, codes, primary: codes[0] } })
    }
  }
  const { layer } = project(features, 1)
  if (layer.shapes.length !== Object.keys(assignments).length)
    throw new Error('Unmatched German assignments')
  output('d', layer)
}

async function regions(key, features, identify, groups, scale) {
  const byId = new Map()
  for (const [code, ids] of Object.entries(groups)) {
    for (const id of ids) {
      if (byId.has(id)) throw new Error('Duplicate municipality ' + id)
      byId.set(id, code)
    }
  }
  const names = new Map(atlas(key).map((e) => [e.code, e.name]))
  const polygons = []
  for await (const f of features) {
    const id = identify(f.properties)
    if (!id) continue
    const code = byId.get(id)
    byId.delete(id)
    const name = code ? names.get(code) : f.properties.shapeName || f.properties.N03_004
    polygons.push({ ...f, properties: { id: code || id, name, codes: code ? [code] : [] } })
  }
  if (byId.size) throw new Error('Unmatched municipality ' + [...byId.keys()][0])
  output(key, project(polygons, scale).layer)
}

function locations() {
  const world = JSON.parse(source('world.geojson')).features
  const iso = { uk: 'GBR', n: 'NOR', nam: 'NAM', gr: 'GRC', rl: 'LBN', ci: 'CIV' }
  for (const [key, places] of Object.entries(config('places'))) {
    const country = world.find((f) => f.properties.ADM0_A3 === iso[key])
    // Keep the Norwegian mainland in view. Svalbard codes stay in the list.
    const coordinates = polygons(country.geometry).filter(
      (p) => key !== 'n' || (p[0][0][1] > 57 && p[0][0][1] < 72),
    )
    const geometry = { type: 'MultiPolygon', coordinates }
    const latitudes = Object.values(places).map((p) => p[2])
    const latitude = (Math.max(...latitudes) + Math.min(...latitudes)) / 2
    const { layer, point } = project(
      [{ type: 'Feature', geometry, properties: { id: key, codes: [] } }],
      Math.cos((latitude * Math.PI) / 180),
    )
    const outline = layer.shapes[0].path
    const shapes = Object.entries(places).map(([name, [geoname, lon, lat, codes]]) => {
      const [x, y] = point([lon, lat])
      return { id: String(geoname), name, codes, x, y, r: 0 }
    })
    output(key, { ...layer, outline, shapes })
  }
}

await germany()
await regions('hr', JSON.parse(source('hr.geojson')).features, (p) => p.shapeID, config('hr'), 0.71)
await regions('j', JSON.parse(source('jp.geojson')).features, (p) => p.N03_007, config('j'), 0.8)
await regions(
  'bht',
  records('ne.zip', 'ne_10m_admin_1_states_provinces'),
  (p) => (p.adm0_a3 === 'BTN' ? p.iso_3166_2.slice(3).replaceAll('\0', '') : null),
  {
    1: ['15', '11', '13', '23', '24', 'GA'],
    2: ['12', '14'],
    3: ['31', '21', '22', '34', '32', '33'],
    4: ['45', '43'],
    5: ['42', '44', '41', 'TY'],
  },
  0.89,
)
locations()
