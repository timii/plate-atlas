// The prefecture supplies only the context outline. The points locate the named districts.
export function morocco(source, project, writeRegions, config) {
  const { features } = JSON.parse(source('MAR.geojson'))
  const layers = {}
  for (const [prefix, places] of Object.entries(config('morocco-places'))) {
    const feature = features.find((f) => f.properties.shapeID === prefix)
    if (!feature) throw new Error('Missing Moroccan prefecture ' + prefix)
    const { layer, point } = project([{ ...feature, properties: { id: prefix } }], 0.84)
    const shapes = Object.entries(places).map(([name, [id, lon, lat, codes]]) => {
      const [x, y] = point([lon, lat])
      return { id: String(id), name, codes, x, y, r: 0 }
    })
    layers[prefix] = { ...layer, outline: layer.shapes[0].path, shapes }
  }
  writeRegions('ma', layers)
}
