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
  // a fixed regional design can identify its area without allowing substitutions
  area?: string
  pattern?: string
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

export function standardPlate(country: string, match?: ICountryDetailCode): StandardPlate {
  const plate = plates[country]
  const { area, pattern } = plate
  if (
    !match ||
    match.kind ||
    !area ||
    !pattern ||
    match.code === area ||
    !new RegExp('^(?:' + pattern + ')$', 'u').test(match.code) ||
    /reserved series|currently unused/i.test(match.name)
  )
    return plate

  const result = { ...plate, label: match.name, area: match.code }
  // a Dakar department selection replaces both lines of the panel
  if (country === 'sn') return { ...result, side: match.code }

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
  // Santiago switched to letters before digits while the other islands retained the old order
  if (country === 'cv') result.serial = match.code + '-24-AB'
  if (country === 'vi' && match.code === 'J') result.serial = 'J AY 123'
  return result
}
