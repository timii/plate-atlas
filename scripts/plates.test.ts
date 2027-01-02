import assert from 'node:assert/strict'
import { test } from 'vitest'
import serbianCodes from '../src/data/serbian-codes.json'
import { normalizeCountryCode } from '../src/utils/favoriteStorage'
import { northernIrelandPlate, plateIdentifier, standardPlate } from '../src/utils/standardPlate'
import { readDirectory, readDetails, overview, illustrations, required } from './data'

const { countries } = overview()

for (const country of ['usa', 'cdn', 'aus']) {
  test(`${country} has a passenger illustration for every listed jurisdiction`, () => {
    const { entries, illustrations } = readDirectory(country)
    assert.ok(illustrations)
    assert.match(illustrations.reviewedAt, /^\d{4}-\d{2}-\d{2}$/)
    const fallback = standardPlate(country)
    assert.ok(fallback.area)
    assert.deepEqual(
      [...Object.keys(illustrations.designs), fallback.area].sort(),
      entries.map((entry) => entry.code).sort(),
    )
    for (const entry of entries) {
      const plate = standardPlate(country, entry, illustrations)
      assert.equal(plate.area, entry.code)
      const hint = required(plateIdentifier(country, plate))
      const field = hint.above ? plate.top : plate.bottom
      assert.ok(field?.includes(hint.code), entry.code)
      assert.ok(plate.serial.trim() && plate.label.startsWith(entry.name.split(' (')[0]))
      assert.equal(plate.shape, fallback.shape)
      assert.equal(new URL(required(plate.source)).protocol, 'https:')
      if (plate === fallback) continue
      assert.ok(plate.format?.trim(), entry.code)
      assert.ok(plate.top || plate.bottom, entry.code)
      assert.equal(plate.pattern, undefined)
      if (plate.emblem || plate.artwork === 'texas' || plate.artwork === 'nunavut')
        assert.match(plate.serial, /^[A-Z0-9]+ [A-Z0-9]+(?: [A-Z0-9]+)?$/, entry.code)
    }
  })
}

test('identifier positions follow the illustrated slot even when characters repeat', () => {
  for (const [country, code, start, above] of [
    ['d', 'B', 0, false],
    ['d', 'ZI', 0, false],
    ['d', 'BÜD', 0, false],
    ['irl', 'D', 4, false],
    ['irl', 'DL', 4, false],
    ['by', '1', 8, false],
    ['bht', '2', 3, false],
    ['mgl', 'УБ', 5, false],
    ['j', '品川', 0, true],
    ['mya', 'YGN-13', 0, true],
    ['cgo', '24', 8, false],
    ['t', 'กรุงเทพมหานคร', 0, false],
  ] as const) {
    const entry = required(readDirectory(country).entries.find((entry) => entry.code === code))
    const plate = standardPlate(country, entry)
    const hint = required(plateIdentifier(country, plate))
    assert.equal(hint.code, code)
    assert.equal(hint.start, start)
    assert.equal(hint.above, above)
    assert.equal(hint.text.slice(start, start + code.length), code)
  }
  const krasnodar = standardPlate('rus', { code: '123', name: 'Krasnodar Krai' })
  assert.equal(plateIdentifier('rus', krasnodar)?.text, '123')
  assert.equal(plateIdentifier('mex', standardPlate('mex'))?.code, 'Ciudad de México')
  assert.equal(plateIdentifier('uk', northernIrelandPlate), undefined)
  for (const key of ['nl', 'e']) assert.equal(plateIdentifier(key, standardPlate(key)), undefined)
})

test('directories without a regional mark explain the illustrated series instead', () => {
  const unmarked = [
    'al',
    'am',
    'br',
    'bru',
    'cl',
    'e',
    'eth',
    'g',
    'ls',
    'lt',
    'rok',
    's',
    'sk',
    'ssd',
    'syr',
  ]
  for (const key of unmarked) {
    const details = readDirectory(key)

    const plate = standardPlate(key)
    assert.equal(plateIdentifier(key, plate), undefined, key)
    assert.ok(plate.format?.trim(), key)
    for (const entry of details.entries) {
      const selected = standardPlate(key, entry, details.illustrations)
      assert.equal(selected, plate, key)
      assert.equal(plateIdentifier(key, selected, entry), undefined, key)
    }
  }

  assert.match(required(standardPlate('al').format), /district.*1993–2011/)
})

