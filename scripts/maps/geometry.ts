import { topology } from 'topojson-server'
import { merge, mesh } from 'topojson-client'
import { presimplify, simplify } from 'topojson-simplify'
import polylabel from 'polylabel'

import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson'
import type { MapLayer, MapShape } from '../../src/components/map/layers'
import type { Places } from './config'

export type Area<P = Record<string, string>> = Feature<Polygon | MultiPolygon, P>
export type ShapeProperties = Omit<MapShape, 'x' | 'y' | 'path' | 'r'> & { id: string }
export type MappedArea = Area<ShapeProperties>

export function areaTopology(features: Area<object>[], precision?: number) {
  const areas: FeatureCollection<Polygon | MultiPolygon, object> = {
    type: 'FeatureCollection',
    features,
  }
  // topojson preserves the input properties but its declarations allow null
  const result = topology({ areas }, precision) as TopoJSON.Topology<TopoJSON.Objects<object>>
  if (!result.bbox || result.objects.areas.type !== 'GeometryCollection')
    throw new Error('Missing projection bounds')
  return { topology: result, bounds: result.bbox, geometries: result.objects.areas.geometries }
}

export const polygons = (g: Polygon | MultiPolygon) =>
  g.type === 'Polygon' ? [g.coordinates] : g.coordinates

// Dissolve shared edges before simplifying, then quantize to integer SVG coordinates.
export function project(features: MappedArea[], longitudeScale: number) {
  const { topology: t, bounds, geometries } = areaTopology(features, 100000)
  const [west, south, east, north] = bounds
  const scale = 4000 / Math.max((east - west) * longitudeScale, north - south)
  const point = ([x, y]: Position): [number, number] => [
    Math.round((x - west) * longitudeScale * scale),
    Math.round((north - y) * scale),
  ]
  const line = (points: Position[]) =>
    points
      .map(point)
      .map((pair) => pair.join(' '))
      .join(' ')
  const groups = new Map<
    string,
    { properties: ShapeProperties; parts: (TopoJSON.Polygon | TopoJSON.MultiPolygon)[] }
  >()
  for (const [index, g] of geometries.entries()) {
    if (g.type !== 'Polygon' && g.type !== 'MultiPolygon') throw new Error('Expected polygon')
    const properties = features[index].properties
    const group = groups.get(properties.id)
    if (group) group.parts.push(g)
    else groups.set(properties.id, { properties, parts: [g] })
  }
  const simple = simplify(presimplify(t), 4 / (scale * scale))
  const shapes = []
  for (const { properties, parts } of groups.values()) {
    const geometry = merge(simple, parts)
    const rings = polygons(geometry).map((p) => p.map((r) => r.map(point)))
    const anchors = rings.map((p) => polylabel(p, 1)).sort((a, b) => b.distance - a.distance)
    if (!anchors.length) throw new Error('Empty geometry ' + properties.id)
    const [x, y] = anchors[0].map(Math.round)
    const path = rings
      .flat()
      .map((r) => 'M' + r.map((p) => p.join(' ')).join(' ') + 'Z')
      .join('')
    shapes.push({ ...properties, path, x, y, r: Math.floor(anchors[0].distance) })
  }
  const layer: MapLayer = {
    width: point([east, south])[0],
    height: point([east, south])[1],
    shapes,
  }
  if (features[0].properties.state) {
    const state = (g: TopoJSON.GeometryObject) =>
      g.properties && 'state' in g.properties ? g.properties.state : undefined
    const borders = mesh(simple, simple.objects.areas, (a, b) => state(a) !== state(b))
    layer.borders = borders.coordinates.map((r) => 'M' + line(r)).join('')
  }
  return { layer, point }
}

function longitudeScale(places: Places) {
  const latitudes = Object.values(places).map((p) => p[2])
  const latitude = (Math.max(...latitudes) + Math.min(...latitudes)) / 2
  return Math.cos((latitude * Math.PI) / 180)
}

export function townLayer(
  feature: Area<object>,
  prefix: string,
  places: Places,
  scale = longitudeScale(places),
) {
  const { layer, point } = project([{ ...feature, properties: { id: prefix, codes: [] } }], scale)
  const shapes = Object.entries(places).map(([name, [id, lon, lat, codes]]) => {
    const [x, y] = point([lon, lat])
    return { id: String(id), name, codes, x, y, r: 0 }
  })
  return { ...layer, outline: layer.shapes[0].path, shapes }
}
