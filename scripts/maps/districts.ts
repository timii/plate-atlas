import type { LocalLayers } from '../../src/components/map/layers'
import { records, atlas, output, adminFeatures } from './io'
import { project, townLayer, type MappedArea } from './geometry'
import { type Assignments, type LocalPlaces } from './config'

// Published shape links used array positions, except for four Sardinian outlines.
// Keep those IDs independent of the order and numbering in later releases.
const italyCodes = (
  'AO VB VA CO SO BZ IM CN TO RN PU BL UD GO TS VE PD RO FE RA FC AN MC FM AP TE PE CH ' +
  'CB FG BT BA BR LE TA MT CS KR CZ RC VV PZ SA NA CE LT Roma VT GR LI PI LU MS SP GE SV ' +
  'TP ME PA AG CL RG SR CT SU SS NU OT OR VS CA OG EN BN AT BG BS CR MN MI LC MB LO SI ' +
  'AR FI VC PV RI NO AL TN VI VR TV PC PR RE MO BO PT TR PG FR AV AQ PN IS BI PO'
).split(' ')
const sardinia: Record<string, string> = {
  SU: 'ITA-5371',
  OT: 'ITA-5375',
  VS: 'ITA-5372',
  OG: 'ITA-5377',
}
const mongoliaCodes = 'ДО БӨ ХО СҮ ДГ ГА БХ ӨМ ХӨ БУ УВ СЭ ЗА ХЭ ДА ТӨ АР ОР ДУ ӨВ ГС УА'.split(' ')

function publishedId(codes: string[], code: string) {
  const index = codes.indexOf(code)
  if (index < 0) throw new Error('Missing published shape ID for ' + code)
  return String(index)
}

// Natural Earth's subdivision IDs are not necessarily what was printed on a plate.
interface HistoricalRegion {
  key: string
  scale: number
  codes?: Assignments
}
const historical: Record<string, HistoricalRegion> = {
  ES: { key: 'e', scale: 0.79, codes: { GI: ['GI', 'GE'], OR: ['OU', 'OR'], PM: ['IB', 'PM'] } },
  GA: { key: 'g', scale: 1 },
  LS: { key: 'ls', scale: 0.87 },
  LT: {
    key: 'lt',
    scale: 0.58,
    codes: {
      AL: ['A'],
      TA: ['J'],
      KU: ['K'],
      KL: ['L'],
      MR: ['M'],
      PN: ['P'],
      SA: ['S'],
      TE: ['T'],
      UT: ['U'],
      VL: ['V'],
    },
  },
}

export async function districts() {
  const areas: Record<string, MappedArea[]> = {}
  for await (const f of records('ne.zip', 'ne_10m_admin_1_states_provinces')) {
    const id = f.properties.iso_3166_2?.replaceAll('\0', '')
    const [country, unit] = id?.split('-') ?? []
    const config = historical[country]
    if (!config) continue
    const codes = config.codes?.[unit] ?? [country === 'GA' ? 'G' + unit : unit]
    areas[config.key] ??= []
    areas[config.key].push({ ...f, properties: { id, codes } })
  }
  for (const config of Object.values(historical)) {
    const { key, scale } = config
    const features = areas[key] ?? []
    const expected = new Set(atlas(key).map((e) => e.code))
    for (const { properties } of features)
      for (const code of properties.codes)
        if (!expected.delete(code)) throw new Error('Unexpected series ' + key + '/' + code)
    if (expected.size) throw new Error('Missing series ' + [...expected])
    output(key, project(features, scale).layer)
  }

  // ISTAT supplies projected UTM coordinates. The October 2026 plate decree uses
  // SU for Sulcis Iglesiente even though the January statistics file says CI.
  const italy = []
  for await (const f of records<{ SIGLA: string; COD_UTS: number }>(
    'Limiti01012026_g.zip',
    'ProvCM01012026_g_WGS84',
  )) {
    const { SIGLA, COD_UTS } = f.properties
    const code = SIGLA === 'RM' ? 'Roma' : COD_UTS === 119 ? 'SU' : SIGLA
    const id = sardinia[code] ?? publishedId(italyCodes, code)
    italy.push({ ...f, properties: { id, codes: [code] } })
  }
  output('i', project(italy, 1).layer)
}

// The older mainland-only outline omits the detached district of Baganuur.
export function mongolia(places: LocalPlaces) {
  const assignments: Assignments = {
    Ulaanbaatar: ['УА', 'УБ', 'УЕ', 'УК', 'УН'],
    Dornod: ['ДО'],
    Sukhbaatar: ['СҮ'],
    Hentii: ['ХЭ'],
    "To'v": ['ТӨ'],
    Govisumber: ['ГС'],
    Selenge: ['СЭ'],
    Dornogovi: ['ДГ'],
    'Darkhan-Uul': ['ДА'],
    Omnogovi: ['ӨМ'],
    Dundgovi: ['ДУ'],
    Orkhon: ['ОР'],
    Ovorkhangai: ['ӨВ'],
    Bulgan: ['БУ'],
    Bayankhongor: ['БХ'],
    Arxangai: ['АР'],
    Khovsgol: ['ХӨ'],
    Zavkhan: ['ЗА'],
    'Govi-Altai': ['ГА'],
    'Bayan-Olgii': ['БӨ'],
    Khovd: ['ХО'],
    Uvs: ['УВ'],
  }
  const layers: LocalLayers = {}
  const features = adminFeatures('mng').map((f) => {
    const { adm1_name: name } = f.properties
    const codes = assignments[name]
    if (!codes) throw new Error('Unknown Mongolian province ' + name)
    const prefix = codes[0]
    if (places[prefix])
      layers[prefix] = townLayer(f, prefix, places[prefix], prefix === 'УА' ? 0.67 : 0.65)
    return { ...f, properties: { id: publishedId(mongoliaCodes, prefix), codes } }
  })
  output('mgl', project(features, 0.68).layer)
  return layers
}
