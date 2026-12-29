export async function china(records, project, writeRegions, config, atlas) {
  const regions = Object.entries(config('china-places'))
  const entries = new Map(atlas('cn').map(({ code, name }) => [code, name]))
  const layers = {}
  for await (const f of records('ne.zip', 'ne_10m_admin_1_states_provinces')) {
    if (f.properties.adm0_a3 !== 'CHN') continue
    const iso = f.properties.iso_3166_2.replaceAll('\0', '')
    const region = regions.find(([, data]) => data.iso === iso)
    if (!region) continue

    const [prefix, { places }] = region
    const latitudes = Object.values(places).map((p) => p[2])
    const latitude = (Math.min(...latitudes) + Math.max(...latitudes)) / 2
    const { layer, point } = project(
      [{ ...f, properties: { id: prefix, codes: [] } }],
      Math.cos((latitude * Math.PI) / 180),
    )
    const shapes = Object.entries(places).map(([name, [id, lon, lat, codes]]) => {
      for (const code of codes) {
        const locations = entries.get(code)?.split(' (')[0].split(' / ')
        if (
          !code.startsWith(prefix) ||
          !locations?.some((p) => p === name || p.startsWith(name + ' '))
        )
          throw new Error('Unmatched Chinese city code ' + code)
      }
      const [x, y] = point([lon, lat])
      return { id: String(id), name, codes, x, y, r: 0 }
    })
    layers[prefix] = { ...layer, outline: layer.shapes[0].path, shapes }
  }
  if (Object.keys(layers).length !== regions.length) throw new Error('Missing Chinese province')
  writeRegions('cn', layers)
}
