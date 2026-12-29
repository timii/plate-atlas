# Registration inventory follow-up

Run `npm run --silent coverage:map -- --json` for the current inventory. The `exampleOnly` array lists each remaining gallery, its categories, number of images and number without individual titles. The totals cover indexed registrations only. A country can have a national series today and still have useful older identifiers. Check the year of an example before drawing conclusions from its letters.

## Former gallery-only countries

The 106 gallery-only countries and territories at the start of this pass were screened for place names and regional clues in the existing categories, captions and format text. Five now have searchable historical tables. The others still need independent evidence before adding a code. A municipality printed in full, a flag, a validation sticker or an example from a particular island does not define a prefix.

Preserve each category and its images under `examples` when adding an inventory. Use `kind: "historical"` for earlier series and leave them out of current example links. The geography is a reference for the named district or province, not a reconstruction of every earlier boundary. Do not assign a modern plate by matching its first letters against a historical table.

| Country | Assignment and checks |
| --- | --- |
| Albania | Match the [former district list](https://www.dna.nl/albania2.htm) and [codes](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Albania#District_abbreviations) to [district seats](https://en.wikipedia.org/wiki/Districts_of_Albania). Use 36 GeoNames populated places. The 12 present counties cannot substitute for these districts. |
| Spain | Use the [DGT 2000 annual report, page 13](https://www.dgt.es/export/sites/web-DGT/.galleries/downloads/dgt-en-cifras/publicaciones/Anuario_Estadistico_General/Anuario-estadistico-general-2000.pdf#page=13) and [historic variants](https://siago.org/matriculas-provinciales/). GE/GI, OR/OU and PM/IB each share a province. The [Ourense change](https://www.boe.es/eli/es/rd/1998/07/31/1735) illustrates why both codes remain searchable. |
| Gabon | Compare the [pre-2013 G series](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Gabon) with the [Senate province table](https://senat.ga/collectivites-locales/informations-generales/decoupage-administratif/). The digit after G identifies one of nine provinces. |
| Lesotho | Use the single-letter district system in the [historical table](https://matriculasdelmundo.com/lesotho.html) and the [later Thaba-Tseka entry](https://openvan.camp/en/license-plates/lesotho). The inventory does not interpret the new design or the earlier two-letter series. |
| Lithuania | The [1993–2004 passenger series](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Lithuania) used the second letter. Check J for Tauragė and T for Telšiai against the atlas example ATG. |

Further candidates include Moldova and Sweden (former districts or counties), Brunei (place-specific series), Liberia and Micronesia (printed jurisdiction names), and Northern Mariana Islands (the current gallery notes incomplete allocation evidence). Burkina Faso needs a dated schedule to distinguish province and region numbers. No nationwide completeness claim follows from the gallery screen.

## Changes to previously indexed assignments

- **Italy.** Use [ISTAT's 2026 generalized province outlines](https://www.istat.it/storage/cartografia/confini_amministrativi/generalizzati/2026/Limiti01012026_g.zip) in UTM zone 32N. The [national regulation effective 28 October 2026](https://www.gazzettaufficiale.it/eli/id/2026/10/13/26G00198/sg) gives OT, OG, VS and SU. Use SU for territorial unit 119. Older SU stickers referred to South Sardinia. Preserve Roma for unit 258. A January statistical abbreviation alone is insufficient evidence of a plate identifier.
- **Mongolia.** The [National Statistical Office extract](https://data.humdata.org/dataset/a9b0a8a6-cb14-448e-b35c-aa5eb51b0557/resource/93b98b71-9788-407b-bf02-f5cb1a48a89e/download/mng_admin_boundaries.geojson.zip) includes the detached parts of Ulaanbaatar. Both national and local maps must use the same release. The [Baganuur district point](https://www.geonames.org/6618851/baganuur.html) is inside the eastern exclave. Avoid similarly named lakes in western Mongolia.
- **Morocco.** [Order 252-04, Official Bulletin 5192, page 486](https://archive.gazettes.africa/archive/ma/2004/ma-bulletin-officiel-dated-2004-03-04-no-5192.pdf#page=165) identifies provinces 17 and 41 as Moulay Yacoub and Fahs-Anjra. Code 20 identifies Meknès. Use the seat for this mixed group and leave former codes [12 and 21](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Morocco) searchable without modern boundaries.
- **United Kingdom and Norway.** [DVLA INF104, page 5](https://assets.publishing.service.gov.uk/media/6694e379fc8e12ac3edafc60/inf104-vehicle-registration-numbers-and-number-plates.pdf#page=5) restricts HW to Isle of Wight residents. Use the [island point](https://www.geonames.org/2633939/isle-of-wight.html). The [Norwegian schedule](https://www.vegvesen.no/kjoretoy/eie-og-vedlikeholde/skilt/skiltserier/) assigns ZN and FH to Svalbard. Show the [Longyearbyen service locality](https://www.vegvesen.no/om-oss/kontakt-oss/trafikkstasjoner/svalbard/) on the archipelago at its geographic latitude.
- **Armenia.** Keep the former [Artsakh assignments](https://globallicenseplates.com/en/countries/armenia/region-codes/) for 22 and 90 searchable under their former names. They do not establish a current issuing district.
- **Nigeria.** Match [Lagos registrations](https://carpaddy.com/blog/2021/05/18/what-do-plate-numbers-mean-when-you-do-new-car-registration-in-lagos/) to [Ajeromi-Ifelodun at Ajegunle](https://ajeromi-ifelodun.lg.gov.ng/), [Kosofe at Ojota](https://kosofelga.lg.gov.ng/) and [Ojo](https://www.geonames.org/7871297/ojo.html). [Eleme's council history](https://elemelga.rv.gov.ng/history/) places the headquarters at Ogale, within the Nchia area. Use [Ogale](https://www.mindat.org/feature-2591755.html) for NCH.
- **India.** The [Delhi office roster](https://transport.delhi.gov.in/transport/whos-who) names both [Jam Nagar House](https://en.wikipedia.org/wiki/Jamnagar_House) and Kirby Place (GeoNames 10263120, Kirbi Place) for DL-02. Both localities highlight together.

See [China](china.md) for three more Xinjiang assignments. Rebuild with the [main generator](README.md) using `--districts` for Italy, Mongolia and the four historic boundary layers, `--towns` for Albania, Norway and the UK, `--local-towns` for India and Nigeria, `--morocco` for the Meknès marker and `--china` for Xinjiang. Save the two linked archives under their original names alongside `ne.zip` and `world.geojson`.

## Cases still needing evidence

| Country | Identifiers | Next evidence needed |
| --- | --- | --- |
| China | 京A, 京G, 沪C, 沪R, 闽K, 琼E, 黑P, 黑R, 吉K, 新R | Separate city, island, agency and special-zone uses. Confirm the full scope of 新R before marking Yecheng. |
| Myanmar | YGN-9, YGN-22, YGN-36, YGN-41, YGN-44 | See the [township evidence](inventories.md). Independent confirmation of the proposed assignments is missing. |
| Senegal | DK 01, DK 04 | Match department numbers to an issuance schedule. An image only confirms the number exists. |
| Nigeria | KTU | Resolve differing Lagos council references before adding a marker. |
| Libya | 11, 37, 45, 55 | Match the issuing areas to contemporary seats or dated boundaries. For example, [Baten Al Jabal](https://www.lgm.gov.ly/municipalities/باطن-الجبل/) contains several localities. |
| Morocco | 89 | A verified registration location and a suitable extent for Lagouira are missing. |
| Papua New Guinea | H | Check the issuing area after the highlands split. |
| Sudan | DW, GK | The [state abbreviations](https://statoids.com/usd.html) also appear in administrative datasets. Confirm the vehicle series independently before changing the borders. Review the other existing Sudan identifiers against the same source. |
| United Kingdom | NF | The DVLA table has no NF assignment. Preserve the existing lookup without an invented office. |
