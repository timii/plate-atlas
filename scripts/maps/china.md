# Chinese registration localities

Run `node scripts/maps/generate.js path/to/extracts --china` with the [Natural Earth Admin 1 extract](README.md) named `ne.zip`. Run `node --test scripts/china.test.js` after rebuilding.

The atlas supplies the registration names and series. Match the Chinese place name to the [GeoNames cities500 extract](https://download.geonames.org/export/dump/cities500.zip) for China, allowing a final 市. Check the Latin name or an alternate spelling and the province before accepting a match. Prefer the provincial or prefecture seat. Omit ambiguous matches, multi-place entries, broad prefectures, zones and special series. The four directly administered municipalities retain their parent-only lookup.

Each row in `china-places.json` holds the GeoNames ID, longitude, latitude and atlas codes. The ISO subdivision identifies the Natural Earth outline. Extra series for the same city share a marker. These points locate cities without asserting office boundaries. The simplified coastline can pass very close to a marker, including Xiamen and Shantou. Keep their published coordinates.
