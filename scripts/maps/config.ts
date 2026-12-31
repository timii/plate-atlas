import { readFileSync } from 'node:fs'

export type Assignments = Record<string, string[]>
export type Places = Record<
  string,
  [id: string | number, lon: number, lat: number, codes: string[]]
>
export type LocalPlaces = Record<string, Places>

interface Config {
  'china-places': Record<string, { iso: string; places: Places }>
  'child-places': LocalPlaces
  'morocco-places': LocalPlaces
  places: LocalPlaces
  districts: Assignments
  powiats: Assignments
  hr: Assignments
  srb: Assignments
  slo: Assignments
  nmk: Assignments
  j: Assignments
}

export function config<K extends keyof Config>(name: K): Config[K] {
  return JSON.parse(readFileSync(new URL(name + '.json', import.meta.url), 'utf8'))
}
