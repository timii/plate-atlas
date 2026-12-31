import type { ICountryDetailCodesWithFormat } from '../../src/models/country.model'

// Review the registration schedule separately from the map's geographic sources.
// A linked note may cover only some series. Never infer completeness from a map.
const notes = {
  'inventories.md': 'ind wan mya nep sn',
  'inventory-follow-up.md': 'al am bru e fsm g i ls lt mgl pw rus s',
  'corrections.md': 'a uk vn',
  'series.md': 'd n pl rks',
  'balkans.md': 'hr nmk slo srb',
  'china.md': 'cn',
  'complex-series.md': 'ma ri',
  'boundaries.md': 'dz f kz rmm',
  'coverage-sources.md': 'az eth gh gu mal mw pe png ps tj ua yv za',
  'README.md': 'bh bht ci gr j nam rcb rl',
}

// These are observations about the gallery, not findings about national law.
const galleryReview = {
  'locality evidence': 'kir lb mp rh tuv z',
  'check current allocation': 'bf bs co com er gw so',
  'earlier series': 'bih cr eak is md om rc rch',
  'separate jurisdiction': 'fin',
  'no assignment identified':
    'ag and b brn bvi bw cu cy dk dj dom dy eat eau eaz es est fji fl fo gba gbg gbj gbm gbz gca ge guy h hk hkj hn il ja ksa kwt kan l lv m mc mh ms mv nau nl nz p pa pr py q ra rsm ru rwa sgp sme sol sy stp tg tl tn to tt v vu wal wd wg wl ws wv zw',
}

function indexByCountry(grouped: Record<string, string>) {
  const index = new Map<string, string>()
  for (const [label, keys] of Object.entries(grouped)) {
    for (const key of keys.split(' ')) {
      if (index.has(key)) throw new Error('Duplicate country in source review: ' + key)
      index.set(key, label)
    }
  }
  return index
}

export const galleryStatus = indexByCountry(galleryReview)
export const sourceNotes = indexByCountry(notes)

// Only compare parents when every state or province can host local offices.
// An example in each province says nothing about the number of missing offices.
const schedules: Partial<Record<string, { parents: number; unit: string }>> = {
  ind: { parents: 36, unit: 'states and territories' },
  wan: { parents: 37, unit: 'states and federal territory' },
  nep: { parents: 7, unit: 'provinces' },
  mya: { parents: 15, unit: 'states, regions and union territory' },
}

export function inventoryFor(key: string, details: ICountryDetailCodesWithFormat) {
  const entries = details.entries.filter((entry) => !entry.kind)
  const codes = new Set(entries.map((entry) => entry.code))
  const groups = Object.entries(details.groups ?? {})
  const parents = groups.filter(([, children]) => children.some((code) => codes.has(code)))
  const children = new Set(parents.flatMap(([, children]) => children))
  const ordinary = entries.length
  const local = entries.filter((entry) => children.has(entry.code)).length
  const schedule = schedules[key]
  const covered = new Set(parents.map(([id]) => id))
  return {
    source: sourceNotes.get(key) ?? null,
    ordinary,
    local,
    groups: parents.length,
    ...(schedule && {
      scope: {
        ...schedule,
        missing: entries
          .filter(({ code }) => !children.has(code) && !covered.has(code))
          .map(({ code }) => code),
      },
    }),
  }
}
