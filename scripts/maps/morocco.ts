import type { LocalLayers } from '../../src/components/map/layers'
import { geoFeatures, writeRegions } from './io'
import { townLayer } from './geometry'
import { config } from './config'

// The prefecture supplies only the context outline. The points locate the named districts.
export function morocco() {
  const features = geoFeatures('MAR.geojson')
  const layers: LocalLayers = {}
  for (const [prefix, places] of Object.entries(config('morocco-places'))) {
    const feature = features.find((f) => f.properties.shapeID === prefix)
    if (!feature) throw new Error('Missing Moroccan prefecture ' + prefix)
    layers[prefix] = townLayer(feature, prefix, places, 0.84)
  }
  writeRegions('ma', layers)
}