test('unsupported prefixes point to the printed example and keep the selection separate', () => {
  for (const [country, code, count] of [
    ['mal', 'B', 28],
    ['ind', 'MH-02', 13],
    ['bg', 'РВ', 1],
  ] as const) {
    const example = standardPlate(country)
    const unsupported = readDirectory(country).entries.filter(
      (entry) =>
        !entry.kind &&
        entry.code !== code &&
        !(country === 'ind' && entry.code.length === 2) &&
        standardPlate(country, entry) === example,
    )
    assert.equal(unsupported.length, count)
    for (const entry of unsupported) {
      const hint = required(plateIdentifier(country, example, entry))
      assert.equal(hint.code, code)
      assert.equal(hint.start, 0)
      assert.equal(hint.text, example.serial)
      assert.ok(hint.example)
    }
  }
})

test('location hints point to the printed example without assigning it to the selection', () => {
  for (const [country, selection, code] of [
    ['ci', '', '01'],
    ['rn', '', 'AZ'],
    ['mya', 'YGN-44', 'YGN-44'],
    ['cn', '新R', '新R'],
    ['mex', '01', 'Ciudad de México'],
    ['ir', '10 (۱۰)', '۲۰'],
    ['nep', 'KOSHI', 'BAGMATI'],
    ['nep', 'BAGMATI 01', 'BAGMATI'],
    ['nep', 'KOSHI 05', 'BAGMATI'],
    ['mw', 'NN', 'LL'],
    ['prk', '함북', '평양'],
    ['rp', 'W', 'N'],
    ['tj', '06', '01'],
    ['tm', 'AK', 'AG'],
    ['cn', '津I', '粤B'],
    ['gr', 'NX', 'ΑΧ'],
    ['wan', 'EDO', 'LAGOS'],
    ['wan', 'PHC', 'KJA'],
  ]) {
    const entry = selection
      ? required(readDirectory(country).entries.find((e) => e.code === selection))
      : undefined
    const plate = standardPlate(country, entry)
    const hint = required(plateIdentifier(country, plate, entry))
    assert.equal(hint.code, code)
    assert.ok(hint.example)
    assert.equal(hint.text.slice(hint.start, hint.start + code.length), code)
    if (selection !== code) assert.equal(plate, standardPlate(country))
  }
})

test('Senegal separates the department number from the region above it', () => {
  for (const code of ['DK', 'DK 01', 'DK 04']) {
    const entry = required(readDirectory('sn').entries.find((e) => e.code === code))
    const plate = standardPlate('sn', entry)
    const hint = required(plateIdentifier('sn', plate, entry))
    assert.equal(plate.area, code)
    assert.equal(plate.serial, standardPlate('sn').serial)
    assert.equal(plate.side, code === 'DK' ? 'DK 01' : code)
    assert.equal(hint.above, code === 'DK')
    assert.equal(hint.code, code.split(' ').at(-1))
    assert.equal(hint.text, hint.code)
  }
})

test('South African town prefixes and provincial suffixes use distinct examples', () => {
  for (const entry of readDirectory('za').entries) {
    if (entry.kind) continue
    const plate = standardPlate('za', entry)
    const hint = required(plateIdentifier('za', plate, entry))
    const town = entry.name.includes('(Western Cape')
    assert.equal(hint.code, town ? 'CA' : 'GP')
    assert.equal(plate.area, hint.code)
    assert.equal(hint.start, town ? 0 : plate.serial.length - 2)
    assert.equal(plate.serial.slice(hint.start, hint.start + 2), hint.code)
    if (entry.code === 'WP') assert.match(required(hint.example), /personalised.*WP/i)
  }
})

test('Egypt uses the whole pattern or the first one or two Arabic letters in reading order', () => {
  for (const entry of readDirectory('eg').entries) {
    const plate = standardPlate('eg', entry)
    const hint = required(plateIdentifier('eg', plate, entry))
    assert.equal(hint.text, plate.serial)
    if (entry.code.startsWith('No suffix')) {
      const cairo = plate.label === 'Cairo'
      assert.equal(plate.area, entry.code)
      assert.equal(hint.code, plate.serial)
      assert.equal(hint.patternLabel, cairo ? '3 digits and 3 letters' : '4 digits and 2 letters')
      assert.match(plate.serial, cairo ? /^١٢٣\u200e \| ب س م$/ : /^١٢٣٤\u200e \| ب م$/)
    } else {
      const pair = entry.code.indexOf(' ') === 2
      assert.equal(plate.label, pair ? 'Qena' : 'Alexandria')
      assert.equal(hint.code, pair ? 'ص أ' : 'س')
      assert.equal(hint.start, plate.serial.indexOf('| ') + 2)
      assert.ok(plate.serial.startsWith(hint.code, hint.start))
    }
  }
})

