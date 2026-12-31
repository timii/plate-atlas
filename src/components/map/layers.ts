import type { ICountryDetailCode } from '@/models/country.model'

export interface MapShape {
  noPassengerSeries?: boolean
  inset?: boolean
  city?: string
  related?: string[]
  id?: string
  primary?: string
  state?: string
  path?: string
  x: number
  y: number
  r: number
  codes: string[]
  short?: string
  prefix?: string
  name?: string
}

export interface MapLayer {
  width: number
  height: number
  shapes: MapShape[]
  frame?: [number, number, number, number]
  islands?: boolean
  outline?: string
  borders?: string
}

export type LocalLayers = Record<string, MapLayer>
export interface Region {
  id: string
  name: string
  parent: MapShape
  codes: Set<string>
  layer?: MapLayer
}

export function regionsFor(
  groups: Record<string, string[]> | undefined,
  country: MapLayer | undefined,
  areas: Map<string, ICountryDetailCode>,
  layers: LocalLayers,
) {
  const result: Region[] = []
  if (!country || !groups) return result
  for (const parent of country.shapes) {
    // An outline ID can group nearby offices without assigning a code to the entire polygon.
    const id = parent.prefix ?? parent.codes[0] ?? parent.id
    if (!id || !parent.path || !Object.hasOwn(groups, id)) continue
    const name = parent.name ?? areas.get(id)?.name.split(' (')[0]
    if (!name) continue
    result.push({ id, name, parent, codes: new Set(groups[id]), layer: layers[id] })
  }
  return result
}

// Frame the main land masses, keeping outlying territories accessible by panning.
const frames: Record<string, [number, number, number, number]> = {
  Africa: [15500, 5500, 8900, 8500],
  Americas: [800, 1250, 14300, 14400],
  Asia: [20100, 3950, 12900, 7350],
  Europe: [15300, 1950, 9400, 4400],
  Oceania: [28500, 7750, 10500, 8350],
}
export function continentLayer(world: MapLayer, continent: string, keys: Set<string>): MapLayer {
  const frame = frames[continent]
  if (!frame) return world
  const shapes = world.shapes.filter((s) => s.codes.some((code) => keys.has(code)))
  if (continent !== 'Oceania') return { ...world, shapes, frame }
  // Keep the Pacific islands together across the projection seam.
  const shift = (x: number) => (x < world.width / 2 ? x + world.width : x)
  return {
    ...world,
    frame,
    width: world.width * 1.5,
    shapes: shapes.map((shape) => ({
      ...shape,
      x: shift(shape.x),
      path: shape.path?.replace(/(\d+) (\d+)/g, (_, x, y) => shift(Number(x)) + ' ' + y),
    })),
  }
}

export function contextLayer(parent: MapShape, country: MapLayer): MapLayer {
  const outline = parent.path!
  const points = [...outline.matchAll(/(\d+) (\d+)/g)]
  const xs = points.map((m) => Number(m[1]))
  const ys = points.map((m) => Number(m[2]))
  const x = Math.min(...xs),
    y = Math.min(...ys)
  return {
    width: country.width,
    height: country.height,
    outline,
    shapes: [],
    frame: [x, y, Math.max(...xs) - x, Math.max(...ys) - y],
  }
}
