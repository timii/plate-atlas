# Registration inventory follow-up

Run `npm run --silent coverage:map -- --json` for the current inventory. The `exampleOnly` array lists each remaining gallery, its categories, number of images and number without individual titles. The totals cover indexed registrations only. A country can have a national series today and still have useful older identifiers. Check the year of an example before drawing conclusions from its letters.

## Current passenger series in galleries

Screened the 99 remaining galleries by category, format and caption. Micronesia and Palau now have searchable state names. The other 97 retain their examples. The screening records evidence in the atlas, without assuming that silence in a caption rules out a regional system. See [the review index](inventory.js) for each country.

- **Micronesia.** [State designs](https://matriculasdelmundo.com/en/micronesia.html) and [the plates in the gallery](https://www.plateshack.com/y2k/Micronesia/micronesiay2k.html) cover Chuuk, Kosrae, Pohnpei and Yap.
- **Palau.** The [state-by-state directory](https://www.worldlicenseplates.com/world/PA_PAL2.html) documents general passenger plates for 15 states. Hatohobei has no general series in this directory. Keep its outline unassigned. The gallery's Sonsorol example dates to 2001.
- Rebuild both with `node scripts/maps/generate.js path/to/extracts --island-states` using [Natural Earth](README.md#rebuilding-the-default-layers). Each full state name is a lookup key, as in the US directory. Do not turn ISO abbreviations into registration prefixes.
- **Locality evidence.** Liberia and Haiti show jurisdiction text. Kiribati and Tuvalu have council examples. The Northern Mariana Islands need an allocation table and Zambia needs dated series ranges. A caption naming the place of issue is insufficient for assigning serials.
- **Check current allocation.** Burkina Faso, the Bahamas, Colombia, Comoros, Eritrea, Guinea-Bissau and Somalia merit a separate check. For Burkina Faso, obtain a dated passenger schedule before combining [the earlier provincial numbers](https://libayuali.wordpress.com/2018/06/11/identification-des-plaques-de-vehicules/) and [later examples](https://globallicenseplates.com/en/countries/burkina-faso/).
- **Earlier series.** Defer old district, municipal and provincial clues including Moldova's pre-2015 plates. Finland's Åland example concerns a separate jurisdiction. The remaining galleries have no actionable assignment from this screen.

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

Further candidates include Moldova (former districts), Liberia (printed jurisdiction names), and Northern Mariana Islands (the current gallery notes incomplete allocation evidence). Burkina Faso needs a dated schedule to distinguish province and region numbers. No nationwide completeness claim follows from the gallery screen.

## Changes to previously indexed assignments

- **Italy.** Use [ISTAT's 2026 generalized province outlines](https://www.istat.it/storage/cartografia/confini_amministrativi/generalizzati/2026/Limiti01012026_g.zip) in UTM zone 32N. The [national regulation effective 28 October 2026](https://www.gazzettaufficiale.it/eli/id/2026/10/13/26G00198/sg) gives OT, OG, VS and SU. Use SU for territorial unit 119. Older SU stickers referred to South Sardinia. Preserve Roma for unit 258. A January statistical abbreviation alone is insufficient evidence of a plate identifier.
- **Mongolia.** The [National Statistical Office extract](https://data.humdata.org/dataset/a9b0a8a6-cb14-448e-b35c-aa5eb51b0557/resource/93b98b71-9788-407b-bf02-f5cb1a48a89e/download/mng_admin_boundaries.geojson.zip) includes the detached parts of Ulaanbaatar. Both national and local maps must use the same release. The [Baganuur district point](https://www.geonames.org/6618851/baganuur.html) is inside the eastern exclave. Avoid similarly named lakes in western Mongolia.
- **Morocco.** [Order 252-04, Official Bulletin 5192, page 486](https://archive.gazettes.africa/archive/ma/2004/ma-bulletin-officiel-dated-2004-03-04-no-5192.pdf#page=165) identifies provinces 17 and 41 as Moulay Yacoub and Fahs-Anjra. Code 20 identifies Meknès. Use the seat for this mixed group and leave former codes [12 and 21](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Morocco) searchable without modern boundaries.
- **United Kingdom and Norway.** [DVLA INF104, page 5](https://assets.publishing.service.gov.uk/media/6694e379fc8e12ac3edafc60/inf104-vehicle-registration-numbers-and-number-plates.pdf#page=5) restricts HW to Isle of Wight residents. Use the [island point](https://www.geonames.org/2633939/isle-of-wight.html). The [Norwegian schedule](https://www.vegvesen.no/kjoretoy/eie-og-vedlikeholde/skilt/skiltserier/) assigns ZN and FH to Svalbard. Show the [Longyearbyen service locality](https://www.vegvesen.no/om-oss/kontakt-oss/trafikkstasjoner/svalbard/) on the archipelago at its geographic latitude.
- **Armenia.** Keep the former [Artsakh assignments](https://globallicenseplates.com/en/countries/armenia/region-codes/) for 22 and 90 searchable under their former names. They do not establish a current issuing district.
- **Nigeria.** Match [Lagos registrations](https://carpaddy.com/blog/2021/05/18/what-do-plate-numbers-mean-when-you-do-new-car-registration-in-lagos/) to [Ajeromi-Ifelodun at Ajegunle](https://ajeromi-ifelodun.lg.gov.ng/), [Kosofe at Ojota](https://kosofelga.lg.gov.ng/) and [Ojo](https://www.geonames.org/7871297/ojo.html). [Eleme's council history](https://elemelga.rv.gov.ng/history/) places the headquarters at Ogale, within the Nchia area. Use [Ogale](https://www.mindat.org/feature-2591755.html) for NCH.
- **India.** The [Delhi office roster](https://transport.delhi.gov.in/transport/whos-who) names both [Jam Nagar House](https://en.wikipedia.org/wiki/Jamnagar_House) and Kirby Place (GeoNames 10263120, Kirbi Place) for DL-02. Both localities highlight together.

See [China](china.md) for three more Xinjiang assignments. Rebuild with the [main generator](README.md) using `--districts` for Italy, Mongolia and the four historic boundary layers, `--towns` for Albania, Norway and the UK, `--local-towns` for India and Nigeria, `--morocco` for the Meknès marker and `--china` for Xinjiang. Save the two linked archives under their original names alongside `ne.zip` and `world.geojson`.

## Additional coverage and evidence limits

### Previously gallery-only

- **Sweden.** The [Swedish state museums](https://www.statensmuseermtf.se/vara-museer-och-samlingar/vara-samlingar/transporthistoria/vaghistoriska-samlingarna/trafikhistoria/registreringsskyltar) reproduce the amended 1951 table. Use all 41 combinations in 25 jurisdictions. Stockholm city and county have distinct codes at a shared reference point. Use [county seats](https://www.statoids.com/use.html) including Mariestad for Skaraborg and Vänersborg for Älvsborg. The 1906 law took effect in 1907. The change to national plates took place over 1972–73.
- **Brunei.** Use the [short registration series in regulation 59](https://bruneitrade.mofe.gov.bn/Trade%20Regulation/Land%20Transport%20Department/Road%20Traffic%20Regulations%20%28Revised%20Edition%202007%29.pdf#page=28) and [exceptions](https://www.agc.gov.bn/AGC%20Images/LAWS/ACT_PDF/Cap68%2C%20Rg1.pdf#page=30). Compare the [transport department list](https://www.jpd.gov.bn/private-vehicle-regulations/) and [series chronology](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Brunei). The lists differ on BD, which is omitted here. Use town markers for the listed two-letter B series and KA through KH on pre-2006 plates. Keep single-letter B searchable without a town because [ROADPOL, p. 37](https://kapo.tg.ch/public/upload/assets/139201/License%20plate%20Guide%20Asia%202023%20ENG%20ROADPOL.pdf#page=37) lists it across all areas. KJ onward and three-letter numbers do not reliably identify a single office. Keep BG, BX, BZ, CC and DC separate.
- Run `--towns` for both. Coordinates are from the SE and BN GeoNames country files. Use the populated place 1820491 for Kuala Belait. Never infer a code from a modern example image.

### Authority and historical context

[German FZV Annex 2](https://www.gesetze-im-internet.de/fzv_2023/anlage_2.html) distinguishes official series from ordinary districts. BG remains valid but is no longer issued. 0 can identify a diplomatic registration. The individual 1-1 plate is explained in the format note. Highlight the 13 state-specific codes using existing state keys only for context. B, HB, HH and BN retain their ordinary map targets.

[Austria's official table](https://www.oesterreich.gv.at/de/themen/mobilitaet/kfz/5/1/Seite.061411) distinguishes state uses of B, K, S and W and the Graz exception. [Statistics Austria](https://www.statistik.at/stddoku/subdokumente/r_strassenverkehrsunfaelle_merkmalsverzeichnis_ab_2018.pdf#page=11) lists both ordinary GD for Gmünd and its diplomatic use in Styria. Keep the ordinary district as the map target. Link former districts to their successors using [Styria's mergers](https://www.verwaltung.steiermark.at/cms/dokumente/11684270_74837664/454022e5/Gesundheitsbericht%20Steiermark%202015_gesamt.pdf#page=35) and [the dissolution of Wien-Umgebung](https://www.noe.gv.at/noe/zahlen-fakten/noestat_2017_www200dpi.pdf#page=344). Opening a historical code leaves the modern district unselected until the user chooses the successor.

### Audit of 30 outlines previously lacking any lookup

Run the JSON coverage report to inspect each outline's ID, name and status. Local groups and related codes remain separate from direct assignments.

| Outlines | Decision |
| --- | --- |
| Ethiopia (1) | [Addis Ababa University, table 3.2](https://etd.aau.edu.et/server/api/core/bitstreams/23cd3a79-bc27-4e60-9121-471544dc090a/content#page=32) and [regulation 74/2001](https://chilot.wordpress.com/wp-content/uploads/2011/11/reg-no-74-2001-motor-vehicles-and-trailers-identification.pdf#page=11) agree on SP for the former Southern Nations region. Use the Latin code because the Ethiopic transcriptions differ. Keep ETH-3129 as a historical reference. [Modern regions differ](https://www.southethiopiarspo.gov.et/overview/). |
| Ghana (5) | [Ahafo came from Brong-Ahafo](https://www.nrsa.gov.gh/about-us/ahafo/). Suggest BA there. Use [the regional series](https://www.myjoyonline.com/dvla-zonal-codes-to-replace-vehicle-registration-year-on-number-plates-in-2026/) as predecessor hints only. [Western North](https://westernnorthrcc.gov.gh/profile-of-the-western-north-region/) came from Western (WR), [North East](https://nercc.gov.gh/about/) and [Savannah](https://www.nrsa.gov.gh/about-us/savanna/) from Northern (NR), and [Oti](https://ghanaculture.gov.gh/oti-region/) from Volta (VR). Current assignments remain open. |
| Pakistan (1) | Link the [former tribal areas](https://www.sdlr.kp.gov.pk/about) to KP for context after the 2018 merger. Administrative succession alone does not establish a plate series. |
| Papua New Guinea (2) | Offer H as related for [Enga](https://www.finance.gov.pg/about-us-2/provincial-and-district-finance-office/highlands-region/enga/) and Western Highlands. References disagree on [one province](https://openvan.camp/en/license-plates/papua-new-guinea/h) versus [both](https://globalplatecollector.com/plates/papua-new-guinea/h). |
| Mexico (1), Venezuela (2), UAE (1) | Natural Earth Admin 1 notes identify MEX+99? and VEN+99? as minor island features. Keep the existing IDs. Neither the islands, Venezuela’s Federal Dependencies nor ARE-347 (a shared zone in the extract) establish registration codes. |
| Croatia (2), Azerbaijan (1) | Show ŽU as a [2008 lookup hint](balkans.md) for Gunja and Vrbanja. Both are omitted from the [2017 ŽU table](https://narodne-novine.nn.hr/clanci/sluzbeni/full/2017_12_130_2993.html). [Khojali reporting](https://avtosfer.az/az/avtoxeber/xocalinin-xususi-avtomobil-seriyasi-niye-yoxdur-huquqsunas-ve-deputatdan-aciqlama-226207) conflicts with [a directory](https://surucu.az/nomre-kodlari/26-xocali). No reassignment of 26. |
| Japan (5), Syria (1) | The [Hokkaido office list](https://wwwtb.mlit.go.jp/hokkaido/touroku/08_etc/03_shikyoku/shikyoku.html) omits all five island municipalities. Leave them and Western al-Samadania unassigned. |
| Russian-issued plates (2) | [Order 766](https://sudact.ru/law/prikaz-mvd-rossii-ot-05102017-n-766/) lists 82 for Crimea and 92 for Sevastopol. [The 2014 reassignment](https://www.kommersant.ru/doc/2468522) explains historical Koryak plates. Keep 41 in Kamchatka. These codes identify the issuing system only. Both locations are in [Ukraine](https://digitallibrary.un.org/record/767883/files/A_RES_68_262-EN.pdf#page=2) and retain their separate Ukrainian series. |
| Malawi (1) | [Neno uses NN](https://www.rendszam.guru/data/mw/codes.html). The source also distinguishes Nsanje NE. |
| Nicaragua (2) | [La Prensa’s plate schedule](https://www.laprensani.com/2005/06/20/nacionales/1379792-gran-retraso-en-cambio-de-placas) gives RN and RS. Confirmed in [Bilwi](https://radiolaprimerisima.com/2026/07/12/muere-al-chocar-contra-un-bus-en-bilwi/) and [Bluefields](https://www.tn8.ni/sucesos/impacto-fatal-evitado-motociclista-y-pasajero-sobreviven-a-choque-en-bluefields/). |
| Central African Republic (1) | [The historical directory](https://www.rendszam.guru/data/rca/codes.html) and [the pre-2006 table](https://openvan.camp/en/license-plates/central-african-republic) agree on NM for Nana-Mambéré but differ on current use. Show the historical match only. |
| Republic of the Congo (1) | [Decree 2003-61, article 34, page 5](https://www.finances.gouv.cg/fr/download/file/fid/4328#page=5) gives 16 for Cuvette-Ouest. Use 15 for Mossendjo (GeoNames 2256895, regenerate with `--capitals`). Keep city series separate from department boundaries. |
| Sudan (1) | No independent confirmation of the West Darfur plate code. |

## Libyan locality references

Use [the municipality code table](https://globallicenseplates.com/en/countries/libya/region-codes/) for the area names. The map shows one documented locality per area. These points make no claim about the precise office, current service area or date of issue.

- **11 and 55.** [Brak](https://jlgs.ly/ojs/index.php/ojsdata/ar/article/view/7) lies in the east of the valley. [Reporting in 2014](https://alwasat.ly/news/libya/21137) places the Shati headquarters at Brak and the western directorate meeting at Tamsan. Use GeoNames 2218478 and 2209904 respectively. The [2019 merger](https://alwasat.ly/news/libya/255267) makes current boundaries unreliable for these two series.
- **37.** [Libya’s news agency](https://lana.gov.ly/post.php?id=209858&lang=ar) places the Baten Al Jabal municipal council at Tiji (2209970).
- **45.** [The municipality's administrative complex](https://lana.gov.ly/post.php?id=49412&lang=ar) is in Jarjar Ummah. Use the stable key `jarjar-ummah` and the rounded [OpenStreetMap locality reference](https://mapcarta.com/ar/W1123330485) near the municipal building (21.404 E, 32.773 N). See [attribution](../../NOTICE.md).

## Cases still needing evidence

| Country | Identifiers | Next evidence needed |
| --- | --- | --- |
| China | 沪C, 黑R | The [Shanghai driving restrictions](https://www.shanghai.gov.cn/nw12344/20200814/0001-12344_28765.html) do not define a registration office. The [Nongken series](https://www.doukuku.com/tool/chepaihao/hei-r) identifies a system. See the [Chinese locality notes](china.md) for resolved seats and islands. Yecheng remains unconfirmed. |
| Myanmar | YGN-9, YGN-22, YGN-36, YGN-41, YGN-44 | See the [township evidence](inventories.md). Independent confirmation of the proposed assignments is missing. |
| Senegal | DK 01, DK 04 | See the [decree and Dakar examples](inventories.md#senegal). The schedule gives region letters only. |
| Nigeria | KTU | Resolve [Ketu](https://carpaddy.com/blog/2021/05/18/what-do-plate-numbers-mean-when-you-do-new-car-registration-in-lagos/) versus [Alimosho](https://awoofcarsauction.com/plate-number-codes/ktu) before adding a marker. |
| Morocco | 89 | The [directory](https://plaqueexpress.ma/plaque-immatriculation-maroc) flags Lagouira as absent from its source table. Verify actual issuance before locating it. |
| Papua New Guinea | H | Check the issuing area after the highlands split. |
| Sudan | DW, GK | The [state abbreviations](https://statoids.com/usd.html) also appear in administrative datasets. Confirm the vehicle series independently before changing the borders. Review the other existing Sudan identifiers against the same source. |
| United Kingdom | NF | The [DVLA table](https://assets.publishing.service.gov.uk/media/6694e379fc8e12ac3edafc60/inf104-vehicle-registration-numbers-and-number-plates.pdf#page=5) skips NF between NE and NG. Keep it as a searchable reference outside registration totals. |