test('parent selections highlight only the regional prefix of the illustrated local code', () => {
  for (const [country, prefix, count, field] of [
    ['ind', 'MH', 36, 'serial'],
    ['pl', 'W', 23, 'serial'],
    ['mya', 'MDY', 15, 'top'],
  ] as const) {
    const example = standardPlate(country)
    const parents = readDirectory(country).entries.filter(
      (entry) => !entry.kind && entry.code.length === prefix.length,
    )
    assert.equal(parents.length, count)
    for (const entry of parents) {
      const plate = standardPlate(country, entry)
      const hint = required(plateIdentifier(country, plate, entry))
      assert.equal(plate, example)
      assert.equal(hint.code, prefix)
      assert.equal(hint.text, plate[field])
      assert.equal(hint.start, 0)
      assert.ok(hint.text.startsWith(prefix))
      assert.equal(hint.above, field === 'top')
      assert.ok(hint.example)
    }
    assert.equal(plateIdentifier(country, example)?.code, example.area)
  }
})

test('local selections keep the full code when the parent prefix also has a hint', () => {
  for (const [country, code] of [
    ['ind', 'MH-02'],
    ['ind', 'KL-01'],
    ['pl', 'WE'],
    ['pl', 'KRA'],
    ['mya', 'MDY-17'],
  ]) {
    const entry = required(readDirectory(country).entries.find((e) => e.code === code))
    assert.equal(plateIdentifier(country, standardPlate(country, entry), entry)?.code, code)
  }
})

test('a different series or unsupported selection gets no hint', () => {
  for (const [country, code] of [
    ['ci', '01'],
    ['rn', '1'],
    ['za', 'CCT'],
    ['d', '0'],
    ['ind', 'KL-15'],
    ['pl', 'STY'],
    ['gr', 'ΖΕ'],
    ['gr', 'ΖΙ'],
    ['gr', 'ΖΟ'],
    ['gr', 'ΝΧ'],
    ['cn', '京B'],
  ]) {
    const entry = required(readDirectory(country).entries.find((e) => e.code === code))
    assert.equal(plateIdentifier(country, standardPlate(country, entry), entry), undefined)
  }
})

test('Australian serial groups and captions match the illustrated issues', () => {
  const { entries, illustrations } = readDirectory('aus')
  const example = (code: string) =>
    standardPlate('aus', required(entries.find((entry) => entry.code === code)), illustrations)

  const territory = example('NORTHERN TERRITORY')
  assert.equal(territory.artwork, 'outback')
  assert.match(territory.serial, /^[A-Z]{2} \d{2} [A-Z]{2}$/)

  // The accessible caption must match the hand-drawn slogan.
  assert.equal(example('TASMANIA').bottom, 'Tasmania – Explore the possibilities')
  assert.match(example('JERVIS BAY TERRITORY').label, /2016 centenary/)
})

test('a regional match replaces the country example without changing its fallback', () => {
  const { entries, illustrations } = readDirectory('usa')
  const texas = required(entries.find((entry) => entry.code === 'TEXAS'))
  const california = standardPlate('usa')
  const plate = standardPlate('usa', texas, illustrations)
  assert.equal(plate.artwork, 'texas')
  assert.equal(plate.bottom, 'The Lone Star State')
  assert.match(plate.serial, /^[A-Z]{3} \d{4}$/)
  assert.equal(plate.topColor, undefined)
  assert.equal(california.artwork, 'california')
  assert.equal(california.serial, '8ABC123')
  assert.equal(standardPlate('usa', texas), california)
  for (const kind of ['special', 'reference', 'historical'] as const) {
    assert.equal(standardPlate('usa', { ...texas, kind }, illustrations), california)
  }
  assert.equal(standardPlate('usa', { code: 'TX', name: 'Texas' }, illustrations), california)
  assert.equal(standardPlate('d', { code: 'M', name: 'Munich' }).serial, 'M AB 1234')
})

test('gallery previews have individual accessible titles and keep trailers separate', () => {
  for (const country of countries) {
    const key = normalizeCountryCode(country.code)
    const detail = readDetails(key)
    const groups = Array.isArray(detail) ? detail : (detail.examples ?? [])
    for (const group of groups) {
      for (const image of group.images) {
        assert.ok(image.title?.trim(), image.url)
        if (key === 'nl' && image.url.endsWith('/WX-12-NZ.jpg')) {
          assert.match(group.category, /trailer/i)
        }
      }
    }
  }
})

