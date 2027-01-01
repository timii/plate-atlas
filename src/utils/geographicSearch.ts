import type { ICountry, ICountryDetailCode } from '@/models/country.model'
import england from '@/assets/flags/gb-eng.svg'
import scotland from '@/assets/flags/gb-sct.svg'
import wales from '@/assets/flags/gb-wls.svg'
import { normalize } from './countryCode'

// search aliases never replace the displayed country name or its plate identifier
const aliases: Record<string, string[]> = {
  A: ['Österreich'],
  B: ['Belgique', 'België'],
  BIH: ['Bosnia & Herzegovina'],
  BR: ['Brasil'],
  BS: ['The Bahamas', 'Bahamas, The'],
  'CV?': ['Cabo Verde'],
  CGO: ['Congo (Democratic Republic)', 'DR Congo', 'DRC', 'Congo-Kinshasa'],
  CH: ['Schweiz', 'Suisse', 'Svizzera'],
  CI: ['Côte d’Ivoire', 'Cote d Ivoire'],
  CZ: ['Czechia', 'Česko'],
  D: ['Deutschland'],
  DK: ['Danmark'],
  E: ['España'],
  FIN: ['Suomi'],
  'FSM?': ['Federated States of Micronesia'],
  GR: ['Hellas', 'Ελλάδα'],
  H: ['Magyarország'],
  HR: ['Hrvatska'],
  I: ['Italia'],
  IRL: ['Éire', 'Republic of Ireland'],
  'IRQ KR': ['Iraqi Kurdistan', 'Kurdistan Region of Iraq'],
  J: ['日本'],
  'KAN?': ['St Kitts and Nevis'],
  MYA: ['Burma'],
  N: ['Norge'],
  NAU: ['Naoero'],
  NL: ['Nederland', 'Holland'],
  NZ: ['Aotearoa'],
  PL: ['Polska'],
  'PRK?': ['North Korea', 'DPRK'],
  RCB: ['Congo-Brazzaville'],
  ROK: ['South Korea'],
  RUS: ['Russian Federation', 'Россия'],
  S: ['Sverige'],
  SD: ['Swaziland'],
  SK: ['Slovensko'],
  SLO: ['Slovenija'],
  'TL?': ['East Timor'],
  TR: ['Türkiye'],
  UA: ['Україна'],
  UK: ['Great Britain', 'Britain', 'GB', 'U.K.'],
  USA: ['United States of America', 'U.S.A.', 'U.S.', 'America'],
  'VI?': ['US Virgin Islands', 'U.S. Virgin Islands'],
  VN: ['Viet Nam'],
  WAG: ['The Gambia', 'Gambia, The'],
  WL: ['St Lucia'],
  WV: ['St Vincent and the Grenadines', 'St Vincent'],
}

export function countrySearch(country: ICountry) {
  return normalize(
    [country.country, country.code, country.continent, ...(aliases[country.code] ?? [])].join(' '),
  )
}

export function exactCountryName(country: ICountry, query: string) {
  return (
    normalize(country.country) === query ||
    !!aliases[country.code]?.some((name) => normalize(name) === query)
  )
}

const nations = [
  { name: 'England', flag: england, aliases: ['England'] },
  { name: 'Scotland', flag: scotland, aliases: ['Scotland', 'Alba'] },
  { name: 'Wales', flag: wales, aliases: ['Wales', 'Cymru'] },
  { name: 'Northern Ireland', aliases: ['Northern Ireland', 'Belfast', 'NI'] },
]

// keep the four links separate from the country inventory and registration codes
export function nationLinks(country: ICountry) {
  return nations.map(({ name, aliases, flag }) => ({
    country,
    key: 'uk',
    code: country.code,
    name,
    area: name,
    label: name,
    flag,
    kind: undefined,
    series: '',
    identifier: '',
    search: normalize(aliases.join(' ')),
  }))
}

export function ukNation(country: string, search: string) {
  if (country !== 'uk') return
  const query = normalize(search)
  return nations.find((nation) => nation.aliases.some((alias) => normalize(alias) === query))?.name
}

export function inNation(entry: ICountryDetailCode, nation: string) {
  // the two reserved/unassigned entries are not issuing offices
  if (entry.kind) return false
  if (entry.code.startsWith('S')) return nation === 'Scotland'
  if (entry.code.startsWith('C')) return nation === 'Wales'
  return nation === 'England'
}

export const northernIrelandFormat =
  'Northern Ireland uses a separate series, typically three letters including I or Z followed by up to four digits. There is no age code. The office list covers Great Britain only.'
