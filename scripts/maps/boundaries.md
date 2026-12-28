# Updated registration boundaries

## Rebuild

Install the tools in [the map guide](README.md) and download the following archives into one directory. Keep the listed filenames. Run `node scripts/maps/generate.js path/to/extracts --boundaries` from the repository root, followed by `npm test`. The generator reuses the order of the committed shapes for existing links such as `?shape=0`. France keeps its 96 metropolitan shapes and replaces the separate overseas strip on every run.

| Source archive | Edition and matching rule |
| --- | --- |
| [`dza_admin_boundaries.geojson.zip`](https://data.humdata.org/dataset/3d17274d-0812-4b21-b87a-4854af4eb244/resource/31930d24-fc70-4a7c-be93-825f23a4a6f8/download/dza_admin_boundaries.geojson.zip) | OCHA Algeria, ADM1 valid 15 April 2023. Match all 58 wilayas by name. |
| [`mli_admin_boundaries.geojson.zip`](https://data.humdata.org/dataset/d2ec62bb-5a93-436d-8297-88b3ee9b6818/resource/1ce03649-63a8-4dd2-a2a8-1d88a37095f7/download/mli_admin_boundaries.geojson.zip) | OCHA Mali, ADM1 valid 4 September 2025. Match the 19 regions and the Bamako district. |
| [`kaz_admin_boundaries.geojson.zip`](https://data.humdata.org/dataset/afb05759-c3da-44f4-93a1-6bd2d8bcd431/resource/5e42c1d0-7027-4016-8179-36ef55e1abd7/download/kaz_admin_boundaries.geojson.zip) | OCHA Kazakhstan, ADM1 valid 5 January 2023. Keep the cities of Almaty, Astana and Shymkent separate from surrounding regions. |
| [`ne.zip`](https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_1_states_provinces.zip) | Natural Earth Admin 1, 1:10m. Select FR-GP, FR-MQ, FR-GF, FR-RE and FR-YT. |

OCHA attributes Algeria and Kazakhstan to OpenStreetMap via UNHCR and Mali to the Institut Géographique du Mali. See [licenses and attribution](../../NOTICE.md). The generator uses the source names with explicit spelling variants. The numeric part of an OCHA place ID is unrelated to a registration number. If an updated extract changes the set of names, check each change against its plate schedule. The tests use GeoNames seat locations projected into the current layers. Reproject those checks when the source extent changes.

## Plate schedules and limits

- **Algeria.** This edition covers the registration system through 31 December 2026. [Journal officiel no. 50 of 2026, page 8](https://joradp.dz/FTP/jo-francais/2026/F2026050.pdf#page=8) introduces numbers 59–69 on 1 January 2027. Update the inventory and corresponding outlines together for that change.
- **Mali.** [Journal officiel, 12 April 2024, article 19, pages 309–310](https://sgg-mali.ml/JO/2024/mali-jo-2024-08.pdf#page=29) lists the three-letter identifiers. The table gives ranges for arrondissement and cercle suffixes. It does not establish a code for each named cercle, so this layer stops at the regional level.
- **Kazakhstan.** The [regional schedule](https://law.gov.kz/api/documents/92591/rus/download/pdf#page=47) lists Shymkent, Abai, Jetisu and Ulytau as 17–20.
- **France.** [Article 9 of the vehicle plate order](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000041887883) permits drivers to choose their department. Five overseas departments are displayed below Corsica at independent scales. The other [overseas geographic identifiers](https://www.insee.fr/fr/information/7929495) lack a verified match to department numbers on these plates. Keep them out of the department map.
