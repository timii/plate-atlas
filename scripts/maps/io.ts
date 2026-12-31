import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { unzipSync } from 'fflate'
import shapefile from 'shapefile'

import type { LocalLayers, MapLayer } from '../../src/components/map/layers'
import { readDirectory } from '../data'
import type { Area } from './geometry'

export const atlas = (key: string) => readDirectory(key).entries
const source = (name: string) => readFileSync(join(process.argv[2], name))

export function geoFeatures(name: string, archive?: string): Area[] {
  const bytes = archive
    ? unzipSync(source(archive), { filter: (file) => file.name === name })[name]
    : source(name)
  if (!bytes) throw new Error('Missing extract ' + name)
  const data: { features: Area[] } = JSON.parse(new TextDecoder().decode(bytes))
  if (!Array.isArray(data.features)) throw new Error('Missing features in ' + name)
  return data.features
}

export function adminFeatures(iso: string) {
  return geoFeatures(iso + '_admin1.geojson', iso + '_admin_boundaries.geojson.zip')
}

export function output(key: string, layer: MapLayer) {
  const { shapes, ...rest } = layer
  const rows = shapes.map((shape) => JSON.stringify(shape))
  writeFileSync(
    'src/data/maps/' + key + '.json',
    JSON.stringify(rest).slice(0, -1) + ',"shapes":[\n' + rows.join(',\n') + '\n]}\n',
  )
  console.log(key, shapes.length, 'shapes,', new Set(shapes.flatMap((s) => s.codes)).size, 'codes')
}

export async function* records<P extends object = Record<string, string>>(
  zip: string,
  stem: string,
): AsyncGenerator<Area<P>> {
  const entries = unzipSync(source(zip), {
    filter: (f) => [stem + '.shp', stem + '.dbf'].some((s) => f.name.endsWith(s)),
  })
  const find = (ext: string) => {
    const file = Object.entries(entries).find(([name]) => name.endsWith(ext))
    if (!file) throw new Error('Missing ' + stem + ext + ' in ' + zip)
    return file[1]
  }
  const reader = await shapefile.open(find('.shp'), find('.dbf'), { encoding: 'utf-8' })
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return
    if (
      !value.properties ||
      !value.geometry ||
      (value.geometry.type !== 'Polygon' && value.geometry.type !== 'MultiPolygon')
    )
      throw new Error('Invalid area in ' + stem)
    yield value as Area<P>
  }
}

export function writeRegions(key: string, layers: LocalLayers) {
  const dir = 'src/data/subregions'
  mkdirSync(dir, { recursive: true })
  const lines = Object.entries(layers).map(
    ([id, layer]) => JSON.stringify(id) + ':' + JSON.stringify(layer),
  )
  writeFileSync(join(dir, key + '.json'), '{\n' + lines.join(',\n') + '\n}\n')
}
