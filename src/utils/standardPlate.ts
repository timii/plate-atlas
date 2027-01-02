import type { ICountryDetailCode } from '@/models/country.model'
import africa from '@/data/plates/africa.json'
import americas from '@/data/plates/americas.json'
import asia from '@/data/plates/asia.json'
import europe from '@/data/plates/europe.json'
import oceania from '@/data/plates/oceania.json'

export interface StandardPlate {
  serial: string
  label: string
  paper?: string
  ink?: string
  border?: string
  band?: string
  bandColor?: string
  bandRight?: boolean
  side?: string
  stamp?: string
  shape?: string
  top?: string
  topColor?: string
  topPaper?: string
  bottom?: string
  bottomPaper?: string
  bottomColor?: string
  line?: string
  artwork?: string
  emblem?: string
  sky?: string
  format?: string
  source?: string
  // a fixed regional design can identify its area without allowing substitutions
  area?: string
  pattern?: string
}

export interface RegionalPlates {
  reviewedAt: string
  designs: Record<
    string,
    Omit<StandardPlate, 'area' | 'pattern' | 'label'> & {
      source: string
      format: string
      issue?: string
    }
  >
}

export const northernIrelandPlate: StandardPlate = {
  serial: 'AAZ 1234',
  label: 'Northern Ireland · Rear plate',
  paper: '#ffc912',
}

const plates: Record<string, StandardPlate> = {
  ...africa,
  ...americas,
  ...asia,
  ...europe,
  ...oceania,
}

// some directory names differ from the lettering on the illustrated issue
const printedNames: Record<string, string> = {
  'DISTRICT OF COLUMBIA': 'WASHINGTON, DC',
  'NEW BRUNSWICK': 'New • Nouveau Brunswick',
  'NEWFOUNDLAND AND LABRADOR': 'Newfoundland Labrador',
  'NORTHERN TERRITORY': 'N.T.',
  QUEBEC: 'Québec',
}

// point to the printed example when the selected code cannot be illustrated
const fallbackGuidance: Record<string, string> = {
  afg: 'identifies the province at the lower left. The same province appears above in local script.',
  bd: 'is the Bengali place name on the top line.',
  bg: 'identifies Plovdiv. Look for one or two Cyrillic letters at the start. Sofia uses С, СА or СВ.',
  bh: 'is the place name below the serial. Other plates may use an abbreviation.',
  bol: 'is the department letter at the top right.',
  cn: 'identifies Shenzhen in Guangdong. Look at the first two characters.',
  fsm: 'is the state name above the serial.',
  gr: 'is the registration area at the start of the passenger plate.',
  ind: 'identifies the Mumbai West office. MH stands for Maharashtra.',
  ir: 'is the provincial code in the box on the right.',
  kh: 'is the place name below the serial. It can also appear above it.',
  mal: 'identifies Selangor. Look at the start of the serial. Some regional codes use two letters.',
  mex: 'is the place name above the serial. The directory numbers are administrative codes and have no standard position in the serial.',
  mw: 'is the district code before the number.',
  nep: 'is the province name at the top. On plates with an office code, look for the number next to the province name.',
  nic: 'is the regional code at the start of the serial.',
  pk: 'is the territory abbreviation below the serial. Designs vary by province and territory.',
  pw: 'is the state name above the serial.',
  png: 'is the regional code at the start of the serial.',
  prk: 'identifies Pyongyang at the start of the serial.',
  rg: 'is the two-digit region code after the serial on the 2021 series.',
  ri: 'is the registration area prefix.',
  rm: 'is the first letter after the four digits. Two serial letters follow.',
  rmm: 'is the three-letter region code to the right of the serial.',
  rp: 'identifies Metro Manila in the 2018 Land Transportation Office table. Look at the first letter.',
  sn: 'is the region code above the department number on the right.',
  sud: 'is the state code on the lower line. The Arabic equivalent خ appears above.',
  tj: 'is the two-digit region code at the end of the serial.',
  tm: 'is the region code after the four digits.',
  uae: 'is the emirate name above the serial.',
  wan: 'appears at the start of the serial, below the state name.',
  yar: 'is the governorate code to the left of the serial on the numeric series.',
  yv: 'is the regional letter at the end of the serial.',
}

const unusedSeries = /reserved series|currently unused/i

