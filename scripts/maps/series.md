# Regional series checks

Run `npm test -- series.test.ts` after updating these tables. Follow the [map maintenance guide](README.md) to regenerate the layers. District and county IDs are strings, including any leading zero.

## Poland

Match the city or county and voivodeship in [Annex 13, pp. 79–88](https://api.sejm.gov.pl/eli/acts/DU/2024/1709/text/O/D20241709.pdf#page=79) to its four-digit TERYT ID in `powiats.json`. The [2025 amendment](https://eli.gov.pl/api/acts/DU/2025/939/text/O/D20250939.pdf) adds DWW, LVB and ONX. The [2026 amendment](https://eli.gov.pl/api/acts/DU/2026/891/text/O/D20260891.pdf#page=2) adds CCE, CCM, STR, STN, NOZ and NOP.

The 437 primary combinations use the first voivodeship letter. They include authorized series that may have yet to enter circulation. Two supplementary combinations have [reported local issuance](https://auto.dziennik.pl/aktualnosci/artykuly/11421296%2Ckoniec-ery-litery-w-na-mazowszu-urzedy-wydaja-juz-zupelnie-inne-tablice.html). AE shares the Warsaw outline and AP shares the Płock outline. Both belong to group W. Annex 13, p. 85 lists J for Jaworzno and RS and L for Ruda Śląska, giving SJ, SRS and SL. The former atlas spellings SJJ and SLR do not appear in that schedule. STY remains searchable as a historical district.

## Norway

The [Statens vegvesen schedule](https://www.vegvesen.no/kjoretoy/eie-og-vedlikeholde/skilt/skiltserier/) gives 414 distinct identifiers. Preserve all matches for CU, FZ, LD, NA and VS. The schedule places BB at Ørsta and LE at Vadsø. The [Norwegian plate directory](https://www.olavsplates.com/norway_codelist.html) also records EW for historical Drammen trade plates. Keep it searchable without a town marker. Keep nationwide series in the list. Mark both Svalbard series at Longyearbyen. Show both municipalities for the 13 Asker and Bærum series.

Markers in `places.json` identify towns. [Hafslund](https://www.vegvesen.no/om-oss/kontakt-oss/trafikkstasjoner/hafslund/) shares the Sarpsborg marker. [Setesdal](https://www.vegvesen.no/om-oss/kontakt-oss/trafikkstasjoner/setesdal/) uses Evje and [Orkdal](https://www.vegvesen.no/om-oss/kontakt-oss/trafikkstasjoner/orkdal/) uses Orkanger.

## Kosovo

[Ministry of Internal Affairs instruction 01/2026, Article 6](https://mpb.rks-gov.net/Uploads/Documents/Pdf/AL/12440/UDH%C3%8BZIMI%20ADMINISTRATIV%20%28MPB%29%20NR.%2001-2026%20P%C3%8BR%20P%C3%8BRMBAJT%C3%8BN%20DHE%20FORM%C3%8BN%20E%20TARGAVE%20T%C3%8B%20REGJISTRIMIT.pdf#page=5) names seven regions. The markers use the regional seats from GeoNames cities500 (`XK`, PPLC and PPLA). The Natural Earth subdivisions do not establish the registration boundaries. Keep the existing plate examples alongside the new codes.

## Germany

Use the current issuing district in `districts.json`. An older place name is a search alias. [ADAC's directory](https://www.adac.de/rund-ums-fahrzeug/auto-kaufen-verkaufen/kfz-zulassung/kfz-kennzeichen-deutschland/) explains that Wolfsburg requested WBG as a reserve. Retain WOB until issuance is confirmed.

| District ID | Additional codes | Evidence |
| --- | --- | --- |
| 05766 | DT, LE | [Lippe](https://www.kreis-lippe.de/kreis-lippe/aktuelles/meldungen/fachbereich-ordnung-verkehr-verbraucherschutz/strassenverkehrsamt/wunschkennzeichen-le-dt.php) |
| 05770 | LK | [Minden-Lübbecke](https://www.minden-luebbecke.de/unsere-aemter/strassenverkehrsamt/zulassungstelle/wunschkennzeichen/) |
| 08215 | BR | [Federal notice for Karlsruhe district](https://www.bundesanzeiger.de/pub/publication/t2Ds78UGUsJ6a4LdyYZ?0=) |
| 08226 | SNH | [Rhein-Neckar](https://www.rhein-neckar-kreis.de/start/service/zulassung.html) |
| 08315 | MÜL, NEU | [Breisgau-Hochschwarzwald](https://www.breisgau-hochschwarzwald.de/Start/Service_Seiten/mitteilung%2B18_07_23%2B13_54.html) |
| 08326 | DS | [Schwarzwald-Baar](https://www.lrasbk.de/Kennzeichen-DS/) |
| 09162 | MUC | [Munich city](https://stadt.muenchen.de/infos/aktuelles-kfz-zulassung?lang=de) |
| 09184 | MU | [Munich district](https://www.landkreis-muenchen.de/artikel/start-fuer-mu-neues-kfz-kennzeichen-ab-januar/) |
| 12069 | BEL | [Potsdam-Mittelmark](https://www.potsdam-mittelmark.de/de/aktuelles-veranstaltungen/alle-meldungen/bel-kennzeichen-bad-belzig) |
| 12072 | JB, LUK, ZS | [Federal notice for Teltow-Fläming](https://www.bundesanzeiger.de/pub/publication/vWAf4UiEAyjGqQYrBGk/content/vWAf4UiEAyjGqQYrBGk/BAnz%20AT%2007.01.2025%20B2.pdf) |
| 13075 | OVP, UER | [Federal notice for Vorpommern-Greifswald](https://www.bundesanzeiger.de/pub/publication/i5lVIBtW632kwjz85RJ?0=) |

### Shared German prefixes

A code can have several issuing districts. Keep one directory row per code and add it to each applicable outline after the primary code. Keep cities that administer their own registrations separate from the surrounding district. The district IDs in [the series tests](../series.test.ts) record the expected matches for all 31 prefixes reviewed in 0.2.4.

| Prefixes | Evidence for the district assignments |
| --- | --- |
| AIB, BUL, EBS, ESB, KEM, N, NAB, PAR, PEG, ROD, WER, WOR, WS | [Federal notice of 12 August 2013, section 8](https://www.bundesanzeiger.de/pub/publication/LqncKwX83aajIJeJGf8/content/LqncKwX83aajIJeJGf8/BAnz%20AT%2012.08.2013%20B4.pdf#page=2) and [Nürnberger Land](https://www.nuernberger-land.de/serviceleistungen/kennzeichen/wunschkennzeichen). Rosenheim District issues AIB and WS. Rosenheim City retains RO. |
| GEO | [Federal notice of 17 April 2014](https://www.bundesanzeiger.de/pub/publication/GMnnFeB9ebm6fFD6KeK/content/GMnnFeB9ebm6fFD6KeK/BAnz%20AT%2017.04.2014%20B5.pdf) and [Schweinfurt District](https://www.landkreis-schweinfurt.de/landratsamt/serviceleistungen-informationen/details/detail/wunschkennzeichen-1385) |
| MAI, MÜB, REH, ROL, SAN, VIB | [Federal notice of 13 August 2014](https://www.bundesanzeiger.de/pub/publication/1fAMUa1zjE5hXdnLGWF/content/1fAMUa1zjE5hXdnLGWF/BAnz%20AT%2013.08.2014%20B2.pdf) and [Landshut District](https://www.landkreis-landshut.de/themen/mobilitaet/kfz-zulassung/?orga=389f4491d746a43cc9dbd4be7d15676b&wunschkennzeichen=) |
| MAL | [Straubing-Bogen](https://www.landkreis-straubing-bogen.de/buergerservice/aktuelles-pressemitteilungen/altkennzeichen-1/) and [Landshut District](https://www.landkreis-landshut.de/themen/mobilitaet/kfz-zulassung/?orga=389f4491d746a43cc9dbd4be7d15676b&wunschkennzeichen=) |
| LF | [Federal notice of 25 October 2016](https://www.bundesanzeiger.de/pub/publication/JUoUt74NENj44gXbsks/content/JUoUt74NENj44gXbsks/BAnz%20AT%2025.10.2016%20B2.pdf) |
| BH | [Federal notice of 1 April 2015](https://www.bundesanzeiger.de/pub/publication/OVvvDhBEFKZdkVQ2Wks/content/OVvvDhBEFKZdkVQ2Wks/BAnz%20AT%2001.04.2015%20B6.pdf) |
| BK | [Börde](https://www.landkreis-boerde.de/pdffile_3203.pdf#page=1), [ADAC's Backnang entry](https://www.adac.de/rund-ums-fahrzeug/auto-kaufen-verkaufen/kfz-zulassung/kfz-kennzeichen-deutschland/) and [Schwäbisch Hall](https://serviceportal.lrasha.de/leistungsuebersicht/verkehr-ordnung/reservierung-wunschkennzeichen). The [federal correction of 10 April 2018](https://www.bundesanzeiger.de/pub/publication/kac0c5G2v8SA4ow9Gyo?0=) replaces HCH with BK for Schwäbisch Hall. The three districts span two states. |
| HCH, WOL | [Federal notice of 12 March 2018, section 2](https://www.bundesanzeiger.de/pub/publication/Ya5PvXoVnt38kJWkugA/content/Ya5PvXoVnt38kJWkugA/BAnz%20AT%2012.03.2018%20B3.pdf) |
| SLG, STO, ÜB | [Sigmaringen federal notice](https://www.bundesanzeiger.de/pub/publication/gDR8N2B5fABw4TXe6Cx?0=), [Ravensburg](https://www.rv.de/%2CLde/ihr%2Banliegen/fahrzeugzulassung/wunschkennzeichen), [Bodenseekreis](https://www.bodenseekreis.de/aktuelles/artikel/2020/01/kfz-kennzeichen-ueb-und-tt-ab-montag-reservierbar/) and [Konstanz](https://www.lrakn.de/service-und-verwaltung/aemter/strassenverkehr%20und%20schifffahrt/altkennzeichen%20sto). Keep [Büsingen's separate BÜS series](https://kreistag.lrakn.de/buergerinfo/getfile.asp?id=13102&type=do#page=2) outside STO. |
| ZW | [Federal notice of 2 February 2015](https://www.bundesanzeiger.de/pub/publication/XqI0lahz5fMJED3hL7J/content/XqI0lahz5fMJED3hL7J/BAnz%20AT%2002.02.2015%20B3.pdf) |
| FS | [Freising and Moosburg](https://www.kreis-freising.de/buergerservice/abteilungen-und-sachgebiete/verkehr/kfz-zulassungsbehoerde/zulassungsbereich-moosburg.html) have separate registration offices within the same district. Its existing outline covers both. |

The former local country list duplicated a subset of the atlas. The old German list included 52 other prefixes with successor codes in [ADAC's directory](https://www.adac.de/rund-ums-fahrzeug/auto-kaufen-verkaufen/kfz-zulassung/kfz-kennzeichen-deutschland/). Keep those out of current district assignments. Use former district seats as search aliases where the prefix is issued again.
