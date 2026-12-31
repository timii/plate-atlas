import type { MapLayer, MapShape } from '../../src/components/map/layers'
import { legacyCodes, readMap } from '../data'
import { adminFeatures, atlas, output, records } from './io'
import { project } from './geometry'

// COD place codes are source IDs, not registration numbers. Check names independently.
const spellings: Record<string, Record<string, string>> = {
  dz: {
    Bashar: 'Béchar',
    Tinduf: 'Tindouf',
    Tilimsen: 'Tlemcen',
    'Bordj Badji Mokhtar': 'Bordj Baji Mokhtar',
    Timimoune: 'Timimoun',
  },
  rmm: { Timbuktu: 'Tombouctou', Taoudenni: 'Taoudeni' },
  kz: { 'Abay Region': 'Abai Region', 'Jambyl Region': 'Zhambyl Region' },
  kg: {
    'Bishkek (city)': 'Bishkek',
    'Osh (city)': 'Osh',
    Osh: 'Osh Region',
    Chui: 'Chuy Region',
  },
  kh: { 'Mondul Kiri': 'Mondulkiri', 'Ratanak Kiri': 'Ratanakiri', Siemreap: 'Siem Reap' },
  lao: {
    Louangnamtha: 'Luang Namtha',
    Oudomxai: 'Oudomxay',
    Louangphabang: 'Luang Prabang',
    Houaphan: 'Houaphanh',
    Xaignabouly: 'Xaignabouli',
    Xiengkhouang: 'Xiangkhouang',
    Vientiane: 'Vientiane Province',
    Khammouan: 'Khammouane',
    Champasack: 'Champasak',
    Xaisomboon: 'Xaisomboun',
  },
  wag: {
    'Banjul City Council': 'Banjul',
    'Kanifing Municipal Council': 'Kanifing Municipality',
    'Central River South': 'Central River Region',
    'Central River North': 'Central River Region',
  },
  yar: {
    "Sana'a City": 'Sanaa',
    "Sana'a": 'Sanaa Governorate',
    "Ta'iz": 'Taiz',
    'Al Hodeidah': 'Al Hudaydah',
    Hadramawt: 'Hadhramaut',
    "Sa'dah": 'Saada',
    Lahj: 'Lahij',
    "Ma'rib": 'Marib',
    'Al Maharah': 'Al Mahrah',
    "Ad Dali'": 'Dhale',
  },
  ua: {
    'Autonomous Republic of Crimea': 'Crimea',
    Vinnytska: 'Vinnytsia Oblast',
    Volynska: 'Volyn Oblast',
    Dnipropetrovska: 'Dnipropetrovsk Oblast',
    Donetska: 'Donetsk Oblast',
    Zhytomyrska: 'Zhytomyr Oblast',
    Zakarpatska: 'Zakarpattia Oblast',
    Zaporizka: 'Zaporizhia Oblast',
    'Ivano-Frankivska': 'Ivano-Frankivsk Oblast',
    Kyivska: 'Kyiv Oblast',
    Kirovohradska: 'Kirovohrad Oblast',
    Luhanska: 'Luhansk Oblast',
    Lvivska: 'Lviv Oblast',
    Mykolaivska: 'Mykolaiv Oblast',
    Odeska: 'Odesa Oblast',
    Poltavska: 'Poltava Oblast',
    Rivnenska: 'Rivne Oblast',
    Sumska: 'Sumy Oblast',
    Ternopilska: 'Ternopil Oblast',
    Kharkivska: 'Kharkiv Oblast',
    Khersonska: 'Kherson Oblast',
    Khmelnytska: 'Khmelnytskyi Oblast',
    Cherkaska: 'Cherkasy Oblast',
    Chernivetska: 'Chernivtsi Oblast',
    Chernihivska: 'Chernihiv Oblast',
  },
  png: {
    'Western Province': 'Western',
    'Northern (Oro) Province': 'Oro Province',
    'East Sepik Province': 'East Sepik',
    'Chimbu (Simbu) Province': 'Chimbu',
    'West Sepik (Sandaun) Province': 'Sandaun',
  },
}
const normalize = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '')