interface PlateIdentifier {
  text: string
  start: number
  code: string
  above: boolean
  example?: string
  patternLabel?: string
}

export function plateIdentifier(
  country: string,
  plate: StandardPlate,
  selected?: ICountryDetailCode,
): PlateIdentifier | undefined {
  if (selected?.kind) return
  if (country === 'eg') {
    const text = plate.serial
    // the first Arabic letter in reading order is on the right
    if (plate.area === 'S (س)' || plate.area === 'CA (صأ)') {
      const pair = plate.area === 'CA (صأ)'
      const start = text.indexOf('| ') + 2
      return {
        text,
        start,
        above: false,
        code: text.slice(start, start + (pair ? 3 : 1)),
        example: pair
          ? 'identifies the governorate. Read the two rightmost letters from right to left.'
          : 'is the governorate code. Look at the rightmost letter.',
      }
    }
    const cairo = plate.area === plates.eg.area
    return {
      text,
      start: 0,
      code: text,
      above: false,
      patternLabel: cairo ? '3 digits and 3 letters' : '4 digits and 2 letters',
      example: cairo
        ? 'are typical of Cairo. Giza uses four digits and two letters.'
        : 'are typical of Giza. Cairo commonly uses three digits and three letters.',
    }
  }
  if (country === 'sn' && plate.area?.startsWith('DK ')) {
    const code = plate.area.slice(3)
    return {
      text: code,
      start: 0,
      code,
      above: false,
      example: 'is the department number below DK, the Dakar Region code.',
    }
  }
  if (country === 'za' && plate.area) {
    const prefix = plate.area === 'CA'
    return {
      text: plate.serial,
      start: plate.serial.indexOf(plate.area),
      code: plate.area,
      above: false,
      example: prefix
        ? 'is the town code. Look before the digits on Western Cape town plates.'
        : selected?.code === 'WP'
          ? 'is the province code at the end. Personalised Western Cape plates use WP there.'
          : 'is the province code at the end. Western Cape town codes appear at the start instead.',
    }
  }
  const hint = printedIdentifier(country, plate)
  if (selected && selected.code !== plate.area) {
    // a parent selection points to the prefix on the example, never the local part
    if (hint && country === 'ind' && /^[A-Z]{2}$/.test(selected.code))
      return {
        ...hint,
        code: hint.code.slice(0, 2),
        example: 'is the state or territory code. Look for the first two letters.',
      }
    if (hint && country === 'pl' && /^[A-Z]$/.test(selected.code))
      return {
        ...hint,
        code: hint.code[0],
        example: 'is the voivodeship code. Look at the first letter.',
      }
    if (hint && country === 'mya' && /^[A-Z]{3}$/.test(selected.code))
      return {
        ...hint,
        code: hint.code.slice(0, 3),
        example:
          'is the regional code above the serial. The number after the hyphen identifies the township.',
      }

    const example = fallbackGuidance[country]
    if (!example || !plate.area || unusedSeries.test(selected.name)) return

    // Nigerian state names and local office codes occupy different fields
    if (country === 'wan' && selected.code === selected.name.toUpperCase() && plate.top)
      return {
        text: plate.top,
        start: 0,
        code: plate.top.split(' · ')[0],
        above: true,
        example: 'is the state name above the serial.',
      }

    return hint && { ...hint, example }
  }

  // the directory covers older plates, but the newer illustration has a separate regional field
  if ((country === 'ci' || country === 'rn') && plate.side) {
    const code = plate.side.split(' ').at(-1)
    if (code)
      return {
        text: code,
        start: 0,
        code,
        above: false,
        example:
          country === 'ci'
            ? 'is the regional number below CI on the right. The directory lists two-digit suffixes from the earlier blue plates.'
            : 'is the regional code on the right.',
      }
  }
  if (!hint) return

  // the field is visible even though a specific town is not confirmed
  if (/unconfirmed|uncertain/i.test(plate.label)) {
    if (country === 'mya')
      return {
        ...hint,
        example: 'shows the regional letters and township number above the serial.',
      }
    if (country === 'cn')
      return {
        ...hint,
        example: 'shows the provincial series and locality code in the first two characters.',
      }
    return
  }
  return hint
}

