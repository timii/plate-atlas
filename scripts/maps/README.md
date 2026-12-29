# Regional map maintenance

The app loads a country layer and its optional local layers on demand. Every country with a code table has a layer. Coverage varies within a country. A code can occur in more than one shape. A shape with no code and no province prefix is shown with hatching. Keep a code in the country table when the evidence is insufficient to draw its jurisdiction.

## Coverage checks

Run `npm test` at the repository root. The tests check the country index, unique codes, parent membership, geometry references, historical exceptions and minimum coverage. A direct location means at least one polygon or marker, even when multiple places share a code. The baseline is 6,154 directly located codes among 6,272 registration entries, with 84 groups and 55 unassigned outlines. Review any decrease against the source before changing a baseline. The three syr-* files are outside the current index pending a review of their issuing authorities and dates.

Run `npm run coverage:map` for the country summary or `npm run --silent coverage:map -- --json` for the individual gaps. The report and Map options count each code once. They use the full country including local layers, or only the selected region's inventory. A verified boundary or marker takes precedence. Historical codes with mapped references still carry their historical label in the list. Among codes without a direct match, distinguish historical assignments, special series (including official and vehicle-specific codes), codes known only to a parent region, and unresolved entries. Unassigned outlines are a separate geometry count. These totals describe the indexed series and exclude countries with only example images.

