// Run from the repository root with the public extracts listed in README.md.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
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

async function regions(key, features, identify, groups, scale, shapeIds = {}) {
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
    const name = code
      ? names.get(code)
      : f.properties.shapeName || f.properties.N03_004 || f.properties.name?.replaceAll('\0', '')
    // Only the earlier Croatian schedule lists these municipalities under ŽU.
    const related =
      key === 'hr' && !code && ['Općina Gunja', 'Općina Vrbanja'].includes(name)
        ? ['ŽU']
        : undefined
    polygons.push({
      ...f,
      properties: { id: shapeIds[code] ?? (code || id), name, codes: code ? [code] : [], related },
    })
  }
  if (byId.size) throw new Error('Unmatched municipality ' + [...byId.keys()][0])
  output(key, project(polygons, scale).layer)
}

function locations() {
  const world = JSON.parse(source('world.geojson')).features
  const iso = {
    s: 'SWE',
    bru: 'BRN',
    al: 'ALB',
    uk: 'GBR',
    n: 'NOR',
    nam: 'NAM',
    gr: 'GRC',
    rl: 'LBN',
    ci: 'CIV',
    rks: 'KOS',
    lar: 'LBY',
  }
  for (const [key, places] of Object.entries(config('places'))) {
    const country = world.find((f) => f.properties.ADM0_A3 === iso[key])
    // Include Svalbard at its actual latitude. Exclude Jan Mayen and Bouvet Island.
    const coordinates = polygons(country.geometry).filter(
      (p) => key !== 'n' || (p[0][0][1] > 57 && p[0][0][0] > 0),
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

function writeRegions(key, layers) {
  const dir = 'src/data/subregions'
  mkdirSync(dir, { recursive: true })
  const lines = Object.entries(layers).map(
    ([id, layer]) => JSON.stringify(id) + ':' + JSON.stringify(layer),
  )
  writeFileSync(join(dir, key + '.json'), '{\n' + lines.join(',\n') + '\n}\n')
}

function poland() {
  const assignments = config('powiats')
  const features = JSON.parse(source('powiaty.json')).features
  // The first two TERYT digits identify the voivodeship.
  const prefixes = ['D', 'C', 'L', 'F', 'E', 'K', 'W', 'O', 'R', 'B', 'G', 'S', 'T', 'N', 'P', 'Z']
  const layers = {}
  for (const [index, prefix] of prefixes.entries()) {
    const counties = features
      .filter((f) => Number(f.properties.JPT_KOD_JE.slice(0, 2)) === (index + 1) * 2)
      .map((f) => {
        const id = f.properties.JPT_KOD_JE
        const codes = assignments[id]
        const name = codes.length ? undefined : f.properties.JPT_NAZWA_.replace(/^powiat /, '')
        // Warsaw's registration schedule assigns multiple series to the city as a whole.
        const city = id === '1465' ? 'Warsaw' : undefined
        return { ...f, properties: { id, codes, name, city } }
      })
    layers[prefix] = project(counties, 0.62).layer
  }
  writeRegions('pl', layers)
}

function townLayer(feature, prefix, places, scale) {
  const { layer, point } = project([{ ...feature, properties: { id: prefix, codes: [] } }], scale)
  const shapes = Object.entries(places[prefix]).map(([name, [id, lon, lat, codes]]) => {
    const [x, y] = point([lon, lat])
    return { id: String(id), name, codes, x, y, r: 0 }
  })
  return { ...layer, outline: layer.shapes[0].path, shapes }
}

function localOutlines() {
  const places = config('child-places')
  const { features } = JSON.parse(source('NPL.geojson'))
  const layers = {}
  // The survey uses the provisional names Biratnagar and Janakpur.
  for (const [prefix, province] of Object.entries({
    KOSHI: 'Biratnagar',
    BAGMATI: 'Bagmati',
    MADHESH: 'Janakpur',
    SUDURPASHCHIM: 'Sudurpaschim',
  })) {
    const feature = features.find((f) => f.properties.shapeName === province)
    if (!feature) throw new Error('Missing province ' + province)
    layers[prefix] = townLayer(feature, prefix, places, 0.88)
  }
  writeRegions('nep', layers)

  const hebron = JSON.parse(source('PSE.geojson')).features.find(
    (f) => f.properties.shapeISO === 'PS-HBN',
  )
  if (!hebron) throw new Error('Missing Hebron governorate')
  writeRegions('ps', { L: townLayer(hebron, 'L', places, 0.85) })
}

async function localTowns() {
  const places = config('child-places')
  // The atlas keys identify registration groups. ISO codes select the context outline.
  const regions = {
    'MY-02': ['mal', 'K', 1],
    'MY-12': ['mal', 'S', 1],
    'MY-13': ['mal', 'Q', 1],
    'ZA-WC': ['za', 'WP', 0.84],
    'IN-MH': ['ind', 'MH', 0.94],
    'IN-DL': ['ind', 'DL', 0.88],
    'IN-TN': ['ind', 'TN', 0.96],
    'IN-RJ': ['ind', 'RJ', 0.96],
    'IN-KL': ['ind', 'KL', 0.98],
    'NG-OG': ['wan', 'OGUN', 1],
    'NG-OY': ['wan', 'OYO', 1],
    'NG-RI': ['wan', 'RIVERS', 1],
    'NG-LA': ['wan', 'LAGOS', 0.99],
    'NG-FC': ['wan', 'FEDERAL CAPITAL TERRITORY', 0.99],
    'ID-NT': ['ri', 'IDN-1235', 0.99],
    'ID-KI': ['ri', 'IDN-1185', 1],
    'ID-PA': ['ri', 'IDN-558', 1],
    'ID-PB': ['ri', 'IDN-1933', 1],
    'ID-BT': ['ri', 'IDN-1226', 0.99],
    'ID-NB': ['ri', 'IDN-555', 0.99],
    'ID-SN': ['ri', 'IDN-1236', 1],
    'ID-SA': ['ri', 'IDN-513', 1],
    'ID-SU': ['ri', 'IDN-381', 1],
    'ID-JI': ['ri', 'IDN-1233', 0.99],
    'ID-JT': ['ri', 'IDN-1224', 0.99],
    'ID-JB': ['ri', 'IDN-1223', 0.99],
  }
  const layers = {}
  for await (const f of records('ne.zip', 'ne_10m_admin_1_states_provinces')) {
    const region = regions[f.properties.iso_3166_2?.replaceAll('\0', '')]
    if (!region) continue
    const [key, prefix, scale] = region
    layers[key] ??= {}
    layers[key][prefix] = townLayer(f, prefix, places, scale)
  }
  for (const [key, prefix] of Object.values(regions)) {
    if (!layers[key]?.[prefix]) throw new Error('Missing regional outline ' + prefix)
  }
  for (const [key, local] of Object.entries(layers)) writeRegions(key, local)
}

const myanmarRegions = {
  KCN: ['MMR.001'],
  KYH: ['MMR.002'],
  KYN: ['MMR.003'],
  CHN: ['MMR.004'],
  SGG: ['MMR.005'],
  TNI: ['MMR.006'],
  BGO: ['MMR.007', 'MMR.008'],
  MGY: ['MMR.009'],
  MDY: ['MMR.010'],
  MON: ['MMR.011'],
  RKE: ['MMR.012'],
  YGN: ['MMR.013'],
  SHN: ['MMR.014', 'MMR.015', 'MMR.016'],
  AYY: ['MMR.017'],
  NPW: ['MMR.018'],
}

function townships() {
  const file = 'mmr_admin3.geojson'
  const extract = unzipSync(source('mmr.zip'), { filter: (f) => f.name === file })
  const districts = JSON.parse(new TextDecoder().decode(extract[file])).features
  const assignments = new Map([
    ['MMR.013.002.011', 'YGN-13'],
    ['MMR.013.004.011', 'YGN-38'],
    ['MMR.010.001.007', 'MDY-17'],
    ['MMR.017.001.001', 'AYY-5'],
    ['MMR.007.002.001', 'BGO-2'],
    ['MMR.004.003.001', 'CHN-9'],
    ['MMR.001.001.001', 'KCN-16'],
    ['MMR.002.001.001', 'KYH-7'],
    ['MMR.003.001.001', 'KYN-4'],
    ['MMR.010.001.006', 'MDY-18'],
    ['MMR.009.001.001', 'MGY-12'],
    ['MMR.011.001.001', 'MON-4'],
    ['MMR.018.002.001', 'NPW-1'],
    ['MMR.012.001.001', 'RKE-5'],
    ['MMR.005.003.001', 'SGG-28'],
    ['MMR.014.001.001', 'SHN-18'],
    ['MMR.006.001.001', 'TNI-3'],
  ])
  const layers = {}
  for (const [prefix, provinces] of Object.entries(myanmarRegions)) {
    // Keep the rest of the region as context without inferring any township numbers.
    const features = districts.filter((f) => provinces.includes(f.properties.adm1_pcode))
    const { layer } = project(
      features.map((f) => {
        const { adm3_pcode: id, adm3_name: name } = f.properties
        const code = assignments.get(id)
        const properties = code ? { id, name, codes: [code] } : { id: 'context', codes: [] }
        return { ...f, properties }
      }),
      0.94,
    )
    const shapes = layer.shapes.filter((shape) => shape.codes.length)
    for (const [id, code] of assignments) {
      if (code.startsWith(prefix) && !shapes.some((shape) => shape.id === id)) {
        throw new Error('Missing township ' + id)
      }
    }
    // Frame the documented townships so distant islands do not shrink the targets.
    const points = shapes.flatMap((s) => [...s.path.matchAll(/(\d+) (\d+)/g)])
    const xs = points.map((m) => Number(m[1]))
    const ys = points.map((m) => Number(m[2]))
    const left = Math.min(...xs)
    const top = Math.min(...ys)
    const width = Math.max(...xs) - left
    const height = Math.max(...ys) - top
    const pad = Math.round(Math.max(width, height) * 0.3)
    const frame = [left - pad, top - pad, width + 2 * pad, height + 2 * pad]
    const outline = layer.shapes.find((shape) => shape.id === 'context').path
    layers[prefix] = { ...layer, shapes, outline, frame }
  }
  writeRegions('mya', layers)
}

async function capitals() {
  const file = 'mmr_admin1.geojson'
  const extract = unzipSync(source('mmr.zip'), { filter: (f) => f.name === file })
  await regions(
    'mya',
    JSON.parse(new TextDecoder().decode(extract[file])).features,
    (p) => p.adm1_pcode,
    myanmarRegions,
    0.94,
    // Preserve the shape links from the earlier 14-region map.
    Object.fromEntries(
      'RKE CHN KCN SGG SHN KYH KYN MON TNI AYY YGN BGO MGY MDY'
        .split(' ')
        .map((code, index) => [code, String(index)]),
    ),
  )

  // Reuse the rectangular projection of the existing Natural Earth layers.
  const places = {
    BLZ: [
      'bh',
      [
        ['Belmopan', 3582672, -88.76401, 17.25376, ['BMP']],
        ['Belize City', 3582677, -88.19756, 17.49952, ['BC']],
        ['Benque Viejo del Carmen', 3582662, -89.13917, 17.075, ['BVO']],
        ['Dangriga', 3582228, -88.23313, 16.9697, ['DGA']],
        ['Punta Gorda', 3581398, -88.8097, 16.09835, ['PG']],
        ['Santa Elena', 3581143, -89.05462, 17.16142, ['SE']],
        ['San Ignacio', 3581194, -89.0696, 17.1588, ['SI']],
        ['San Pedro', 3581164, -87.9659, 17.91598, ['SP']],
      ],
    ],
    TKM: [
      'tm',
      [
        ['Ashgabat', 162183, 58.38333, 37.95, ['AG']],
        ['Arkadag', 13526673, 58.06777, 38.06969, ['AK']],
      ],
    ],
    AGO: ['ang', [['Lobito', 3347939, 13.53601, -12.3644, ['LTO']]]],
    COG: [
      'rcb',
      [
        ['Nkayi', 8521334, 13.2859, -4.18396, ['1']],
        ['Ouesso', 2255564, 16.05167, 1.61361, ['3']],
        ['Dolisie', 2258261, 12.66664, -4.19834, ['10']],
        ['Mossendjo', 2256895, 12.70423, -2.94968, ['15']],
      ],
    ],
    PRK: [
      'prk',
      [
        ['Nampo', 1873757, 125.40778, 38.7375, ['남포']],
        ['Kaesong', 1876373, 126.55444, 37.97083, ['개성']],
      ],
    ],
    IRQ: ['irq', [['Halabja', 96205, 45.98611, 35.17778, ['23']]]],
    IDN: [
      'ri',
      [
        ['Jakarta', 1642911, 106.84513, -6.21462, ['B']],
        ['Tangerang', 1625084, 106.63, -6.17806, ['B']],
        ['South Tangerang', 8581443, 106.71789, -6.28862, ['B']],
        ['Bekasi', 1649378, 106.9896, -6.2349, ['B']],
        ['Depok', 1645524, 106.81861, -6.4, ['B']],
      ],
    ],
    MNE: [
      'mne',
      [
        ['Berane', 3199071, 19.87281, 42.84333, ['BA']],
        ['Plav', 3193228, 19.94415, 42.5969, ['PL']],
        ['Podgorica', 3193044, 19.26309, 42.44124, ['PG']],
        ['Gusinje', 3199463, 19.83389, 42.56194, ['GS']],
        ['Petnjica', 3220594, 19.96364, 42.90966, ['PT']],
        ['Tuzi', 3188584, 19.3297, 42.36578, ['TZ']],
        ['Golubovci', 3200422, 19.23104, 42.3352, ['ZT']],
      ],
    ],
    IRN: [
      'ir',
      [
        [
          'Tehran',
          112931,
          51.42151,
          35.69439,
          atlas('ir')
            .filter((e) => e.name.startsWith('Tehran City'))
            .map((e) => e.code),
        ],
      ],
    ],
  }
  const countries = new Map(Object.keys(places).map((iso) => [iso, []]))
  for await (const f of records('ne.zip', 'ne_10m_admin_1_states_provinces')) {
    countries.get(f.properties.adm0_a3)?.push(f)
  }
  // The regional view uses only three of the source governorates for its extent.
  countries.set(
    'Kurdistan',
    countries
      .get('IRQ')
      .filter((f) =>
        ['IQ-AR', 'IQ-DA', 'IQ-SU'].includes(f.properties.iso_3166_2.replaceAll('\0', '')),
      ),
  )
  places.Kurdistan = ['irq kr', places.IRQ[1]]
  for (const [iso, features] of countries) {
    const [key, towns] = places[iso]
    const layer = JSON.parse(readFileSync('src/data/maps/' + key + '.json'))
    const [west, south, east, north] = topology({
      areas: { type: 'FeatureCollection', features },
    }).bbox
    const point = ([lon, lat]) => [
      Math.round((layer.width * (lon - west)) / (east - west)),
      Math.round((layer.height * (north - lat)) / (north - south)),
    ]
    layer.shapes = layer.shapes.filter((shape) => shape.path)
    if (iso === 'MNE') {
      // These outlines predate municipal splits. Each town has its own marker.
      for (const [index, name, related] of [
        [2, 'Berane and Petnjica', ['BA', 'PT']],
        [3, 'Plav and Gusinje', ['PL', 'GS']],
        [11, 'Podgorica, Tuzi and Zeta', ['PG', 'TZ', 'ZT']],
      ]) {
        Object.assign(layer.shapes[index], { codes: [], name, related })
      }
    }
    if (iso === 'BLZ') {
      // Simplifying the narrow south of Ambergris Caye cut San Pedro out of its district.
      const district = features.find(
        (feature) => feature.properties.iso_3166_2.replaceAll('\0', '') === 'BZ-BZ',
      )
      const target = layer.shapes.find((shape) => shape.codes.includes('BZ'))
      target.path = polygons(district.geometry)
        .flat()
        .map((ring) => 'M' + ring.map(point).flat().join(' ') + 'Z')
        .join('')
    }
    for (const [name, geoname, lon, lat, codes] of towns) {
      const [x, y] = point([lon, lat])
      const id = String(geoname)
      const city = codes.length > 1 ? name : undefined
      layer.shapes.push({ id, name, city, codes, x, y, r: 0 })
    }
    output(key, layer)
  }
}

if (process.argv[3] === '--districts') {
  const { districts, mongolia } = await import('./districts.js')
  await districts(records, project, output, atlas)
  writeRegions('mgl', mongolia(source, project, output, townLayer, config('child-places')))
} else if (process.argv[3] === '--provinces') {
  const { provinceUpdates } = await import('./boundaries.js')
  provinceUpdates(source, project, atlas, output)
} else if (process.argv[3] === '--boundaries') {
  const { boundaries } = await import('./boundaries.js')
  await boundaries(source, records, project, atlas, output)
} else if (process.argv[3] === '--island-states') {
  // Match printed state names directly. Hatohobei has no general passenger series.
  for (const [key, iso] of [
    ['fsm', 'FSM'],
    ['pw', 'PLW'],
  ]) {
    const entries = new Map(atlas(key).map((entry) => [entry.code, entry]))
    const states = []
    for await (const f of records('ne.zip', 'ne_10m_admin_1_states_provinces')) {
      if (f.properties.adm0_a3.replaceAll('\0', '') !== iso) continue
      const id = f.properties.iso_3166_2.replaceAll('\0', '')
      const code = f.properties.name.replaceAll('\0', '').toUpperCase()
      const entry = entries.get(code)
      if (!entry && id !== 'PW-050') throw new Error('Unmatched state ' + id)
      const properties = entry
        ? { id, name: entry.name, codes: [entry.code] }
        : { id, name: 'Hatohobei', codes: [], noPassengerSeries: true }
      states.push({ ...f, properties })
    }
    output(key, { ...project(states, 0.99).layer, islands: true })
  }
} else if (process.argv[3] === '--townships') {
  townships()
} else if (process.argv[3] === '--towns') {
  locations()
} else if (process.argv[3] === '--local-outlines') {
  localOutlines()
} else if (process.argv[3] === '--local-towns') {
  await localTowns()
} else if (process.argv[3] === '--capitals') {
  await capitals()
} else if (process.argv[3] === '--morocco') {
  const { morocco } = await import('./morocco.js')
  morocco(source, project, writeRegions, config)
} else if (process.argv[3] === '--china') {
  const { china } = await import('./china.js')
  await china(records, project, writeRegions, config, atlas)
} else if (process.argv[3] === '--vietnam') {
  const { vietnam } = await import('./vietnam.js')
  await vietnam(records, project, output, atlas)
} else if (process.argv[3] === '--austria') {
  const { austria } = await import('./austria.js')
  austria(source, project, output)
} else if (process.argv[3] === '--balkans') {
  await croatia()
  await regions(
    'srb',
    JSON.parse(source('SRB.geojson')).features,
    (p) => p.shapeName,
    config('srb'),
    0.72,
  )
  await regions(
    'slo',
    JSON.parse(source('UPRAVNE_ENOTE.geojson')).features,
    (p) => p.NAZIV,
    config('slo'),
    0.69,
  )
  await regions(
    'nmk',
    records('ne.zip', 'ne_10m_admin_1_states_provinces'),
    (p) => (p.adm0_a3 === 'MKD' ? p.adm1_code.replaceAll('\0', '') : null),
    config('nmk'),
    0.75,
  )
} else if (process.argv[3] === '--subregions') {
  poland()
  await localTowns()
} else {
  await germany()
  await croatia()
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
}

function croatia() {
  return regions(
    'hr',
    JSON.parse(source('hr.geojson')).features,
    (p) => p.shapeID,
    config('hr'),
    0.71,
  )
}
