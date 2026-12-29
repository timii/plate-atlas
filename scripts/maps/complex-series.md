# Shared and district registration series

The local layers show reference points in a parent outline. A point identifies a place named by the series. Office addresses and service boundaries require independent verification. For China's shared series see [Chinese registration localities](china.md).

## Indonesia

Use the [ROADPOL vehicle registration guide](https://kapo.tg.ch/public/upload/assets/139201/License%20plate%20Guide%20Asia%202023%20ENG%20ROADPOL.pdf) and the [Indonesian directory](https://chery.co.id/id/tips-dan-trik/kode-plat-nomor-kendaraan). Check the province and regency of each town against the [GeoNames Indonesia extract](https://download.geonames.org/export/dump/ID.zip). Store representative towns in `child-places.json` and regenerate with `node scripts/maps/generate.js path/to/extracts --local-towns` using [ne.zip](README.md).

- North Sumatra distinguishes western BB, including Nias, from eastern BK.
- In North Sulawesi, Tahuna on Sangihe represents DL. Manado and Bitung represent mainland DB.
- In South Sulawesi, Makassar represents DD, Parepare and Palopo represent DP and Watampone in Bone represents DW.
- In West Nusa Tenggara, Lombok uses DR and Sumbawa uses EA.
- In East Nusa Tenggara, Timor uses DH, Flores and Alor have EB markers and Sumba uses ED. The list still includes Lembata in EB.

Natural Earth's simplified coast passes within four of the 4,000 map units of the published locations of Larantuka, Parepare and Gunungsitoli. Preserve the GeoNames coordinates even when a marker center falls just outside the simplified outline.

## Morocco

Save [geoBoundaries gbOpen Morocco ADM2, 2017 simplified](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/MAR/ADM2/geoBoundaries-MAR-ADM2_simplified.geojson) as `MAR.geojson`. Run `node scripts/maps/generate.js path/to/extracts --morocco`. The shape IDs must match the country layer. The [existing Morocco attribution](../../NOTICE.md) also covers these derived prefecture outlines.

Match the [registration directory](https://plaqueexpress.ma/plaque-immatriculation-maroc) to the [full GeoNames Morocco extract](https://download.geonames.org/export/dump/MA.zip), including subdivisions and neighbourhoods. In `morocco-places.json` each record contains the GeoNames ID, longitude, latitude and codes. Verify that each point falls in the correct prefecture. Use the ADM4 coordinates of the Casablanca and Marrakech districts, Fès-Médina ADM4, Mechouar Fès Jdid ADM3 for Fès-Jdid, and the named Salé neighbourhoods. Some codes refer to former administrative units. These points give geographic context without drawing a historical border. See the [updated Moroccan schedule](inventory-follow-up.md) for 12, 17, 20, 21 and 41. The two former assignments 12 and 21 stay searchable without a current outline.
