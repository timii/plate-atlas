# Registration areas in Slovenia, Serbia, North Macedonia and Croatia

Run `node --max-old-space-size=4096 scripts/maps/generate.js path/to/extracts --balkans` at the repository root with the four files below. See [setup](README.md) and [boundary attribution](../../NOTICE.md). Run `node --test scripts/balkans.test.js` after rebuilding.

The four JSON files here group geographic source features by registration code. Shared edges inside an area are removed before rendering. If a source feature cannot be matched to the register, keep it separate. The English country tables include additional local names for search.

## Slovenia

Use [UPRAVNE_ENOTE.geojson](https://raw.githubusercontent.com/stefanb/gurs-rpe/43e1138aae88ca6706de5bb6b0e28d02137dcf01/data/UPRAVNE_ENOTE.geojson) from the 14 December 2026 extract of the [Slovenian Register of Spatial Units](https://podatki.gov.si/dataset/register-prostorskih-enot). The 58 administrative units match `slo.json` by `NAZIV`. [Articles 28–29](https://pisrs.si/api/datoteke/integracije/351959944#page=14) assign each unit to one of 11 registration areas. A municipal crest identifies the seat of an administrative unit. It does not create another letter code. For example, Piran belongs to KP and Cerknica to LJ.

## Serbia

Save [geoBoundaries SRB ADM2](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/SRB/ADM2/geoBoundaries-SRB-ADM2.geojson) as `SRB.geojson`. Match the 145 city and municipal records by `shapeName` in `srb.json`, preserving the source spelling. [Annex 1](https://reg.pravno-informacioni-sistem.rs/api/Attachment/prilozi/438541/prilog1.html) assigns Petrovac na Mlavi to PT and Bački Petrovac to NS. The register also lists seven areas outside this extract in Kosovo. The atlas handles Kosovo separately.

## North Macedonia

Use [Natural Earth Admin 1](https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_1_states_provinces.zip) as `ne.zip`. Match `adm1_code` in `nmk.json`. The [2019 schedule, Article 3](https://slvesnik.com.mk/Issues/cd7c4a5788224865a7fc383835475d18.pdf#page=2) groups the Skopje city municipalities and seven surrounding municipalities under SK. The [2020 amendment](https://slvesnik.com.mk/Issues/77051cc736f74b29be692142447b43a4.pdf#page=2) separates Pehčevo from Berovo. The 84 source polygons predate [Kičevo’s 2013 merger](https://kicevo.gov.mk/istorija-na-gradot/), so KI also includes Drugovo, Vraneštica, Zajas and Oslomej.

## Croatia

Save [geoBoundaries HRV ADM2](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/HRV/ADM2/geoBoundaries-HRV-ADM2.geojson) as `hr.geojson`. Match `shapeID` in `hr.json`. The [registration schedule](https://narodne-novine.nn.hr/clanci/sluzbeni/full/2017_12_130_2993.html) assigns Krk, Cres, Mali Lošinj and their neighbouring island municipalities to RI, and Murter-Kornati to ŠI. Match the 19 separate island polygons against the [ministry island inventory, sections 2 and 5](https://razvoj.gov.hr/UserDocsImages/Dokumenti/Otoci/KARTOGRAMSKI%20PRIKAZ%20SVIH%20MPNNOo-1.pdf). Gunja and Vrbanja appear under ŽU in the [2008 schedule](https://narodne-novine.nn.hr/clanci/sluzbeni/full/2008_12_151_4118.html) but are absent from the published 2017 list. Show ŽU as a historical lookup hint for both. Leave their current assignments open.