test('each country has one standard illustration in its own continent', () => {
  for (const continent of new Set(countries.map((country) => country.continent))) {
    const plates = illustrations(continent)
    const keys = countries
      .filter((country) => country.continent === continent)
      .map((country) => normalizeCountryCode(country.code))
    assert.deepEqual(Object.keys(plates).sort(), keys.sort())
    for (const [key, plate] of Object.entries(plates)) {
      assert.ok(plate.serial.trim() && plate.label.trim(), key)
      assert.ok([undefined, 'medium', 'short', 'square'].includes(plate.shape), key)
      if (plate.pattern) assert.ok(plate.area, key)
      if (!plate.area) continue

      const { entries } = readDirectory(key)
      assert.ok(
        entries.some((entry) => entry.code === plate.area && !entry.kind),
        key,
      )
      if (!plate.pattern) continue
      assert.match(plate.area, new RegExp('^(?:' + plate.pattern + ')$', 'u'), key)
      const { area } = plate
      const fields = [plate.serial, plate.band, plate.side, plate.top, plate.bottom, plate.line]
      assert.equal(fields.filter((field) => field?.includes(area)).length, 1, key)
    }
  }
})

test('all other Senegal regions keep the Dakar example and highlight only DK', () => {
  const { entries } = readDirectory('sn')
  const example = standardPlate('sn')
  for (const entry of entries.filter((entry) => !entry.code.startsWith('DK'))) {
    const plate = standardPlate('sn', entry)
    assert.equal(plate, example)
    const hint = required(plateIdentifier('sn', plate, entry))
    assert.equal(hint.code, 'DK')
    assert.equal(hint.above, true)
    assert.ok(hint.example)
  }
})

test('separately drawn identifiers use the text of the individual SVG label', () => {
  for (const key of ['kg', 'srb', 'afg']) {
    for (const entry of readDirectory(key).entries) {
      const plate = standardPlate(key, entry)
      const hint = required(plateIdentifier(key, plate, entry))
      assert.equal(hint.text, key === 'kg' ? plate.band : plate.area)
      assert.equal(hint.code, hint.text)
      assert.equal(hint.start, 0)
      assert.equal(hint.above, key === 'kg')
    }
  }
})

test('Myanmar defaults to Patheingyi and preserves uncertainty for Yangon selections', () => {
  const { entries } = readDirectory('mya')
  assert.equal(standardPlate('mya').top, 'MDY-17')
  for (const code of ['YGN-9', 'YGN-22', 'YGN-36', 'YGN-38', 'YGN-41', 'YGN-44']) {
    const plate = standardPlate('mya', required(entries.find((entry) => entry.code === code)))
    assert.equal(plate.top, code)
    assert.match(plate.label, code === 'YGN-38' ? /Provisional/ : /Township unconfirmed/)
  }
})

test('area lookup keeps unconfirmed passenger layouts on the labelled example', () => {
  const plateFor = (key: string, code: string) =>
    standardPlate(key, required(readDirectory(key).entries.find((entry) => entry.code === code)))

  assert.equal(plateFor('tm', 'AK'), standardPlate('tm'))
  assert.equal(plateFor('tm', 'MR').serial, 'AB 1234 MR')
  assert.equal(plateFor('prk', '함북'), standardPlate('prk'))
  assert.equal(plateFor('prk', '평양').area, '평양')
  assert.equal(plateFor('mw', 'NN'), standardPlate('mw'))
  assert.equal(plateFor('mw', 'MHG').serial, 'MHG 4528')
  assert.equal(plateFor('tj', '06'), standardPlate('tj'))
  assert.equal(plateFor('tj', '05').serial, '2345 AB 05')
  assert.equal(plateFor('kg', '06').band, '06')
  assert.equal(plateFor('kg', '06').serial, '234 ABC')
  assert.equal(plateFor('cn', '鲁W').serial, '鲁W·12345')
  assert.equal(plateFor('cn', '闽K').serial, '闽K·56789')
  assert.equal(plateFor('cn', '津I'), standardPlate('cn'))
  for (const code of ['AY', 'BZ', 'EI', 'NX', 'ΝΧ']) {
    assert.equal(plateFor('gr', code), standardPlate('gr'))
  }
})

test('Philippine illustrations follow the LTO regional table for the 2018 series', () => {
  const illustrated = readDirectory('rp').entries.filter(
    (entry) => standardPlate('rp', entry).area === entry.code,
  )
  assert.equal(
    illustrated
      .map((entry) => entry.code)
      .sort()
      .join(''),
    'BCDEFGHIJKLMNVYZ',
  )
})

test('every Serbian district has a matching Cyrillic code for the shield', () => {
  const codes = readDirectory('srb').entries.map((entry) => entry.code)
  assert.deepEqual(Object.keys(serbianCodes).sort(), codes.sort())
  assert.equal(new Set(Object.values(serbianCodes)).size, codes.length)
  assert.equal(serbianCodes.BG, 'БГ')
  assert.equal(serbianCodes.BČ, 'БЧ')
  assert.equal(serbianCodes.BĆ, 'БЋ')
})
