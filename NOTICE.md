# Asset and Data Notice

Plate Atlas is built from code, reference data, and image assets gathered from third-party sources.

## Code License

The application code, scripts, and project documentation are licensed under the [MIT License](./LICENSE).

## Data and Images

The repository includes vehicle registration code data, flag images, and license plate example images. These materials are compiled from the sources listed in the README and from the source URLs stored in the data files.

Mirrored images under `public/images/` are included so the app can load reliably and support offline use. They remain subject to the copyright, license terms, and attribution requirements of their original sources.

Source URLs are preserved in:

- `src/data/current-license-plates.json` for overview flag sources
- `src/data/countries/en/*.json` for license plate example image sources

Before reusing images or data outside this project, check the original source URL and follow the license or terms published there.

The England, Scotland and Wales SVGs in `src/assets/flags/` come from [flag-icons](https://github.com/lipis/flag-icons/tree/02abcfbeab8f666ff7ba9080adcfb799f56f66a8/flags/4x3) under the [MIT license](./src/assets/flags/LICENSE). Northern Ireland uses the [Union Flag](https://questions-statements.parliament.uk/written-questions/detail/2024-07-24/1475/).

## Regional illustrations

The regional illustrations use original simplified SVG drawings and illustrative serials. Reference images are not bundled with these drawings. Each design has its own `source`. Country defaults remain in the continent files. The `reviewedAt` date records when the references were checked, not when the plates were issued.

The January 2027 review compared [US series](https://en.wikipedia.org/wiki/United_States_license_plate_designs_and_serial_formats) and [photos](https://ricksplates.com/uscurrent.htm), [Canadian series](https://en.wikipedia.org/wiki/Canadian_licence_plate_designs_and_serial_formats) and [photos](https://matriculasdelmundo.com/en/canada.html), and the [Australian gallery](https://www.matriculasdelmundo.com/en/australia.html) with public records. Sources vary in scope. An issuer sample shows the design, while a law, archived announcement or government photo may confirm only one feature or an earlier issue. None certifies the illustrated serial.

- [Texas Classic](https://www.txdmv.gov/motorists/license-plates) and [California](https://www.dmv.ca.gov/portal/file/25vin12-pdf/) illustrate separate designs. California shows the earlier serial order. Florida and Utah each offer more than one standard choice.
- [Alberta](https://www.alberta.ca/alberta-standard-licence-plate) shows the November 2026 issue. [Nunavut](https://www.gov.nu.ca/en/newsroom/new-nunavut-licence-plates-now-available-2025-09-11) returned to a bear shape in 2025. The two bear outlines are schematic, with details omitted. The [Northwest Territories government](https://www.gov.nt.ca/en/newsroom/souvenir-nwt-licence-plates-available-through-nwt-tourism) identifies its plate shape as a trademark.
- [Alabama](https://www.revenue.alabama.gov/license-plates/standard-passenger/) shows the [January 2027 issue](https://www.revenue.alabama.gov/memo-new-and-reissued-plate-designs-disability-access-parking-credentials-mvd-memo-2026-009/). [Kansas](https://www.ksrevenue.gov/dovnewplate.html) shows the Statehouse design. [Louisiana](https://legis.la.gov/Legis/ViewDocument.aspx?d=1373174#page=2) shows the commemorative series introduced in 2025.
- [ICBC](https://partners.icbc.com/assets/5GMseymkqs8E4Otb8osoGQ/bulletin-33-new-licence-plate-configurations.pdf#page=2) documents British Columbia’s 2025 serial order. The [Northwest Territories gallery](https://www.plateshack.com/y2k/NWT2/nwt2.html) supplements the territory’s report. The New Brunswick and Yukon references document the bilingual name and gold panner respectively, not the latest series.
- [Jervis Bay’s 2016 bulletin](https://www.infrastructure.gov.au/territories-regions-cities/territories/jervis_bay/community/bulletins/bulletins-2016/bulletin-2016-02) confirms the limited YJJ series and centenary dates. The [ACT rules in force then](https://www.legislation.act.gov.au/DownloadFile/ni/2015-347/20150701-61316/PDF/2015-347.PDF#page=7) allowed ACT at the top or vertically on the left. The illustration uses the top position. The exact position on the centenary batch and current availability remain unconfirmed.
- The [Northern Territory registration guide](https://nt.gov.au/driving/rego/existing-nt-registration/rego-check) gives the serial pattern. A [2011 account of the first plate](https://www.lastmailfrombirdsville.com.au/media/History/EG%20Tom%20Kruse%20MBE/4.%20NRTHF%20Transmission%20July%202011-%20web.pdf#page=8) documents the ochre finish and slogan. A [photographed plate](https://globallicenseplates.com/en/countries/australia/states/northern-territory/) shows the diamond separators.
- [Transport Tasmania](https://www.transport.tas.gov.au/registration/number-plates/duplicate_and_replacement_number_plates) gives the regular plate dimensions. The [H-series photograph](https://globallicenseplates.com/en/countries/australia/states/tasmania/) and [earlier A-series photograph](https://commons.wikimedia.org/wiki/File:2008_Tasmania_registration_plate_A_22_ZJ.jpg) show the [tiger emblem](https://www.tas.gov.au/communications/brand-identity/corporate-brand-identity-elements/the-tasmanian-government-logo) and handwritten slogan. The Tasmanian and Northern Territory photographs document examples in use, without confirming current production specifications.

## Map boundaries

The local maps in `src/data/maps/` use simplified and projected boundaries. They link administrative areas to the atlas by registration code. Boundaries reflect the editions below and may differ from historical issuing districts. Small territories may be represented by location markers. Alaska and Hawaii are inset on the US map.

- World and default regional boundaries come from [Natural Earth](https://www.naturalearthdata.com/), public domain, Admin 0 at 1:50m and Admin 1 at 1:10m. Some subdivisions are grouped to represent larger areas.
- Germany uses [VG250 districts and municipalities, 31 December 2024](https://daten.gdz.bkg.bund.de/produkte/vg/vg250_ebenen_1231/2024/), © BKG (2026), [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), [data sources](https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_vg_nuts.pdf).
- Austria uses the [2021 municipal boundaries](https://github.com/ginseng666/GeoJSON-TopoJSON-Austria) from Statistik Austria, data.statistik.gv.at, and Stadt Wien, data.wien.gv.at, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Myanmar uses [Myanmar Information Management Unit administrative boundaries via OCHA](https://data.humdata.org/dataset/cod-ab-mmr) (ADM1 and ADM3, 2024), [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). Plate Atlas merged the Bago and Shan subdivisions within each region, matched documented township codes to their outlines, simplified the geometry and projected it for display.

Italian provincial boundaries use [ISTAT, administrative boundaries as of 1 January 2026](https://www.istat.it/notizia/confini-delle-unita-amministrative-a-fini-statistici-al-1-gennaio-2018-2/) under [CC BY 4.0](https://www.istat.it/note-legali/). Mongolia uses the [National Statistical Office of Mongolia via OCHA](https://data.humdata.org/dataset/cod-ab-mng) under [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). Plate Atlas simplified and scaled the outlines, matched registration codes and added local markers in Mongolia. See the [inventory notes](scripts/maps/inventory-follow-up.md) for individual sources.

Cambodia, Ghana, Kyrgyzstan, Laos, Papua New Guinea, The Gambia, Ukraine and Yemen use [OCHA Common Operational Datasets and the credited national providers](./scripts/maps/coverage-sources.md) for ADM1 under [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). Plate Atlas matched prefixes, merged the two Central River units, simplified the geometry and projected it for display.

Algeria, Kazakhstan and Mali use the [OCHA Common Operational Datasets](./scripts/maps/boundaries.md) for ADM1, under [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). Plate Atlas matched boundaries to regional series, simplified the geometry and projected it for display. [Mali](https://data.humdata.org/dataset/cod-ab-mli) (2025) uses Institut Géographique du Mali data. [Algeria](https://data.humdata.org/dataset/cod-ab-dza) and [Kazakhstan](https://data.humdata.org/dataset/cod-ab-kaz) (2023) use data from UNHCR and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The adapted databases in `dz.json` and `kz.json` are available under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

Additional layers are adapted from [geoBoundaries gbOpen](https://www.geoboundaries.org/), Runfola et al. (2020), [geoBoundaries, a global database of political administrative boundaries](https://doi.org/10.1371/journal.pone.0231866).

- Bangladesh (ADM2, Bangladesh Bureau of Statistics / OCHA ROAP, 2020) and Nepal (ADM1, Survey Department of Nepal, 2020) use [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/).
- Guam (ADM2, US Census Bureau, MAF/TIGER, 2021) is public domain. Palestine (ADM2, Open Data Watch, 2017) uses [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- DR Congo and Sri Lanka (ADM1), Morocco, Serbia and Slovakia (ADM2) use 2017 boundaries via Wambacher, [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The adapted map databases in `cgo.json`, `cl.json`, `maps/ma.json`, `subregions/ma.json`, `srb.json` and `sk.json` are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Slovenian registration areas are merged and simplified from [Register prostorskih enot](https://podatki.gov.si/dataset/register-prostorskih-enot), Geodetska uprava Republike Slovenije, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [14 December 2026 extract](https://github.com/stefanb/gurs-rpe/blob/43e1138aae88ca6706de5bb6b0e28d02137dcf01/data/UPRAVNE_ENOTE.geojson).
- Croatia (ADM2, 2021) uses geoBoundaries via osm-boundaries.com, [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The source metadata lists [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). The adapted database in `hr.json` is also available under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

Japan uses the [Ministry of Land, Infrastructure, Transport and Tourism's National Land Numerical Information](https://nlftp.mlit.go.jp/ksj/) (administrative areas, 2021), simplified by [SmartNews](https://github.com/smartnews-smri/japan-topography) and grouped into registration areas by Plate Atlas. 国土数値情報（行政区域データ）（国土交通省）を加工して作成。

Polish city and county boundaries are simplified from the August 2025 [Geoportal extract](https://github.com/waszkiewiczja/GeoJSON-Polska-Wojewodztwa-Powiaty-Gminy) and matched to [Annex 13 of the Polish registration regulation](https://api.sejm.gov.pl/eli/acts/DU/2024/1709/text/O/D20241709.pdf#page=79).

The Jarjar Ummah reference in Libya is rounded from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [way 1123330485](https://www.openstreetmap.org/way/1123330485), under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

Locality markers in Albania, Angola, Belize, Brunei, China, Côte d’Ivoire, Greece, India, Indonesia, Iran, Iraq (including the Kurdistan regional view), Kosovo, Lebanon, Libya, Malaysia, Mongolia, Montenegro, Morocco, Namibia, Nepal, Nigeria, North Korea, Norway, Palestine, the Republic of the Congo, South Africa, Sweden, Turkmenistan and the United Kingdom use [GeoNames](https://www.geonames.org/) coordinates, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), projected onto the country or regional outlines. [Map sources](scripts/maps/README.md) detail the additional locality references used for Delhi. See also the [town references](scripts/maps/coverage-sources.md), [office inventory](scripts/maps/inventories.md) and [Chinese localities](scripts/maps/china.md). They mark localities associated with codes, not exact office locations or jurisdiction borders.

See [map sources and maintenance](./scripts/maps/README.md) for assignment tables, geographic identifiers, modifications and coverage limits.

## Corrections

If an image, source, attribution, or license note appears incorrect, please open an issue or pull request with the corrected source information.
