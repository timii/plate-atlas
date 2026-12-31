import type { LocalLayers } from '../../src/components/map/layers'
import { records, writeRegions, atlas } from './io'
import { townLayer } from './geometry'
import { config } from './config'

export async function china() {
  const regions = Object.entries(config('china-places'))
  const entries = new Map(atlas('cn').map(({ code, name }) => [code, name]))
  const layers: LocalLayers = {}
  for await (const f of records('ne.zip', 'ne_10m_admin_1_states_provinces')) {
    if (f.properties.adm0_a3 !== 'CHN') continue
    const iso = f.properties.iso_3166_2.replaceAll('\0', '')
    const region = regions.find(([, data]) => data.iso === iso)
    if (!region) continue

    const [prefix, { places }] = region
    for (const [name, [, , , codes]] of Object.entries(places)) {
      for (const code of codes) {
        const locations = entries.get(code)?.split(' (')[0].split(' / ')
        if (
          !code.startsWith(prefix) ||
          !locations?.some((p) => p === name || p.startsWith(name + ' '))
        )
          throw new Error('Unmatched Chinese city code ' + code)
      }
    }
    layers[prefix] = townLayer(f, prefix, places)
  }
  if (Object.keys(layers).length !== regions.length) throw new Error('Missing Chinese province')
  writeRegions('cn', layers)
}
