import { records, atlas, output } from './io'
import { project, type ShapeProperties } from './geometry'

// Natural Earth adm1_code suffixes before the July 2025 mergers, grouped by the
// resulting jurisdiction. Put the preferred series first for the map label.
const provinces = [
  ['511', '11'],
  ['454', '12'],
  ['429', '14'],
  ['463 470', '99 98'],
  ['457 512', '22 23'],
  ['5483 458', '24 21'],
  ['453', '25'],
  ['450', '27'],
  ['455', '26'],
  ['452 451', '20 97'],
  ['469 459 464', '19 28 88'],
  ['462', '29 30 31 32 33 40'],
  ['4600 460', '15 16 34'],
  ['461 471', '89 17'],
  ['466 468 467', '35 18 90'],
  ['456', '36'],
  ['475', '37'],
  ['474', '38'],
  ['489 476', '74 73'],
  ['490', '75'],
  ['491 487', '43 92'],
  ['488 486', '76 82'],
  ['478 485', '81 77'],
  ['477 482', '47 78'],
  ['479 481', '79 85'],
  ['480 4835 496', '49 48 86'],
  ['497 484', '60 39 93'],
  ['501 483 495', '41 50 51 52 53 54 55 56 57 58 59 61 72'],
  ['444 503', '70 62'],
  ['500 4834', '66 63'],
  ['499 508 505', '65 83 95'],
  ['510 504 509', '64 71 84'],
  ['507 506', '69 94'],
  ['498 502', '68 67'],
]

export async function vietnam() {
  const names = new Map(atlas('vn').map(({ code, name }) => [code, name]))
  const assignments = new Map<string, ShapeProperties>()
  for (const [parts, series] of provinces) {
    const ids = parts.split(' ').map((suffix) => 'VNM-' + suffix)
    const codes = series.split(' ')
    const properties = { id: ids[0], name: names.get(codes[0]), codes }
    for (const id of ids) assignments.set(id, properties)
  }

  const features = []
  for await (const f of records('ne.zip', 'ne_10m_admin_1_states_provinces')) {
    if (f.properties.adm0_a3 !== 'VNM') continue
    const id = f.properties.adm1_code.replaceAll('\0', '')
    const properties = assignments.get(id)
    if (!properties) throw new Error('Unmatched Vietnamese area ' + id)
    features.push({ ...f, properties })
    assignments.delete(id)
  }
  if (assignments.size) throw new Error('Missing Vietnamese areas ' + [...assignments.keys()])
  output('vn', project(features, 0.96).layer)
}
