<p align="center">
  <img src="./src/assets/logo.svg" alt="Plate Atlas logo" width="128" />
</p>

<h1 align="center">Plate Atlas</h1>

<p align="center">Explore the World, One License Plate at a Time.</p>

<p align="center">
  Free and open-source reference for international vehicle registration codes and license plate examples.
</p>

<p align="center">
  <a href="https://timii.github.io/plate-atlas">Try it out</a>
  &middot;
  <a href="https://github.com/timii/plate-atlas/issues">Report an Issue</a>
  &middot;
  <a href="./LICENSE">MIT Code License</a>
</p>

## About

Plate Atlas is a free, open-source reference for international vehicle registration codes and license plate examples.

Search by country, territory, area name or code, filter by continent, save favorites and explore the map. Open an illustration for a larger view and a description of the format where available. Photo galleries include older and special plates. Galleries use smaller images for large photos and preserve vector artwork. Open a preview for full resolution online. On desktop, hovering over a photo for 200 ms can preload its original if it is at most 512 KiB. On mobile, choose Compact (about 11.7 MB) to browse all 345 photos offline or Originals (about 106.7 MB) for full-resolution zoom. The download screen shows how much remains and reuses saved images when you upgrade.

The [dataset](./src/data/current-license-plates.json) was updated on **January 1, 2027**. It covers **211 countries and territories**, each with an illustration. There are 114 regional directories with 6,602 entries, including historical series and special codes. The 107 galleries contain 345 images.

The **Standard plate** shows a typical example. In 69 directories, supported codes change the lettering. The United States, Canada and Australia have individual illustrations for all 73 listed jurisdictions. Search for a name or abbreviation such as Texas or TX to see the plate and its identifying features. Another 25 directories have an illustration for one specific area. If the selected area has no illustration, the card identifies the example shown and the map link still opens the selection.

Illustrations simplify lettering, emblems, scenery and proportions. They show one passenger design per jurisdiction, including some dated examples. They do not establish that a specific registration was issued or that the design is the latest available. See the [regional sources and limitations](./NOTICE.md#regional-illustrations).

The list and map load more rows as you scroll. England, Northern Ireland, Scotland and Wales appear alphabetically as links into the United Kingdom directory. They share its favorite and count as one UK entry in the inventory. England, Scotland and Wales filter Great Britain’s issuing offices. Northern Ireland has its own format example. Search also recognizes alternative names such as Czechia, South Korea and Holland.

**Data accuracy.** The December 2026 review covered all 211 entries. Sources supported the main passenger plate design and serial format for 147 entries. For the other 64, evidence was incomplete or conflicting, or the current use of the design needed confirmation.

## Contributing

Corrections and improvements are welcome. If you notice inaccurate plate data, missing examples, or UI issues, open an issue or submit a pull request:

- [Open an issue](https://github.com/timii/plate-atlas/issues)
- [Open a pull request](https://github.com/timii/plate-atlas/pulls)

Use TypeScript for application code, maintenance scripts and tests. Run `npm ci` at the repository root to install all development tools. Run `npm run type-check`, `npm run lint` and `npm test` before submitting changes. Lint applies fixes. Vitest runs the unit and dataset checks, and the standalone scripts run through tsx. See the [map maintenance guide](./scripts/maps/README.md) for the generator and browser checks.

Vite generates WebP thumbnails with Sharp when they save space, encodes the Rubik fonts as WOFF2 and converts eligible SVG map paths to relative coordinates without rounding. Production builds bundle flags for offline use. The original photos, fonts and map data stay unchanged.

> When working on the dataset, rerun `npm run sync-images` if you add or update remote image references so the local mirrors stay in sync.

When changing plate data, update `lastUpdate` in the dataset using the calendar date (YYYY-MM-DD) and refresh the counts above if coverage changes. Code-only releases keep the previous data date.

## Data Sources and References

Plate Atlas uses data and image references gathered from public reference sites and community archives. Source URLs are preserved in the JSON data files where possible.

- [Wikimedia Commons](https://commons.wikimedia.org/)
- [Wikipedia](https://www.wikipedia.org/)
- [Plate Shack](https://www.plateshack.com/)
- [Olav's Plates](https://www.olavsplates.com/)
- [License Plate Mania](https://www.licenseplatemania.com/)
- [World License Plates](https://www.worldlicenseplates.com/)

Mirrored images under `public/images/` are included for reliable loading and offline support. They remain subject to the copyright, license terms, and attribution requirements of their original sources. See [Asset and Data Notice](./NOTICE.md) for details.

## License

The application code, scripts, and project documentation are licensed under the [MIT License](./LICENSE). Third-party images and referenced data are covered by their original sources; see [Asset and Data Notice](./NOTICE.md).
