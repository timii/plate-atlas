# Geographic search review

On 1 January 2027 the search review covered the 211 shipped countries and territories, all 114 regional directories and their 6,602 entries. The checks include internal identifiers ending in a question mark and the space in `irq kr`. They test discoverability and preserve the atlas's existing classifications. They do not establish that every regional series is current.

## Country names

All 211 display names and displayed identifiers return their original entries. We also checked 194 short names from the [Permanent Committee on Geographical Names list](https://www.gov.uk/government/publications/country-names/country-names-the-permanent-committee-on-geographical-names-for-british-official-use). Twelve did not appear verbatim in the normalized English display names, including Czechia, East Timor, North Korea and South Korea. Each short name now finds a result. The atlas retains its own display names and codes.

[Country aliases](../../src/utils/geographicSearch.ts) cover 47 entries, including local names, common variants and former names. Matches are search suggestions. For example, Holland leads to the Netherlands. A search for Congo still offers both countries, and Georgia can identify either a country or a US state. Dependencies with their own entries, such as Jersey, Guernsey and the Isle of Man, remain separate.

## United Kingdom

The [DVLA memory tag table](https://assets.publishing.service.gov.uk/media/6694e379fc8e12ac3edafc60/inf104-vehicle-registration-numbers-and-number-plates.pdf#page=5) associates C with Wales, S with Scotland and L with London. The filters group issuing offices by nation. The overview and map list include four alphabetical shortcuts to the UK directory, giving 215 browse rows for 211 inventory entries. [Northern Ireland uses the Union Flag](https://questions-statements.parliament.uk/written-questions/detail/2024-07-24/1475/).

- Scotland has 23 tags and Wales has 23. England contains the remaining 387 assigned tags. MN and NF are excluded from all three filters.
- Wales ranks ahead of New South Wales. Cymru and Alba also lead to their respective UK filters.
- Northern Ireland, Belfast and NI lead to a separate format example. [DVLA guidance](https://assets.publishing.service.gov.uk/media/5a7ef39f40f0b62305b84336/NIEVS_newsletter_Issue_3.pdf#page=6) distinguishes Northern Ireland and Great Britain series. The [DVLA Northern Ireland search](https://dvlaregistrations.dvla.gov.uk/nifixed/browse/?numbers=514&start=0) includes AAZ. The sample number is illustrative. The app has no separate Northern Ireland office directory or location markers.

## Regional names

The shared place index adds local search labels to 1,706 entries. It uses existing map names, short codes, German state membership and the parent names of grouped outlines without a plate code of their own. Geographic paths and photo metadata stay out of the index. The [regional alias list](../../src/data/area-aliases.json) also relates 54 existing identifiers to familiar search terms.

- [Spain's INE](https://www.ine.es/en/daco/daco42/codmun/cod_ccaa_provincia_en.htm) groups the provinces of the Canary Islands, Catalonia and the Basque Country. These entries retain their historical status.
- [France's INSEE](https://www.insee.fr/fr/information/7929497) identifies the Corsican departments and [Guyane](https://www.insee.fr/fr/metadonnees/geographie/departement/973-guyane). Corsica and French Guiana now find the corresponding entries.
- [Italy's Istat](https://www.istat.it/classificazione/codici-dei-comuni-delle-province-e-delle-regioni/) records provincial and regional membership for Sicily and Sardinia.
- All 16 German states use the existing district associations. English variants such as Bavaria and Lower Saxony complement the German names. Washington DC leads to the District of Columbia. London finds the L tags.

## Scope and maintenance

This is a finite directory search. It does not geocode arbitrary cities, infer registrations for missing territories or translate every place name. An alias can bring back multiple codes, and a matched name does not guarantee a dedicated illustration. In particular, Texas links to the correct map selection while the US artwork depicts California.

The [search tests](../../scripts/geographic-search.test.ts) exercise the inventory, geographic aliases and UK filters. Add regional aliases only when they can be tied to existing identifiers. Preserve exact plate matches and check partial matches in other countries.
