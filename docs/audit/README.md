# Plate data review

On 31 December 2026 we checked the 211 entries in the [country inventory](../../src/data/current-license-plates.json) against the five illustration files and English detail files. The tables use the lowercase filename key, dropping the trailing question mark on 20 internal identifiers and retaining the space in `irq kr`.

| Record | Entries | Verified | Reviewed | Directories | Dynamic | Fixed area | Galleries | Images |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Africa](africa.md) | 55 | 40 | 15 | 32 | 18 | 8 | 25 | 59 |
| [Americas](americas.md) | 38 | 28 | 10 | 13 | 5 | 7 | 25 | 72 |
| [Asia](asia.md) | 50 | 28 | 22 | 37 | 23 | 9 | 14 | 56 |
| [Europe](europe.md) | 52 | 42 | 10 | 27 | 22 | 0 | 30 | 116 |
| [Oceania](oceania.md) | 16 | 9 | 7 | 5 | 1 | 4 | 13 | 42 |
| Total | 211 | 147 | 64 | 114 | 69 | 28 | 107 | 345 |

**Verified** means the cited evidence supports the core ordinary passenger design and serial family shown. **Reviewed** flags a material gap, conflicting sources or a design whose current use needs confirmation. Both categories include simplifications. A photograph establishes a visible example, sometimes from an older series. Its date alone cannot establish an issue period.

We compared rendered illustrations and gallery images with the cited references. Gallery source URLs remain with each image in the [detail files](../../src/data/countries/en/). The records identify limitations in the evidence, including geographic coverage, rollout dates, front and rear variants and omitted marks. Exact fonts, official seals, every local allocation, the validity of individual registrations and all map boundaries remain unverified.

The directory check exercised all 6,602 rows. Of those, 5,015 substituted a code, 69 matched a template's default and 28 matched fixed artwork. The remaining 1,490 retained a representative example. This includes historical, special, reference-only and unsupported codes. A code can identify an issuing office or a freely chosen marking, so even a match does not establish a vehicle's current location.

## Tracing the changes

Each row's key identifies the [country detail file](../../src/data/countries/en/) for gallery classifications, titles and directory entries. The matching key in the [continent file](../../src/data/plates/) supplies the serial, colours, markings and supported area codes. The [Guinea](../../src/data/maps/rg.json) and [Peru](../../src/data/maps/pe.json) maps also needed new code assignments so that a lookup highlights the corresponding region.

| Files | Reason for the change |
| --- | --- |
| [standardPlate.ts](../../src/utils/standardPlate.ts) and [PlateIllustration.vue](../../src/components/detail/PlateIllustration.vue) | Separate fixed area designs from templates, handle island-specific serial formats and draw country-specific bands, side marks and footer colours. |
| [PlateExample.vue](../../src/components/detail/PlateExample.vue) | Announce whether the illustration matches the selected area and explain unsupported selections in the expanded view. |
| [DetailCodesContent.vue](../../src/components/detail/DetailCodesContent.vue) and [DetailExampleImagesContent.vue](../../src/components/detail/DetailExampleImagesContent.vue) | Keep search usable at large text sizes and show long names, gallery captions and map codes in full. |
| [Overview.vue](../../src/views/Overview.vue), [Detail.vue](../../src/views/Detail.vue), [Header.vue](../../src/components/header/Header.vue) and [PageHeader.vue](../../src/components/shared/PageHeader.vue) | Let grids shrink, controls stack and long headings wrap without displacing touch targets. |
| [Inventory](../../src/data/current-license-plates.json), [country.model.ts](../../src/models/country.model.ts), [countries.ts](../../src/stores/countries.ts), [AboutDialog.vue](../../src/components/header/AboutDialog.vue) and [README](../../README.md) | Correct country notes, document coverage and display the same calendar date across time zones. About reads the inventory count directly and adapts to enlarged text. |
| [plates.test.js](../../scripts/plates.test.js), [corrections.test.js](../../scripts/corrections.test.js) and [browser.js](../../scripts/maps/browser.js) | Check gallery titles and classifications, regional assignments and the visible relationship between search results, captions and map links. |