function printedIdentifier(country: string, plate: StandardPlate) {
  const { area } = plate
  const original = plates[country]
  if (!area || !original.area) return

  // these illustrations draw the code in its own SVG text element
  if (country === 'afg' || country === 'srb' || country === 'kg')
    return { text: area, start: 0, code: area, above: country === 'kg' }

  // use the original slot, even if the selected digits also occur earlier in the serial
  const start = original.serial.indexOf(original.area)
  if (start >= 0 && plate.serial.startsWith(area, start))
    return { text: plate.serial, start, code: area, above: !!plate.line }

  if (country === 'bd')
    return { text: plate.serial, start: 0, code: plate.serial.split('-')[0], above: true }

  // side panels with two rows render each row as a separate text element
  const side = plate.side?.split(' ')[0]
  if (side && (side === area || country === 'ir'))
    return { text: side, start: 0, code: side, above: plate.side !== side || country === 'rus' }

  if (plate.line?.includes(area))
    return { text: plate.line, start: plate.line.indexOf(area), code: area, above: false }

  const name =
    country === 'mex' ? plate.top : country === 'bh' ? plate.bottom : (printedNames[area] ?? area)
  if (!name) return
  for (const field of ['top', 'bottom'] as const) {
    // the slogan after Tasmania's dash is hand drawn
    const text = plate.emblem === 'tasmania' ? plate[field]?.replace(/ – .+$/, ' –') : plate[field]
    if (!text) continue
    const index = text.toUpperCase().lastIndexOf(name.toUpperCase())
    if (index >= 0)
      return {
        text,
        start: index,
        code: text.slice(index, index + name.length),
        above: field === 'top',
      }
  }
}

export function standardPlate(
  country: string,
  match?: ICountryDetailCode,
  regions?: RegionalPlates,
): StandardPlate {
  const plate = plates[country]
  const { area, pattern } = plate
  if (!match || match.kind || match.code === area || unusedSeries.test(match.name))
    return plate

  if (country === 'za' && match.code.startsWith('C'))
    return {
      area: 'CA',
      label: 'Cape Town · Western Cape',
      serial: 'CA 191-932',
      source: 'https://www.olavsplates.com/south_africa_slow.html',
    }

  if (country === 'eg') {
    if (match.code === 'No suffix (4 digits + 2 letters)')
      return { ...plate, area: match.code, label: 'Giza', serial: '١٢٣٤\u200e | ب م' }
    const letters = match.code.match(/^([A-Z]{1,2}) \(/)?.[1]
    if (letters)
      return letters.length === 1
        ? { ...plate, area: 'S (س)', label: 'Alexandria', serial: '١٢٣٤\u200e | س ب م' }
        : { ...plate, area: 'CA (صأ)', label: 'Qena', serial: '١٢٣٤\u200e | ص أ ب' }
  }

  // only share proportions across issuers
  const regional = regions?.designs[match.code]
  if (regional) {
    const { issue, ...design } = regional
    const place = match.name.split(' (')[0]
    return {
      shape: plate.shape,
      ...design,
      area: match.code,
      label: issue ? place + ' · ' + issue : place,
    }
  }

  if (!area || !pattern || !new RegExp('^(?:' + pattern + ')$', 'u').test(match.code)) return plate

  // a Dakar department selection replaces both lines of the panel
  if (country === 'sn') return { ...plate, area: match.code, side: match.code }

  const result = { ...plate, label: match.name, area: match.code }
  // the Irish county name in parentheses must change with the county code
  if (country === 'irl') {
    const county = match.name.match(/\(([^)]+)\)$/)?.[1]
    if (!county) return plate
    result.top = county.toUpperCase()
  }

  // prefer a separate regional field when the same digits also occur in the serial
  for (const field of ['side', 'band', 'top', 'bottom', 'serial', 'line'] as const) {
    const value = plate[field]
    if (!value?.includes(area)) continue
    result[field] = value.replace(area, match.code)
    break
  }

  // german plates allow at most eight characters including the district
  if (country === 'd' && match.code.length === 3) result.serial = match.code + ' AB 123'
  if (country === 'pl' && match.code.length === 3) result.serial = match.code + ' 1A23'
  // Pingtan's initial small-car block ran from 50001 to 89999
  if (country === 'cn' && match.code === '闽K') result.serial = '闽K·56789'
  // Santiago switched to letters before digits while the other islands retained the old order
  if (country === 'cv') result.serial = match.code + '-24-AB'
  if (country === 'vi' && match.code === 'J') result.serial = 'J AY 123'
  return result
}