function administrativeLayer(
  iso: string,
  key: string,
  longitudeScale: number,
  entries: ReturnType<typeof atlas>,
) {
  const byName = new Map<string, string[]>()
  for (const { code, name } of entries) {
    const place = name.split(' (')[0]
    const area = normalize(key === 'rmm' ? place.replace(/ (District|Region)$/, '') : place)
    byName.set(area, [...(byName.get(area) ?? []), code])
  }

  const previous = readMap(key).shapes
  // Predecessor and disputed series are lookup hints only. Use the COD source spellings.
  const hints: Record<string, Record<string, string>> = {
    gh: { 'Western North': 'WR', Ahafo: 'BA', 'Northern East': 'NR', Savannah: 'NR', Oti: 'VR' },
    png: { 'Enga Province': 'H', 'Western Highlands Province': 'H' },
  }
  const relatedById = new Map<string, string[]>()
  const features = adminFeatures(iso).map((feature) => {
    const { adm1_name: place, adm1_pcode: id } = feature.properties
    const suffix = ['gh', 'kg', 'wag'].includes(key) ? ' Region' : ''
    const area = spellings[key]?.[place] ?? place + suffix
    const codes = byName.get(normalize(area)) ?? []
    if (!codes.length) {
      const hint = hints[key]?.[place]
      if (!hint) throw new Error('Unmatched area ' + place)
      relatedById.set(id, [hint])
    }
    const name = place === 'Northern East' ? 'North East' : place.replace(/ Province$/, '')
    // Both halves of Central River Region use CRR. Dissolve their common edge.
    return {
      ...feature,
      properties: { id: codes[0] ?? id, codes, name: codes.length ? undefined : name },
    }
  })
  const { layer } = project(features, longitudeScale)
  const matched = new Set(layer.shapes.flatMap((s) => s.codes))
  for (const { code } of entries) {
    if (!matched.has(code) && !(key === 'png' && code === 'H'))
      throw new Error('Missing boundary for ' + key + '/' + code)
  }

  // Keep old shape URLs stable. Brong-Ahafo has split into three regions.
  const legacy: Record<string, string> = key === 'ua' ? legacyCodes() : {}
  const identity = (s: MapShape) => s.codes[0] ?? s.name ?? s.id ?? ''
  const order = new Map(
    previous.map((s, i) => {
      const value = identity(s)
      const current =
        key === 'gh' && (value === 'Brong-Ahafo' || value === 'BA')
          ? 'BR'
          : (legacy[value] ?? value)
      return [current, i]
    }),
  )
  const rank = (s: MapShape) => order.get(identity(s)) ?? previous.length
  layer.shapes.sort((a, b) => rank(a) - rank(b))
  layer.shapes = layer.shapes.map((s) => {
    const old = previous[rank(s)]
    const { path, x, y, r, codes } = s
    if (!codes.length) {
      const related = s.id ? relatedById.get(s.id) : undefined
      return { codes, path, x, y, r, id: old?.id ?? s.id, name: s.name, related }
    }
    return {
      codes,
      path,
      x,
      y,
      r,
      id: old?.codes.length ? old.id : undefined,
      name: old?.codes.length ? old.name : undefined,
    }
  })
  return layer
}

export function provinceUpdates() {
  for (const [iso, key, scale] of [
    ['kgz', 'kg', 0.74],
    ['khm', 'kh', 0.98],
    ['lao', 'lao', 0.95],
    ['gha', 'gh', 0.99],
    ['png', 'png', 0.99],
    ['gmb', 'wag', 0.97],
    ['yem', 'yar', 0.97],
    ['ukr', 'ua', 0.66],
  ] as const) {
    const entries = atlas(key).filter((entry) => entry.kind !== 'historical')
    output(key, administrativeLayer(iso, key, scale, entries))
  }
}

const overseas: Record<string, string> = {
  'FR-GP': '971',
  'FR-MQ': '972',
  'FR-GF': '973',
  'FR-RE': '974',
  'FR-YT': '976',
}

async function france() {
  const { width, shapes } = readMap('f')
  const mainland = shapes.filter((s) => !Object.values(overseas).includes(s.codes[0]))
  if (mainland.length !== 96) throw new Error('Unexpected base map for France')
  const parts = new Map<string, MapLayer>()
  for await (const { geometry, properties } of records(
    'ne.zip',
    'ne_10m_admin_1_states_provinces',
  )) {
    const code = overseas[properties.iso_3166_2?.replaceAll('\0', '')]
    if (!code) continue
    const feature = { type: 'Feature' as const, geometry, properties: { id: code, codes: [code] } }
    parts.set(
      code,
      project([feature], Math.cos((Number(properties.latitude) * Math.PI) / 180)).layer,
    )
  }
  // Separate, independently scaled insets below Corsica, ordered by department number.
  const size = width / Object.keys(overseas).length
  const top = 4000
  const insets = Object.values(overseas).map((code, index) => {
    const layer = parts.get(code)
    if (!layer) throw new Error('Missing French overseas department ' + code)
    const [shape] = layer.shapes
    if (!shape.path) throw new Error('Missing department outline ' + code)
    const scale = (0.78 * size) / Math.max(layer.width, layer.height)
    const x = (n: number) => Math.round(size * (index + 0.5) + scale * (n - layer.width / 2))
    const y = (n: number) => Math.round(top + size / 2 + scale * (n - layer.height / 2))
    return {
      codes: [code],
      inset: true,
      path: shape.path.replace(
        /(\d+) (\d+)/g,
        (_, a: string, b: string) => x(Number(a)) + ' ' + y(Number(b)),
      ),
      x: x(shape.x),
      y: y(shape.y),
      r: Math.floor(scale * shape.r),
    }
  })
  return { width, height: top + size, shapes: mainland.concat(insets) }
}

export async function boundaries() {
  for (const [iso, key, scale] of [
    ['dza', 'dz', 0.88],
    ['mli', 'rmm', 0.96],
    ['kaz', 'kz', 0.67],
  ] as const) {
    output(key, administrativeLayer(iso, key, scale, atlas(key)))
  }
  output('f', await france())
}
