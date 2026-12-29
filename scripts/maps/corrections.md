# Registration areas and historical labels

Run these commands from the repository root with the [generator dependencies and extracts](README.md) installed. The country tables supply the searchable names.

```sh
node scripts/maps/generate.js path/to/extracts --vietnam
node scripts/maps/generate.js path/to/extracts --austria
node --test scripts/corrections.test.js
```

## Vietnam

Use the Natural Earth `ne.zip` extract with all 63 former provinces and cities. The [National Assembly resolution](https://www2.en.baochinhphu.vn/nghi-quyet-cua-quoc-hoi-ve-sap-xep-don-vi-hanh-chinh-cap-tinh-102250612191145158.htm) defines the mergers. The [July 2025 registration schedule](https://xaydungchinhsach.chinhphu.vn/huong-dan-dang-ky-xe-danh-sach-ky-hieu-bien-so-xe-cac-dia-phuong-sau-sap-xep-hop-nhat-119250709101200051.htm) assigns all 80 local numbers to 34 jurisdictions. Prefix 80 is national. The first code in each group supplies the map label, including 68 in An Giang. Former province names remain searchable as aliases. Each polygon combines the former Natural Earth outlines and therefore inherits their simplification.

## Austria

Save the [2021 municipal extract](https://raw.githubusercontent.com/ginseng666/GeoJSON-TopoJSON-Austria/81df08cced08b02a873f6375e17424e053a99ac0/2021/simplified-95/gemeinden_95_geo.json) as `atmunicipal.json`. Use the first three digits of each municipality ID for its political district, with these exceptions.

- [Styria](https://www.oesterreich.gv.at/de/themen/mobilitaet/kfz/5/1/Seite.061407) assigns LE to Leoben city and LN to the surrounding district. Separate the four BA municipalities and [nine GB municipalities](https://www.pe.groebming.steiermark.at/cms/ziel/67044375/DE/) from LI. Existing LI plates remain valid in the BA area.
- [Burgenland](https://www.oesterreich.gv.at/de/themen/mobilitaet/kfz/5/1/Seite.061402) assigns E to Eisenstadt and Rust.
- [Lower Austria](https://www.oesterreich.gv.at/de/themen/mobilitaet/kfz/5/1/Seite.061404) assigns KG to Klosterneuburg and SW to Schwechat and parts of three neighboring municipalities. The airport footprint is unavailable in this extract. The three split municipalities suggest BL and SW without assigning a full boundary. WU remains searchable for older plates.

## United Kingdom

Regenerate the town markers with the main generator and `places.json`. [DVLA INF104, page 5](https://assets.publishing.service.gov.uk/media/6694e379fc8e12ac3edafc60/inf104-vehicle-registration-numbers-and-number-plates.pdf#page=5) lists Brighton GW, Yorkshire exceptions YL, YU and YV, Borehamwood for KA–KL and LK–LT, and Theale for the Reading postal area. Luton and Stanmore remain [searchable former office names](https://www.cimt.org.uk/resources/codes/codes_u15_text.pdf#page=5). MN is reserved for the Isle of Man. The table omits NF, so the atlas retains the lookup without a Newcastle marker. HW uses the island reference point for Isle of Wight residents.
