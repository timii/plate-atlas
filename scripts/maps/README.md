# Regional map maintenance

The app loads a country layer and its optional local layers on demand. Every country with a code table has a layer. Coverage varies within a country. A code can occur in more than one shape. A shape with no code and no province prefix is shown with hatching. Keep a code in the country table when the evidence is insufficient to draw its jurisdiction.

## Rebuilding the ten layers in this directory

Run these commands from the repository root. Download the five inputs below to a separate directory and supply that directory as the last argument to the generator. The generator needs no network access. The remaining layers in `src/data/maps` are independent static extracts. See [NOTICE](../../NOTICE.md) for attribution and licenses.

```sh
npm ci --prefix scripts/maps
node --max-old-space-size=4096 scripts/maps/generate.js path/to/extracts
node --test scripts/map-data.test.js
```

| File | Extract |
| --- | --- |
| de250.zip | [BKG VG250, 31 December 2024, UTM 32N](https://daten.gdz.bkg.bund.de/produkte/vg/vg250_ebenen_1231/2024/vg250_12-31.tm32.shape.ebenen.zip) |
| hr.geojson | [geoBoundaries gbOpen Croatia ADM2, 2021 snapshot](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/HRV/ADM2/geoBoundaries-HRV-ADM2.geojson) |
| jp.geojson | [SmartNews and MLIT Japan N03, 1 January 2021](https://raw.githubusercontent.com/smartnews-smri/japan-topography/main/data/municipality/geojson/s0010/N03-21_210101.json) |
| ne.zip | [Natural Earth 1:10m Admin 1](https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_1_states_provinces.zip) |
| world.geojson | [Natural Earth 1:10m Admin 0](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson) |

The generator dissolves internal edges, simplifies shared arcs and projects coordinates into local SVG units. The label anchor comes from the largest inscribed circle among the component polygons. Source releases can change. Check identifiers and compare output before adopting a new release. Tests validate references and known exceptions. They cannot establish geographic accuracy on their own.

## Registration boundaries

- **Germany** uses the atlas and [ADAC's code directory](https://www.adac.de/rund-ums-fahrzeug/auto-kaufen-verkaufen/kfz-zulassung/kfz-kennzeichen-deutschland/). The keys in `districts.json` are five-digit district IDs and eight-digit municipality IDs. Use only land records (GF 4). If an area contains an exception, merge the remaining municipalities and assign the exception separately. For example, NB is Neubrandenburg and MSE covers the surrounding district. [Lahn-Dill-Kreis](https://www.lahn-dill-kreis.de/stadt-wetzlar/wz-kennzeichen-fuer-alle-einwohnerinnen-und-einwohner-des-lahn-dill-kreises/) has allowed LDK, DIL and WZ throughout the district, including Wetzlar, since August 2021. The first code is the default label. Other codes include reintroduced identifiers. A place alias helps search and does not create a historical border. Police codes DD and EF also identify Dresden and [Erfurt](https://www.erfurt.de/mam/ef/rathaus/buergerservice/form/32/32_02_68.pdf). Government and military entries without geographic equivalents stay in the list.
- **Croatia** groups geoBoundaries shape IDs in `hr.json` using the [registration-area schedule](https://narodne-novine.nn.hr/clanci/sluzbeni/full/2017_12_130_2993.html). The source does not cover every municipality and island. Unresolved polygons remain separate.
- **Japan** groups municipal N03_007 IDs in `j.json` using the [MLIT registration table](https://www.oss.mlit.go.jp/secure/download/oss_numberplate_list.pdf) and regional transport offices in [Hokkaido](https://wwwtb.mlit.go.jp/hokkaido/touroku/08_etc/03_shikyoku/shikyoku.html), [Asahikawa](https://wwwtb.mlit.go.jp/hokkaido/asahikawa/kankatu.html), [Kyushu](https://wwwtb.mlit.go.jp/kyushu/gyoumu/sikyoku/file02b.htm) and [Tohoku](https://wwwtb.mlit.go.jp/tohoku/content/000175002.pdf). Five unmatched municipalities remain unassigned.
- **Bhutan** groups twenty Natural Earth districts by the ISO suffixes in `generate.js` following the five regions in the [Road Safety and Transport Regulations 2021, pp. 106–107](https://moit.gov.bt/wp-content/uploads/2026/03/Road-Safety-and-Transport-Regulations-2021_02.pdf#page=106).

## Town markers

Each row of `places.json` contains a [GeoNames](https://download.geonames.org/export/dump/) ID, longitude, latitude and atlas codes. Match the country, locality and aliases against cities500 or the corresponding country extract. Confirm ambiguous names before using a point. These layers use town centers and a country outline. They make no claim about the areas served by an office.

- **United Kingdom** uses the [DVLA memory tags](https://assets.publishing.service.gov.uk/media/6694e379fc8e12ac3edafc60/inf104-vehicle-registration-numbers-and-number-plates.pdf#page=5). HW stays in the list because the entry specifies the Isle of Wight.
- **Norway** uses matches between the atlas and [Statens vegvesen](https://www.vegvesen.no/kjoretoy/eie-og-vedlikeholde/skilt/skiltserier/). The outline shows mainland Norway and nearby islands. Svalbard and unresolved series remain searchable.
- **Namibia, Lebanon, Greece and Côte d’Ivoire** use towns in the respective atlas tables. Côte d’Ivoire shows the historical system. Greece marks only Athens, Piraeus and Thessaloniki. A prefecture name alone does not establish a town or an issuing boundary.

## Capital coverage

Run `node scripts/maps/generate.js path/to/extracts --capitals` with `ne.zip` and the [MIMU/OCHA GeoJSON archive](https://data.humdata.org/dataset/3ac9b527-dff2-4b9f-a16e-476aa821896a/resource/fb9131c1-316b-45a6-a2f0-ad83377d61f4/download/mmr_admin_boundaries.geojson.zip) saved as `mmr.zip`. Use the ADM1 edition with Nay Pyi Taw (MMR.018) separate from Mandalay (MMR.010). The [Road Transport Administration Department](https://www.myanmarrtad.com/?q=node%2F22) lists NPW. Group Bago East and West and the three Shan records before simplification.

The same command overlays GeoNames cities500 points on the existing Natural Earth layers for [Belmopan](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Belize), [Ashgabat](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Turkmenistan) and [Tehran](https://hamirent.com/blog/iranian-car-plate-number/). Keep city codes off the surrounding polygons. Tehran’s marker groups the atlas entries for Tehran City and excludes shared Tehran / Alborz codes. A marker indicates the locality only.

Norway’s [national plate series](https://www.vegvesen.no/kjoretoy/eie-og-vedlikeholde/skilt/skiltserier/) include electric vehicles. Keep these special codes searchable without an Oslo marker.

## Other regional maps

The other regional maps use the source editions in NOTICE. Compare the source ID, local and English names, aliases, neighboring polygons and the atlas entry before filling a gap. Some Natural Earth records use historical names or duplicate a neighbor's name. In particular, AFG-1753 is Daykundi, KHM-1787 is Kampong Speu and the Vietnamese matches use the locality names in the GeoNames fields. Unidentified source geometries stay unassigned. Chinese outlines select province prefixes. Indonesian provinces with several local issuing areas must not be assigned to just one of them.

## Subregional layers

Run `node scripts/maps/generate.js path/to/extracts --subregions` with `ne.zip` from the table above and [powiaty.json from the August 2025 Geoportal extract](https://github.com/waszkiewiczja/GeoJSON-Polska-Wojewodztwa-Powiaty-Gminy). Run the data tests after generation.

- Poland uses four-digit TERYT codes in `powiats.json`. Match the voivodeship and city or county name in [Annex 13, pages 79–88](https://api.sejm.gov.pl/eli/acts/DU/2024/1709/text/O/D20241709.pdf#page=79) to the extract and retain only codes in the atlas. Use an empty array for an unmatched shape. The 16 layers have 380 boundaries and 393 distinct atlas codes. The [Warsaw entry on page 83](https://api.sejm.gov.pl/eli/acts/DU/2024/1709/text/O/D20241709.pdf#page=83) lists 15 suffixes for the capital. The W-series codes, including WW, share the city outline (1465). Borough names are search hints only. SJJ, SLR and the old STY stay in the list. A supplementary voivodeship code opens the same layer as its primary code.
- Malaysia (Sabah and Sarawak) and South Africa (Western Cape) use Natural Earth province outlines. `child-places.json` follows the town marker format above. Each point identifies a named town in the atlas and may represent several codes. Secondary towns in the same entry remain in the text. Kedah and the 31 Chinese province prefixes use only the parent outline with local codes listed separately.

Brazzaville (COG-4855) is assigned code 4 under [Article 34](https://sgg.cg/textes-officiels/decrets/2003/congo-decret-2003-61.pdf#page=5). Lima Province and Jakarta use the `related` field for suggestions from the atlas. These codes stay outside the shape’s `codes` array because the issuing areas and administrative boundaries may differ.

The initial audit of 104 country layers found 53 with all codes assigned to polygons, 43 with some codes outside the assigned polygons, six with town markers, one with province prefixes (China) and one with optional state lines (Germany). This counts coverage of the country layer before opening subregions. Germany already shows its districts directly. Unmatched codes, shared initials and state lines alone do not establish another issuing level. Extend the explicit grouping rules in `regionsFor` only with evidence for a parent and its local series.