The Austrian list marks [former districts](https://www.autoscout24.at/informieren/ratgeber/autorecht/autokennzeichen/) separately from [official and special series](https://www.oesterreich.gv.at/de/themen/mobilitaet/kfz/5/1/Seite.061411). Their designations do not establish current registration boundaries.

For browser checks install the map tools below, then run `npx --prefix scripts/maps playwright install chromium` or set `CHROMIUM_PATH` to an installed Chromium executable. Run `npm run test:map-browser -- http://127.0.0.1:5187` with the URL of an existing local Vite server. The test checks the checkout path, wheel scrolling, every country target, overview links and each group's local codes.

## Source inventory

See the [registration inventory follow-up](inventory-follow-up.md) for example-only countries, historic systems, the 2026 Italian assignments and the inputs for `--districts`.

See [registration coverage checks](coverage-sources.md) for the eight additional OCHA extracts, registration schedules and local reference points. The [office inventories](inventories.md) document code assignments separately from coordinates.

| Scope | Maintenance notes |
| --- | --- |
| Global geography and attribution | [Map editions and licenses](../../NOTICE.md) |
| Austria, UK and Vietnam | [Registration boundaries, offices and mergers](corrections.md) |
| Germany, Norway, Poland and Kosovo | [Series, exceptions and seat markers](series.md) |
| Slovenia, Serbia, North Macedonia and Croatia | [Registration schedules and constituent areas](balkans.md) |
| China | [Province and town matching](china.md) |
| Algeria, Mali, Kazakhstan and France | [Updated boundaries and insets](boundaries.md) |

## Rebuilding the default layers

Run these commands from the repository root. Download the five inputs below to a separate directory and supply that directory as the last argument to the generator. The generator needs no network access. The remaining layers in `src/data/maps` are independent static extracts. See [NOTICE](../../NOTICE.md) for attribution and licenses.

```sh
npm ci --prefix scripts/maps
node --max-old-space-size=4096 scripts/maps/generate.js path/to/extracts
npm test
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
- **Croatia** groups geoBoundaries shape IDs in `hr.json` using the [registration-area schedule](https://narodne-novine.nn.hr/clanci/sluzbeni/full/2017_12_130_2993.html). Gunja and Vrbanja remain separate pending confirmation.
- **Japan** groups municipal N03_007 IDs in `j.json` using the [MLIT registration table](https://www.oss.mlit.go.jp/secure/download/oss_numberplate_list.pdf) and regional transport offices in [Hokkaido](https://wwwtb.mlit.go.jp/hokkaido/touroku/08_etc/03_shikyoku/shikyoku.html), [Asahikawa](https://wwwtb.mlit.go.jp/hokkaido/asahikawa/kankatu.html), [Kyushu](https://wwwtb.mlit.go.jp/kyushu/gyoumu/sikyoku/file02b.htm) and [Tohoku](https://wwwtb.mlit.go.jp/tohoku/content/000175002.pdf). Five unmatched municipalities remain unassigned.
- **Bhutan** groups twenty Natural Earth districts by the ISO suffixes in `generate.js` following the five regions in the [Road Safety and Transport Regulations 2021, pp. 106–107](https://moit.gov.bt/wp-content/uploads/2026/03/Road-Safety-and-Transport-Regulations-2021_02.pdf#page=106).

## Town markers

Run `node scripts/maps/generate.js path/to/extracts --towns` with `world.geojson` to refresh these layers. Each row of `places.json` contains a [GeoNames](https://download.geonames.org/export/dump/) ID, longitude, latitude and atlas codes. Match the country, locality and aliases against cities500 or the corresponding country extract. Confirm ambiguous names before using a point. These layers use town centers and a country outline. They make no claim about the areas served by an office.

- **United Kingdom** uses the [DVLA memory tags](https://assets.publishing.service.gov.uk/media/6694e379fc8e12ac3edafc60/inf104-vehicle-registration-numbers-and-number-plates.pdf#page=5). HW uses the Isle of Wight marker for island residents. MN and NF remain list-only. See the [exceptions](corrections.md).
- **Norway** uses matches between the atlas and [Statens vegvesen](https://www.vegvesen.no/kjoretoy/eie-og-vedlikeholde/skilt/skiltserier/). The outline includes Svalbard. FH and ZN share the Longyearbyen point.
- **Namibia, Lebanon and Côte d’Ivoire** use towns in the respective atlas tables. Côte d’Ivoire shows the historical system.
- **Greece** uses the [regional series table](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Greece) and [town directory](https://globallicenseplates.com/en/countries/greece/region-codes/). Map by series, since Kos and Rhodes, Agrinio and Messolonghi, and Myrina and Mytilene have distinct codes within the same wider areas. The three reserved ΖΕ, ΖΙ and ΖΟ series belong to Athens. The search accepts Greek and visually equivalent Latin letters. Preserve both NX (Thessaloniki motorcycles) and ΝΧ (prefectural trucks) as separate entries. Taxi and truck series stay off the map.

## Capital coverage

Run `node scripts/maps/generate.js path/to/extracts --capitals` with `ne.zip` and the [MIMU/OCHA GeoJSON archive](https://data.humdata.org/dataset/3ac9b527-dff2-4b9f-a16e-476aa821896a/resource/fb9131c1-316b-45a6-a2f0-ad83377d61f4/download/mmr_admin_boundaries.geojson.zip) saved as `mmr.zip`. Use the ADM1 edition with Nay Pyi Taw (MMR.018) separate from Mandalay (MMR.010). The [Road Transport Administration Department](https://www.myanmarrtad.com/?q=node%2F22) lists NPW. Group Bago East and West and the three Shan records before simplification.

The same command overlays GeoNames cities500 points on the existing Natural Earth layers for [Belmopan](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Belize), [Ashgabat](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Turkmenistan) and [Tehran](https://hamirent.com/blog/iranian-car-plate-number/). Keep city codes off the surrounding polygons. Tehran’s marker groups the atlas entries for Tehran City and excludes shared Tehran / Alborz codes. A marker indicates the locality only.

Norway’s [national plate series](https://www.vegvesen.no/kjoretoy/eie-og-vedlikeholde/skilt/skiltserier/) include electric vehicles. Keep these special codes searchable without an Oslo marker.

## Other regional maps

The other regional maps use the source editions in NOTICE. Compare the source ID, local and English names, aliases, neighboring polygons and the atlas entry before filling a gap. Some Natural Earth records use historical names or duplicate a neighbor's name. In particular, AFG-1753 is Daykundi and KHM-1787 is Kampong Speu. Unidentified source geometries stay unassigned. Chinese outlines select province prefixes. Indonesian provinces with several local issuing areas must not be assigned to just one of them.

## Subregional layers

Run `node scripts/maps/generate.js path/to/extracts --subregions` with `ne.zip` from the table above and [powiaty.json from the August 2025 Geoportal extract](https://github.com/waszkiewiczja/GeoJSON-Polska-Wojewodztwa-Powiaty-Gminy). To refresh just the local markers, run `node scripts/maps/generate.js path/to/extracts --local-towns` with `ne.zip`. Run the data tests after generation.

- Poland uses four-digit TERYT codes in `powiats.json`. Match the voivodeship and city or county name in [Annex 13, pages 79–88](https://api.sejm.gov.pl/eli/acts/DU/2024/1709/text/O/D20241709.pdf#page=79) to the extract and retain only codes in the atlas. Use an empty array for an unmatched shape. The 16 layers have 380 boundaries and 439 distinct local codes. The [Warsaw entry on page 83](https://api.sejm.gov.pl/eli/acts/DU/2024/1709/text/O/D20241709.pdf#page=83) lists 15 suffixes for the capital. The W-series codes and supplementary AE share the city outline (1465). Borough names are search hints only. The historical STY stays in the list. A supplementary voivodeship code opens the same layer as its primary code.
- Malaysia (Kedah, Sabah and Sarawak) and South Africa (Western Cape) use Natural Earth province outlines. `child-places.json` follows the town marker format above. Each point identifies a named town in the atlas and may represent several codes. A code may have several locations, including QC in Sarawak. For China use the [separate generator](china.md).

Brazzaville (COG-4855) is assigned code 4 under [Article 34](https://sgg.cg/textes-officiels/decrets/2003/congo-decret-2003-61.pdf#page=5). Zone IX in Peru includes Lima, Lima Province and Callao. Jakarta’s B crosses provincial borders. Keep its five town markers on the country map and use `related` on the Jakarta outline.

## Adding a local series

Each country table can declare `groups`. A key matches a parent polygon's prefix, first code, or, for an unassigned outline, its source ID. Its value lists the exact child codes from the table. Every child belongs to a single group. Add an optional layer under the same key in `src/data/subregions`. Without a layer the viewer shows the parent outline for context and keeps the children searchable. Never assign a local code to a whole parent polygon just to fill a gap.

- India uses the [Maharashtra transport directory](https://transport.maharashtra.gov.in/1184/Regional-Offices) for MH-01 through MH-50. The 50 Maharashtra markers include MH-48 at Virar East and MH-07 at Oros. [Delhi’s zonal directory](https://transport.delhi.gov.in/transport/vehicle-registration) gives DL-01 through DL-13. The locality references are documented below. The [Kerala transport directory](https://mvd.kerala.gov.in/sites/default/files/project_attachments/2nd_phase_vltdimplementation_enlistment.pdf#page=11) gives KL-01 through KL-18. See [inventory notes](inventories.md) for KL-19 through KL-86. KL-15 covers the statewide nationalised sector. Use Painavu for KL-06 and Kakkanad for KL-07. The state prefix and its numbered offices are independent search targets.
- The [Koshi schedule](inventories.md) adds six provincial offices. Nepal also includes four office numbers under Sudurpashchim, from the [provincial rules, page 36](https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%B8%E0%A5%81%E0%A4%A6%E0%A5%82%E0%A4%B0%E0%A4%AA%E0%A4%B6%E0%A5%8D%E0%A4%9A%E0%A4%BF%E0%A4%AE%20%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%A6%E0%A5%87%E0%A4%B6%20%E0%A4%B8%E0%A4%B5%E0%A4%BE%E0%A4%B0%E0%A5%80%20%E0%A4%A4%E0%A4%A5%E0%A4%BE%20%E0%A4%AF%E0%A4%BE%E0%A4%A4%E0%A4%BE%E0%A4%AF%E0%A4%BE%E0%A4%A4%20%E0%A4%B5%E0%A5%8D%E0%A4%AF%E0%A4%B5%E0%A4%B8%E0%A5%8D%E0%A4%A5%E0%A4%BE%20%E0%A4%A8%E0%A4%BF%E0%A4%AF%E0%A4%AE%E0%A4%BE%E0%A4%B5%E0%A4%B2%E0%A5%80%20%2C%E0%A5%A8%E0%A5%A6%E0%A5%AE%E0%A5%A6_uk1qetk.pdf#page=36). The [Gurjudhara transport office](https://mosa.bagamati.gov.np/pages/vehicle-ttransfar-7/) documents Bagmati 02 motorcycle lots. The province qualifies each number in search. Do not treat office directory row numbers as registration numbers.
- Nigeria includes six Federal Capital Territory council series from [Naira Autos](https://www.naira.autos/blog/abuja-fct-plate-number-codes) and [Awoof Cars](https://awoofcarsauction.com/plate-number-codes/abuja). [Awoof Cars](https://awoofcarsauction.com/plate-number-codes/lagos) and [Naira Autos](https://www.naira.autos/blog/lagos-plate-number-codes) list 20 Lagos council codes. AAA uses the [Lagos Island council reference point](https://www.geonames.org/9485476/lagos-island-local-government-area.html) because the same-named locality lacks a council assignment. EKY uses [Ikoyi](https://www.geonames.org/2337889/ikoyi.html), a [ward of Eti-Osa](https://lasiec.gov.ng/electoral-wards/). The locality also named Eti-Osa in Oshodi/Isolo belongs to a different council. KTU stays under Lagos without a marker because [CarPaddy](https://carpaddy.com/blog/2021/05/18/what-do-plate-numbers-mean-when-you-do-new-car-registration-in-lagos/) gives a different locality. See [inventory notes](inventories.md) for the Rivers State council codes.
- Myanmar maps two Yangon township examples, YGN-13 and YGN-38, cross-checked against the [township directory](https://www.automobiledirectory.com.mm/article/car-number-plate-by-township.html), [North Dagon example](https://globallicenseplates.com/en/countries/myanmar/region-codes/) and [Dagon example](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Myanmar). The [Mandalay example](https://ieeexplore.ieee.org/document/10533090/) identifies MDY-17 as Patheingyi. Run `node scripts/maps/generate.js path/to/extracts --townships` with the same `mmr.zip` used for capitals. See [inventory notes](inventories.md) for five more Yangon prefixes. Only match confirmed township names to MIMU ADM3 IDs, keeping Dagon separate from Dagon Myothit (North). The rest of the region supplies context. The directory is a proposal. Do not infer the remaining numbers.
- Senegal's [decree](https://www.lexenegal.sn/code/decret-2018-711-modifiant-decret-2004-13-permis-de-conduire-immatriculation/art-premier) places the department number below the region. [DK 01](https://globallicenseplates.com/fr/countries/senegal/) and [DK 04](https://dakarmidi.net/nouvelles-plaques-dimmatriculation-ce-qui-va-changer/) are examples only.
- Morocco, Indonesia and Mongolia group existing atlas entries by the places named in their descriptions. For Indonesia, match towns in [the Java directory](https://daihatsu.co.id/tips-and-event/tips-sahabat/detail-content/daftar-kode-plat-nomor-kendaraan-di-indonesia/) against GeoNames within the province. M on Madura highlights Bangkalan, Sampang, Pamekasan and Sumenep. The province remains hatched. Mongolia uses Nalaikh, Baganuur and Sükhbaatar in the National Statistical Office outlines. See [Indonesia and Morocco](complex-series.md) for additional island and district markers.

### Additional locality checks

- [Libya’s municipal series](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Libya) use GeoNames LY locality points from `--towns`. The old district polygons covered other issuing towns. Use Al Jawf for Kufra's seat, and leave 11, 37, 45 and 55 unresolved. Check transliterations against the [Libya toponymic factfile](https://assets.publishing.service.gov.uk/media/68664e9d1f124a0bb0a3a9cc/Libya_toponymic_factfile.pdf).
- [Norwegian plate series](https://www.vegvesen.no/en/vehicles/own-and-maintain/number-plates/number-plate-series/?lang=en) list 13 codes shared by Asker and Bærum. Both locations appear for each code. Fuel and diplomatic series remain nationwide.
- [Belize town codes](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Belize) use `--capitals` to overlay eight towns on the six district shapes. Confirm Santa Elena in Cayo and San Pedro in Belize District against the GeoNames BZ extract.
- The [Delhi DTO roster](https://transport.delhi.gov.in/transport/whos-who) and [April 2026 order](https://transport.delhi.gov.in/sites/default/files/Transport/circulars-orders/dtos_order.pdf) supersede the [earlier directory](https://transport.delhi.gov.in/transport/vehicle-registration). Retain previous locations as aliases only. DL-02 shares two reference points at Jam Nagar House and Kirby Place. DL-11 and DL-13 share one Rohini locality marker. DL-01 uses Civil Lines for Mall Road and DL-05 uses Gokalpur for East Gokulpur. GeoNames IN supplies the reference points except [Jam Nagar House](https://en.wikipedia.org/wiki/Jamnagar_House), [Hari Nagar](https://housing.com/pin-code/hari-nagar-new-delhi-pin-code-110064), [Sarai Kale Khan](https://en.wikipedia.org/wiki/Sarai_Kale_Khan) and [Raja Garden](https://housing.com/pin-code/raja-garden-new-delhi-pin-code-110027). Points represent localities, not office addresses.
