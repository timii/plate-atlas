# Regional series checks

Run `node --test scripts/series.test.js` after updating these tables. Follow the [map maintenance guide](README.md) to regenerate the layers. District and county IDs are strings, including any leading zero.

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
