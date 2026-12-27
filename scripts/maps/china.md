# Chinese registration localities

Run `node scripts/maps/generate.js path/to/extracts --china` with the [Natural Earth Admin 1 extract](README.md) named `ne.zip`. Run `node --test scripts/china.test.js` after rebuilding.

The atlas supplies the registration names and series. Match cities against the [GeoNames cities500 extract](https://download.geonames.org/export/dump/cities500.zip) for China. Check the province, the local name or its transliteration, alternate spellings and the place type. Administrative seats may be listed below the prefecture level in GeoNames. For example, use the Pu'er record at Simao (1794209) rather than the town in the northeast of Yunnan. For Taizhou in Jiangsu use 泰州, not 台州 in Zhejiang.

The 333 located series include 17 [autonomous prefectures](https://en.wikipedia.org/wiki/Autonomous_prefecture#List_of_autonomous_prefectures) whose seat has a different name. The marker uses the prefecture as its lookup key and its seat's coordinates. The country table supplies that seat name as a searchable alias and the selection identifies it as the seat. Examples include Gannan at Hezuo, Huangnan at Tongren in Qinghai and Xishuangbanna at Jinghong. Keep the four directly administered municipalities, multi-place entries, zones, special series and unresolved matches under the parent region.

Each row in `china-places.json` holds the GeoNames ID, longitude, latitude and atlas codes. The ISO subdivision identifies the Natural Earth outline. Extra series for the same city share a marker. These points locate cities without asserting office boundaries. The simplified coastline can pass very close to a marker, including Xiamen and Shantou. Keep their published coordinates.
