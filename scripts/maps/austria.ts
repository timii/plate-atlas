import { geoFeatures, output } from './io'
import { project } from './geometry'
import { type Assignments } from './config'

// Statistik Austria political districts. Vienna's city feature covers all 23 wards.
// prettier-ignore
const districts:Record<string,string> = {
  101: 'E', 102: 'E', 103: 'EU', 104: 'GS', 105: 'JE', 106: 'MA', 107: 'ND', 108: 'OP', 109: 'OW',
  201: 'K', 202: 'VI', 203: 'HE', 204: 'KL', 205: 'SV', 206: 'SP', 207: 'VL', 208: 'VK', 209: 'WO', 210: 'FE',
  301: 'KS', 302: 'P', 303: 'WY', 304: 'WN', 305: 'AM', 306: 'BN', 307: 'BL', 308: 'GF', 309: 'GD', 310: 'HL',
  311: 'HO', 312: 'KO', 313: 'KR', 314: 'LF', 315: 'ME', 316: 'MI', 317: 'MD', 318: 'NK', 319: 'PL', 320: 'SB',
  321: 'TU', 322: 'WT', 323: 'WB', 325: 'ZT',
  401: 'L', 402: 'SR', 403: 'WE', 404: 'BR', 405: 'EF', 406: 'FR', 407: 'GM', 408: 'GR', 409: 'KI', 410: 'LL',
  411: 'PE', 412: 'RI', 413: 'RO', 414: 'SD', 415: 'SE', 416: 'UU', 417: 'VB', 418: 'WL',
  501: 'S', 502: 'HA', 503: 'SL', 504: 'JO', 505: 'TA', 506: 'ZE',
  601: 'G', 603: 'DL', 606: 'GU', 610: 'LB', 611: 'LN', 612: 'LI', 614: 'MU', 616: 'VO', 617: 'WZ',
  620: 'MT', 621: 'BM', 622: 'HF', 623: 'SO',
  701: 'I', 702: 'IM', 703: 'IL', 704: 'KB', 705: 'KU', 706: 'LA', 707: 'LZ', 708: 'RE', 709: 'SZ',
  801: 'BZ', 802: 'B', 803: 'DO', 804: 'FK',
  900: 'W',
}

const exceptions: Assignments = {
  SW: ['30740'],
  KG: ['32144'],
  LE: ['61108'],
  BA: ['61204', '61207', '61215', '61255'],
  GB: ['61213', '61217', '61236', '61254', '61260', '61261', '61262', '61265', '61266'],
}

export function austria() {
  const features = []
  for (const f of geoFeatures('atmunicipal.json')) {
    const { iso, name } = f.properties
    const district = iso.slice(0, 3)
    if (district > '900') continue

    // Only the airport portions of these municipalities use SW. The extract
    // has no airport boundary, so suggest both codes without assigning either.
    if (['30730', '30733', '30739'].includes(iso)) {
      features.push({ ...f, properties: { id: iso, name, codes: [], related: ['BL', 'SW'] } })
      continue
    }

    const code =
      Object.keys(exceptions).find((key) => exceptions[key].includes(iso)) ?? districts[district]
    if (!code) throw new Error('Unmatched Austrian municipality ' + iso)
    features.push({ ...f, properties: { id: code, codes: [code] } })
  }
  output('a', project(features, 0.67).layer)
}
