import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium, type Locator, type Page } from 'playwright'
import { normalizeCountryCode } from '../../src/utils/favoriteStorage'
import { readDirectory, readDetails, overview } from '../data'

const baseURL = process.argv[2]
if (!baseURL) throw new Error('Pass the URL of the running Vite checkout')
const app = fileURLToPath(new URL('../../src/App.vue', import.meta.url)).replaceAll('\\', '/')
const moduleText = await (await fetch(new URL('/src/App.vue', baseURL))).text()
assert.ok(moduleText.includes(app), 'The Vite server must serve this checkout')

async function boundsOf(locator: Locator) {
  const box = await locator.boundingBox()
  assert.ok(box, 'Expected a visible element: ' + locator)
  return box
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ baseURL, reducedMotion: 'reduce' })
  page.setDefaultTimeout(10000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/overview')
  await checkTitle(page, 'Countries and territories')
  const searchInput = page.getByRole('textbox', { name: 'Search', exact: true })
  const areaLinks = page.locator('.area-detail')
  await searchInput.fill('kl 01')
  await areaLinks.first().waitFor()
  assert.match(await areaLinks.first().innerText(), /Thiruvananthapuram/)
  assert.equal(await areaLinks.first().getAttribute('href'), '/overview/ind?area=KL-01')
  const mapAction = page.getByRole('link', { name: 'Show on map KL-01 in India' })
  const areaRow = page.locator('.area-row').first()
  const rowBorder = () => areaRow.evaluate((row) => getComputedStyle(row).borderTopColor)
  const idleBorder = await rowBorder()
  await mapAction.hover()
  await areaRow.evaluate(async (row) => {
    await Promise.all(row.getAnimations({ subtree: true }).map((animation) => animation.finished))
  })
  assert.equal(await rowBorder(), idleBorder)
  assert.notEqual(
    await mapAction.evaluate((link) => getComputedStyle(link).backgroundColor),
    await areaLinks.first().evaluate((link) => getComputedStyle(link).backgroundColor),
  )
  await searchInput.press('ArrowDown')
  await page.locator('.area-detail:focus').waitFor()
  await page.keyboard.press('Enter')
  await page.locator('#area-KL-01').waitFor()
  assert.equal(await page.locator('#detail-codes-search-input').inputValue(), 'KL-01')
  assert.match((await page.locator('.plate-art').getAttribute('aria-label')) ?? '', /KL-01/)
  await page.getByRole('button', { name: 'Add India to favorites' }).click()
  await page.goBack()
  assert.equal(await searchInput.inputValue(), 'kl 01')
  await searchInput.fill('Berlin')
  await page.locator('.area-detail[href="/overview/d?area=B"]').waitFor()
  await page.getByRole('button', { name: 'Show only favorites' }).click()
  await page.getByText('No matching countries or areas').waitFor()
  await page.getByRole('button', { name: 'Search worldwide' }).click()
  await areaLinks.first().waitFor()

  await page.setViewportSize({ width: 320, height: 640 })
  await searchInput.fill('KL01')
  await page.getByRole('link', { name: 'Map KL-01 in India', exact: true }).click()
  await page.waitForURL('**/map/ind?area=KL-01')
  await page.locator('.selection').waitFor()
  await page.goBack()
  await searchInput.fill('B')
  const exact = page.locator('.group-block').first()
  await exact.locator('#country-b').waitFor()
  assert.match(await exact.innerText(), /Berlin/)
  assert.match(await exact.innerText(), /Barcelona/)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  const beforeScroll = await areaLinks.count()
  await page
    .locator('.list-end')
    .last()
    .evaluate((end) => end.scrollIntoView())
  await areaLinks.nth(beforeScroll).waitFor()

  await searchInput.fill('KL 0')
  await areaLinks.filter({ hasText: 'Thiruvananthapuram' }).first().waitFor()
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await page.getByRole('combobox', { name: /Continent/ }).click()
  await page.getByRole('option', { name: /Europe/ }).click()
  await page.getByRole('button', { name: 'Search worldwide' }).click()
  await areaLinks.first().waitFor()
  await searchInput.press('Escape')
  // a keyboard user must be able to reach countries beyond the initial batch
  const browse = page.locator('.rows .row')
  const boundary = await browse.count()
  await browse.last().focus()
  await page.keyboard.press('Tab')
  await browse.nth(boundary).and(page.locator(':focus')).waitFor()
  // the empty group label used to prevent appending the next page on scroll
  await scrollThrough(page.locator('.rows .list-end'))
  await page.locator('#country-zw').waitFor()
  const scotland = browse.filter({ hasText: 'Scotland' })
  await scotland.click()
  await page.waitForURL('**/overview/uk?area=Scotland')
  await page.locator('.rows .row').first().waitFor()
  assert.equal(await page.locator('#detail-codes-search-input').inputValue(), 'Scotland')
  assert.equal(await page.locator('.rows .row').count(), 23)
  await page.goto('/overview#country-zw')
  await page.locator('#country-zw').waitFor()
  assert.equal(await areaLinks.count(), 0)
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/overview/invalid')
  await checkTitle(page, 'Country or territory not found')
  await page.goto('/map?continent=Europe')
  await checkTitle(page, 'Europe · Map')
  await page.goto('/map')
  await checkTitle(page, 'World map')
  const map = page.locator('.geography')
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [851, 541],
    [768, 1024],
    [667, 375],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height })
    await map.hover()
    await page.mouse.wheel(0, 1600)
    await page.mouse.wheel(0, 1600)
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    const dimensions = await page.evaluate(() => [
      scrollY,
      document.documentElement.scrollHeight - innerHeight,
      document.documentElement.scrollWidth - innerWidth,
    ])
    assert.deepEqual(dimensions, [0, 0, 0], width + 'px')
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/map/d')
  await page.locator('.areas').hover()
  await page.mouse.wheel(0, 500)
  await page.waitForFunction(() => (document.querySelector('.areas')?.scrollTop ?? 0) > 0)
  assert.equal(await page.evaluate(() => scrollY), 0)

  await page.goto('/map/n?area=FZ')
  await page.locator('.selection').waitFor()
  await map.locator('.labels').waitFor({ state: 'attached' })
  assert.equal(await page.locator('.active .marker').count(), 2)
  await page.goto('/map/ind?area=MH-02')
  await page.locator('.selection').waitFor()
  assert.match(await page.locator('.selection h2').innerText(), /Mumbai West/)
  await page.getByRole('textbox', { name: 'Search in Maharashtra' }).fill('MH 02')
  assert.equal(await page.locator('.areas button').first().getAttribute('data-area'), 'MH-02')

  await page.setViewportSize({ width: 390, height: 844 })
  for (const [key, code] of [
    ['s', 'AA'],
    ['bru', 'KH'],
    ['al', 'KO'],
    ['e', 'GE'],
    ['g', 'G1'],
    ['ls', 'A'],
    ['lt', 'T'],
  ]) {
    const { examples } = readDirectory(key)
    assert.ok(examples, key)
    await page.goto('/map/' + key + '?area=' + code)
    await page.locator('.selection').getByText('Historical series', { exact: true }).waitFor()
    await page.locator('.selection .details-link').click()
    await page.locator('#area-' + code).waitFor()
    assert.equal(await page.locator('.detail-examples .group').count(), examples.length, key)
    assert.equal(
      await page.locator('.detail-examples .sample-hit').count(),
      examples.flatMap((g) => g.images).length,
      key,
    )
  }
  for (const [country, code, name, markers] of [
    ['cn', '甘P', 'Hezuo', 1],
    ['cn', '黑P', 'Jiagedaqi', 1],
    ['cn', '琼E', 'Yangpu', 1],
    ['cn', '京A', 'passenger cars', 1],
    ['cn', '京B', 'Taxis', 1],
    ['cn', '京G', 'Originally for suburban cars', 1],
    ['cn', '沪R', 'Islands · Chongming · Changxing · Hengsha', 3],
    ['cn', '闽K', 'Tancheng', 1],
    ['cn', '吉K', 'Erdaobaihe', 1],
    ['rus', '82', 'Crimea, Ukraine', 0],
    ['rus', '92', 'Sevastopol, Ukraine', 0],
    ['lar', '11', 'Brak', 1],
    ['lar', '37', 'Tiji', 1],
    ['lar', '45', 'Jarjar Ummah', 1],
    ['lar', '55', 'Tamsan', 1],
    ['cn', '新R', 'Hotan', 1],
    ['eth', 'SP', 'Historical series', 0],
    ['rcb', '15', 'Mossendjo', 1],
    ['rcb', '16', 'Cuvette-Ouest', 0],
    ['rca', 'NM', 'Historical series', 0],
    ['nic', 'RN', 'North Caribbean', 0],
    ['nic', 'RS', 'South Caribbean', 0],
    ['mw', 'NN', 'Neno District', 0],
    ['s', 'B', 'Stockholm County', 1],
    ['bru', 'BG', 'Government vehicles', 0],
    ['bru', 'B', 'No confirmed town', 0],
    ['a', 'GD', 'diplomatic corps in Graz', 0],
    ['d', 'BN', 'diplomatic vehicles', 0],
    ['d', 'HH', 'Senate and Parliament', 0],
    ['mya', 'MDY-17', 'Patheingyi', 0],
    ['mya', 'MDY-18', 'Amarapura', 0],
    ['mya', 'SHN-18', 'Taunggyi', 0],
    ['mya', 'BGO-2', 'Taungoo', 0],
    ['sn', 'KF', 'Kaffrine', 0],
    ['sn', 'KA', 'Directory variant', 0],
    ['mya', 'YGN-22', 'Township unconfirmed', 0],
    ['wan', 'PHC', 'Port Harcourt', 1],
    ['ind', 'KL-86', 'Payyannur', 1],
    ['ind', 'TN-02', 'Chennai North West', 1],
    ['ind', 'RJ-51', 'Bhilwara', 1],
    ['ind', 'RJ-52', 'Jaipur', 1],
    ['fsm', 'CHUUK', 'Chuuk State', 0],
    ['pw', 'KOROR', 'Koror State', 0],
    ['wan', 'AGG', 'Ibadan North East', 1],
    ['wan', 'AAB', 'Abeokuta South', 1],
    ['nep', 'BAGMATI 01', 'Ekantakuna', 1],
    ['nep', 'MADHESH 03', 'Birgunj', 1],
    ['nep', 'KOSHI 01', 'Birtamod', 1],
    ['nep', 'SUDURPASHCHIM 03', 'Dipayal', 1],
    ['ps', 'M', 'Dura', 1],
    ['gu', 'ME', 'Maite', 0],
    ['az', '85', 'Historical series', 0],
    ['az', '75', 'Nakhchivan city', 0],
    ['pe', 'F', 'Callao', 0],
    ['cn', '新B', 'Wujiaqu', 2],
    ['cn', '新G', 'Baiyang', 2],
    ['cn', '新L', 'Xinxing', 2],
    ['i', 'SU', 'Sulcis Iglesiente', 0],
    ['mgl', 'БН', 'Baganuur', 1],
    ['ind', 'DL-02', 'Kirby Place', 2],
    ['wan', 'NCH', 'Ogale', 1],
    ['uk', 'HW', 'island residents', 1],
    ['n', 'FH', 'Longyearbyen', 1],
    ['ri', 'A', 'Serang', 2],
    ['ri', 'B', 'Tangerang', 5],
    ['ri', 'PG', 'Wamena', 1],
    ['mne', 'ZT', 'Golubovci', 1],
    ['irq kr', '23', 'Halabja', 1],
    ['mal', 'QC', 'Serian', 2],
    ['za', 'CY', 'Durbanville', 4],
    ['ind', 'KL-05', 'Kottayam', 1],
    ['ind', 'DL-13', 'Rohini-II', 1],
    ['ind', 'DL-12', 'Burari', 1],
    ['n', 'BL', 'Asker', 2],
    ['bh', 'SE', 'Santa Elena', 1],
    ['lar', '2', 'Bayda', 1],
    ['cn', '琼D', 'Dongfang', 8],
    ['ri', 'DP', 'Parepare', 2],
    ['ma', '6', 'Anfa', 1],
    ['wan', 'KJA', 'Ikeja', 1],
    ['nep', 'BAGMATI 02', 'Gurjudhara', 1],
    ['ri', 'M', 'Madura', 4],
  ] as const) {
    await page.goto('/map/' + country + '?area=' + encodeURIComponent(code))
    await page.locator('.selection').waitFor({ state: 'attached' })
    assert.ok((await page.locator('.selection').innerText()).includes(name), code)
    // The selection can render before ResizeObserver sets the scale for labels and markers.
    await map.locator('.labels').waitFor({ state: 'attached' })
    assert.equal(await map.locator('.active .marker').count(), markers, country + '/' + code)
    if (country === 'a' || country === 'd')
      assert.equal(await map.locator('.active path').count(), 1, code)
    if (country === 'az')
      assert.equal(await map.locator('.active path').count(), code === '85' ? 8 : 1)
    if (country === 'mya' || country === 'sn')
      assert.equal(await map.locator('.active path').count(), code === 'YGN-22' ? 0 : 1, code)
    if (markers > 1) {
      const bounds = await boundsOf(map)
      for (const point of await map.locator('.active .marker').all()) {
        const box = await boundsOf(point)
        assert.ok(box.x >= bounds.x && box.x + box.width <= bounds.x + bounds.width, code)
        assert.ok(box.y >= bounds.y && box.y + box.height <= bounds.y + bounds.height, code)
      }
    }
  }
  await page.goto('/map/pw?shape=PW-050')
  await page
    .locator('.selection')
    .getByText(/No general passenger plates/)
    .waitFor()
  await page.goto('/map/uk?area=NF')
  await page
    .locator('.selection')
    .getByText(/Reference only/)
    .waitFor()
  assert.equal(await map.locator('.active .marker').count(), 0)
  await page.goto('/map/fsm')
  await page.locator('.labels').getByText('YAP', { exact: true }).click()
  await page
    .locator('.selection')
    .getByText(/Yap State/)
    .first()
    .waitFor()
  await page.goto('/map/ind?region=KL')
  const special = page.locator('.areas [data-area="KL-15"]')
  await special.waitFor({ state: 'attached' })
  assert.equal(await special.isVisible(), false)
  await page.locator('.extra-series summary').click()
  assert.equal(await special.isVisible(), true)
  await page.getByRole('textbox', { name: 'Search in Kerala' }).fill('KL15')
  await special.click()
  await page
    .locator('.selection')
    .getByText(/Nationalised sector/)
    .first()
    .waitFor()
  await page.goto('/overview/ind')
  const rareRow = page.locator('#area-KL-15')
  await rareRow.waitFor({ state: 'attached' })
  assert.equal(await rareRow.isVisible(), false)
  await page.locator('.extra-series summary').click()
  await rareRow.click()
  await page.waitForURL((url) => url.searchParams.get('area') === 'KL-15')
  await page.goBack()
  await rareRow.waitFor()
  await page.locator('#detail-codes-search-input').fill('KL 15')
  assert.equal(await page.locator('.detail-codes .row').count(), 1)
  await page.goto('/map/nep')
  await page.getByRole('textbox', { name: 'Search area codes' }).fill('बागमती प्रदेश-०१')
  await page.locator('.areas [data-area="BAGMATI 01"]').waitFor()
  await page.goto('/map/mya')
  const myanmarSearch = page.getByRole('textbox', { name: 'Search area codes' })
  for (const [query, code] of [
    ['AYY 5', 'AYY-5'],
    ['YGN44', 'YGN-44'],
    ['YGN ၄၄', 'YGN-44'],
    ['MDY၁၇', 'MDY-17'],
    ['YGN 44', 'YGN-44'],
  ]) {
    await myanmarSearch.fill(query)
    assert.equal(await page.locator('.areas button').first().getAttribute('data-area'), code)
  }
  await page.locator('.areas [data-area="YGN-44"]').click()
  await page
    .locator('.selection')
    .getByText(/Township unconfirmed/)
    .waitFor()
  assert.equal(await map.locator('.active path').count(), 0)

  for (const number of ['01', '04']) {
    await page.goto('/map/sn')
    await page.getByRole('textbox', { name: 'Search area codes' }).fill('DK' + number)
    await page.locator('.areas [data-area="DK ' + number + '"]').click()
    await page.locator('.region-outline svg').waitFor()
    assert.ok(
      (await page.locator('.selection').innerText()).includes(
        'Department ' + number + ' unconfirmed',
      ),
    )
    assert.equal(await map.count(), 0)
  }

  // Use real pointer coordinates so overlapping transparent hit circles participate.
  await page.setViewportSize({ width: 375, height: 667 })
  for (const code of ['BVO', 'SE', 'SI']) {
    await page.goto('/map/bh')
    const marker = page.locator(`[data-code="${code}"] .marker`)
    const box = await boundsOf(marker)
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    assert.equal(await page.locator('.selection .plate').innerText(), code)
  }
  await page.goto('/map/bh')
  await page.locator('.labels').getByText('SE', { exact: true }).click()
  assert.equal(await page.locator('.selection .plate').innerText(), 'SE')
  await page.setViewportSize({ width: 390, height: 844 })

  await page.goto('/map/ind')
  await page.getByRole('textbox', { name: 'Search area codes' }).fill('Surajmal Vihar')
  await page.locator('.areas [data-area="DL-13"]').click()
  assert.match(await page.locator('.selection h2').innerText(), /Rohini-II/)
  for (const key of ['lar', 'LAR']) {
    await page.goto('/map/' + key + '?shape=0&continent=Africa')
    await page.waitForURL(
      (url) =>
        url.searchParams.get('area') === '17' &&
        url.searchParams.get('continent') === 'Africa' &&
        !url.searchParams.has('shape'),
    )
    assert.match(await page.locator('.selection h2').innerText(), /Ghadames/)
  }
  for (const [url, code, name] of [
    ['/map/i?shape=2', 'VA', 'Varese'],
    ['/map/mgl?shape=0', 'ДО', 'Dornod'],
    ['/map/i?shape=ITA-5375', 'OT', 'Gallura'],
  ]) {
    await page.goto(url)
    assert.equal(await page.locator('.selection .plate').innerText(), code)
    assert.ok((await page.locator('.selection h2').innerText()).includes(name))
    assert.equal(await map.locator('g.active').getAttribute('data-code'), code)
  }
  await page.goto('/map/gh?shape=GHA-2159&continent=Africa')
  await page.waitForURL(
    (url) =>
      url.searchParams.get('area') === 'BA' &&
      url.searchParams.get('continent') === 'Africa' &&
      !url.searchParams.has('shape'),
  )
  assert.match(await page.locator('.selection').innerText(), /Historical series/)
  assert.equal(await map.locator('g.active').count(), 0)
  await page.goto('/map/UA?area=VS&continent=Europe')
  await page.waitForURL(
    (url) =>
      url.searchParams.get('area') === 'BC' && url.searchParams.get('continent') === 'Europe',
  )
  assert.match(await page.locator('.selection h2').innerText(), /Lviv/)
  await page.goto('/map/ua')
  await page.getByRole('textbox', { name: 'Search area codes' }).fill('КК')
  await page.locator('.areas [data-area="KK"]').click()
  assert.match(await page.locator('.selection h2').innerText(), /Kyiv/)
  assert.match(await page.locator('.selection').innerText(), /Older KK plates may refer to Crimea/)

  const nepalLocal = /\/src\/data\/subregions\/nep\.json(?:\?.*)?$/
  await page.route(nepalLocal, (route) => route.abort())
  await page.goto('/map/nep?area=KOSHI%2001')
  assert.match(await page.locator('.selection').innerText(), /Map unavailable/)
  await page.locator('.settings summary').click()
  assert.match(await page.locator('.legend').innerText(), /Coverage counts are unavailable/)
  await page.unroute(nepalLocal)

  // The searchable list still includes geographic references if the map fails to load.
  const franceMap = /\/src\/data\/maps\/f\.json(?:\?.*)?$/
  await page.route(franceMap, (route) => route.abort())
  await page.goto('/map/f')
  const entries = readDirectory('f').entries.length
  await page.getByText('Map unavailable. Search all ' + entries + ' entries below.').waitFor()
  await scrollThrough(page.locator('.areas .list-end'))
  assert.equal(await page.locator('.areas button').count(), entries)
  await page.unroute(franceMap)

  await page.goto('/map/f?area=989')
  assert.match(await page.locator('.selection').innerText(), /Geographic reference/)
  await page.goto('/map/f')
  for (const code of ['971', '972', '973', '974', '976']) {
    await page
      .locator('.labels')
      .getByText(code, { exact: true })
      .first()
      .waitFor({ state: 'attached' })
  }
  for (const [path, category, count] of [
    ['ind', 'Place markers', 299],
    ['f', 'Area codes', 101],
    ['nep?region=KOSHI', 'Place markers', 6],
    ['a', 'Historical', 8],
    ['n', 'Special series', 23],
    ['lar', 'Place markers', 61],
    ['ma', 'Unresolved', 1],
  ] as const) {
    await page.goto('/map/' + path)
    await page.locator('.areas button').first().waitFor({ state: 'attached' })
    await page.locator('.settings summary').click()
    const label = page.locator('.coverage').getByText(category, { exact: true })
    assert.equal(await label.evaluate((el) => Number(el.nextElementSibling?.textContent)), count)
  }

  for (const [country, id, code] of [
    ['gh', 'GHA.015', 'VR'],
    ['hr', '41942358B31216963896423', 'ŽU'],
  ]) {
    await page.goto('/map/' + country + '?shape=' + id)
    assert.match(await page.locator('.selection').innerText(), /unconfirmed/)
    assert.equal(await page.locator('.selection .plate').count(), 0)
    await page.locator('.selection .choices').getByText(code, { exact: true }).click()
    await page.waitForURL((url) => url.searchParams.get('area') === code)
  }

  await page.goto('/map/a?area=FB')
  await page.locator('.selection .choices').getByText('SO', { exact: true }).click()
  await page.waitForURL((url) => url.searchParams.get('area') === 'SO')
  await map.locator('.active path').first().waitFor({ state: 'attached' })

  await page.goto('/map/d?area=BK')
  await page.locator('.selection').getByText('Baden-Württemberg · Sachsen-Anhalt').waitFor()
  assert.equal(await map.locator('.active path').count(), 3)

  await page.goto('/map/d?area=BBL')
  await page.locator('.state-context').first().waitFor({ state: 'attached' })
  assert.equal(await map.locator('.active path').count(), 0)
  assert.match(await page.locator('.selection').innerText(), /Brandenburg highlighted for context/)
  await page.locator('.areas [data-area="B"]').click()
  await page.waitForURL((url) => url.searchParams.get('area') === 'B')
  await map.locator('.active path').first().waitFor({ state: 'attached' })
  assert.equal(await map.locator('.state-context').count(), 0)
  assert.match(await page.locator('.selection').innerText(), /diplomatic vehicles/)

  for (const [country, term, code] of [
    ['rcb', 'Nyari', '9'],
    ['rcb', 'Sanga', '13'],
    ['png', 'Highlands Region', 'H'],
  ]) {
    await page.goto('/map/' + country)
    await page.getByRole('textbox', { name: 'Search area codes' }).fill(term)
    await page.locator('.areas [data-area="' + code + '"]').waitFor()
  }

  await page.goto('/map/gr')
  const search = page.getByRole('textbox', { name: 'Search area codes' })
  await search.fill('AX')
  await page.locator('.areas button[data-area="ΑΧ"]').click()
  await page.waitForURL((url) => url.searchParams.get('area') === 'ΑΧ')
  assert.match(await page.locator('.selection').innerText(), /Patras/)
  await page.goto('/overview/gr')
  await page.locator('#detail-codes-search-input').fill('NX')
  const vehicles = await page.locator('.detail-codes .row').allTextContents()
  assert.ok(vehicles.some((text) => text.includes('Motorcycles')))
  assert.ok(vehicles.some((text) => text.includes('Trucks')))
  const showOnMap = page.getByRole('link', { name: 'Show on map', exact: true })
  assert.equal(await showOnMap.getAttribute('href'), '/map/gr')

  await page.setViewportSize({ width: 390, height: 844 })
  for (const area of ['NX', 'ΝΧ']) {
    await page.goto('/map/gr?area=' + encodeURIComponent(area))
    await page.locator('.selection .details-link').click()
    await showOnMap.click()
    await page.waitForURL(
      (url) => url.pathname === '/map/gr' && url.searchParams.get('area') === area,
    )
    assert.match(
      await page.locator('.selection h2').innerText(),
      area === 'NX' ? /Motorcycles/ : /Trucks/,
    )
  }

  await page.goto('/map/rks')
  await page.locator('.areas [data-area="01"]').waitFor()
  assert.equal(await page.locator('.areas button').count(), 7)
  assert.equal(await page.locator('.areas img, .examples').count(), 0)
  await page.locator('.areas [data-area="01"]').click()
  await page.waitForURL((url) => url.searchParams.get('area') === '01')
  assert.match(await page.locator('.selection h2').innerText(), /Pristina/)
  await page.locator('.selection .example-link').click()
  await page.waitForURL(/#plate-examples$/)
  const current = page.locator('.sample-hit[data-example-area="01"]:focus')
  await current.waitFor()
  assert.equal(await page.locator('.detail-examples .sample-hit').count(), 3)
  assert.equal(await page.locator('.example-map').count(), 1)
  await page.keyboard.press('Enter')
  const preview = page.getByRole('dialog')
  await preview.getByRole('button', { name: 'Zoom in' }).click()
  const zoomed = preview.getByRole('region', { name: 'Zoomed plate image' })
  assert.ok(await zoomed.evaluate((el) => el.scrollWidth > el.clientWidth))
  await preview.getByRole('button', { name: 'Fit image' }).click()
  assert.ok(
    await preview.locator('.preview-media').evaluate((el) => el.scrollWidth === el.clientWidth),
  )
  await page.keyboard.press('Escape')
  await current.waitFor()
  // WebKit can activate a link by touch without moving focus to it.
  await page.locator('.example-map').evaluate((element: HTMLElement) => element.click())
  await page.waitForURL(
    (url) => url.pathname === '/map/rks' && url.searchParams.get('area') === '01',
  )
  await page.locator('.selection .example-link').waitFor()
  await page.goBack()
  await page.locator('.example-map:focus').waitFor()
  assert.ok(
    await page
      .locator('.example-map')
      .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
  )
  await page.goto('/map/rks?area=02')
  await page.locator('.selection h2').waitFor()
  assert.equal(await page.locator('.selection .example-link').count(), 0)

  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/map/rks')
  await page.getByRole('button', { name: 'Country info', exact: true }).click()
  await page.locator('.gallery-link').click()
  await page.locator('#plate-examples:focus').waitFor()
  await page.goBack()
  await page.locator('#country-info.open .gallery-link:focus').waitFor()

  await page.goto('/overview/rks')
  await checkTitle(page, 'Kosovo · Plate details')
  await page.locator('#area-01').waitFor()
  assert.equal(await page.locator('.detail-examples .group').count(), 3)
  assert.equal(await page.locator('.detail-codes .row').count(), 7)
  assert.equal(await page.locator('.detail-codes .row img').count(), 0)
  const count = await boundsOf(page.locator('.detail-codes .count'))
  const shortcut = await boundsOf(page.locator('.examples-link'))
  assert.ok(shortcut.height >= 44)
  assert.ok(Math.abs(count.y + count.height / 2 - shortcut.y - shortcut.height / 2) < 1)
  await page.locator('.examples-link').click()
  await page.locator('#plate-examples:focus').waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  await page.setViewportSize({ width: 1280, height: 720 })

  await page.goto('/overview/d?area=ZI')
  const toggle = page.locator('.plate-toggle')
  const illustration = toggle.locator('.plate-art')
  assert.equal(await illustration.getAttribute('aria-label'), 'Illustration ZI AB 1234')
  await toggle.click()
  await page.locator('section.plate-details').waitFor()
  assert.equal(
    await page.locator('.plate-details .plate-art').getAttribute('aria-label'),
    await illustration.getAttribute('aria-label'),
  )
  await toggle.click()
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  const codeSearch = page.locator('#detail-codes-search-input')
  const caption = toggle.locator('.caption')
  for (const [query, expected] of [
    ['BÜD', 'BÜD AB 123'],
    ['0', 'B AB 1234'],
    ['M', 'M AB 1234'],
    ['', 'B AB 1234'],
  ]) {
    await codeSearch.fill(query)
    await page.getByRole('img', { name: 'Illustration ' + expected, exact: true }).waitFor()
    assert.match(
      await caption.innerText(),
      query && query !== '0' ? /plate\s+Rear/ : /^(Berlin shown|Standard plate)/,
    )
  }
  await page.goto('/overview/usa?area=TEXAS')
  assert.match(await caption.innerText(), /Texas plate\s+Passenger/)
  assert.equal(await page.locator('.map-link').getAttribute('href'), '/map/usa?area=TEXAS')
  await toggle.click()
  await page.locator('.plate-details').getByText('The Lone Star State', { exact: true }).waitFor()
  assert.match(await page.locator('.description').innerText(), /Texas Classic/)
  assert.equal(
    await illustration.getAttribute('aria-label'),
    'Illustration TEXAS BKT 5274 The Lone Star State',
  )
  await codeSearch.fill('CA')
  await page.locator('.plate-details').getByText('dmv.ca.gov', { exact: true }).waitFor()
  assert.match(await page.locator('.description').innerText(), /123ABC4/)
  assert.match(await caption.innerText(), /California plate\s+Rear/)
  assert.equal(await page.locator('.fallback').count(), 0)
  await codeSearch.fill('Virginia')
  assert.match(await caption.innerText(), /Virginia plate/)
  assert.equal(await page.locator('.map-link').getAttribute('href'), '/map/usa?area=VIRGINIA')
  await codeSearch.fill('New')
  assert.match(await caption.innerText(), /Standard plate/)
  assert.equal(await page.locator('.map-link').getAttribute('href'), '/map/usa')
  await codeSearch.press('Escape')
  assert.equal(await codeSearch.inputValue(), '')
  assert.match(await caption.innerText(), /Standard plate/)
  // A fixed illustration must not steal the selected area's map link.
  await page.goto('/overview/mex?area=01')
  assert.match(await caption.innerText(), /Mexico City shown\s+No illustration for Aguascalientes/)
  assert.equal(await page.locator('.map-link').getAttribute('href'), '/map/mex?area=01')
  await page.goto('/overview/e?area=B')
  assert.match(await caption.innerText(), /Standard plate\s+No illustration for B/)
  await toggle.click()
  assert.match(await page.locator('.fallback').innerText(), /Barcelona/)

  for (const [route, expected] of [
    ['a?area=AM', 'AM 1234 A'],
    ['by?area=8', '1234 АВ-8'],
    ['irl?area=DL', 'DÚN NA NGALL 241-DL-12345'],
    ['kz?area=02', '234 ABC 02'],
    ['mya?area=YGN-44', 'YGN-44 5J-2345 TOYOTA COROLLA'],
  ]) {
    await page.goto('/overview/' + route)
    assert.equal(await illustration.getAttribute('aria-label'), 'Illustration ' + expected)
    await toggle.click()
    const expanded = page.locator('.plate-details .plate-art')
    assert.equal(await expanded.getAttribute('aria-label'), 'Illustration ' + expected)
    if (route.startsWith('kz')) await expanded.getByText('02', { exact: true }).waitFor()
  }

  // rotating an open sheet should keep the selected plate visible in both layouts
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/overview/rks?area=03')
  const sheet = page.getByRole('dialog', { name: 'Standard plate details' })
  await toggle.click()
  await sheet.waitFor()
  await page.setViewportSize({ width: 844, height: 390 })
  const inline = page.locator('section.plate-details')
  await inline.waitFor()
  await page.locator('.plate-toggle:focus').waitFor()
  const bounds = await inline.boundingBox()
  assert.ok(bounds && bounds.y >= 0 && bounds.y + bounds.height <= 390)
  assert.equal(await inline.locator('.gallery').count(), 0)
  assert.match(await inline.innerText(), /03 · Pejë region/)
  assert.doesNotMatch(await inline.innerText(), /Pristina/)
  await page.setViewportSize({ width: 390, height: 844 })
  await sheet.waitFor()
  assert.equal(
    await sheet.locator('.plate-art').getAttribute('aria-label'),
    'Illustration 03 999-AD',
  )
  await sheet.locator('.gallery').click()
  await page.locator('#plate-examples:focus').waitFor()

  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/overview/nl')
  assert.equal(await illustration.getAttribute('aria-label'), 'Illustration GHK-12-Z')
  await toggle.click()
  await sheet.waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  await page.keyboard.press('Escape')
  await page.locator('.plate-toggle:focus').waitFor()
  await toggle.click()
  await sheet.getByRole('button', { name: /View plate examples/ }).click()
  await page.locator('#plate-examples:focus').waitFor()
  assert.equal(await sheet.count(), 0)
  // simulate a touch browser activating the thumbnail without moving focus first
  await page
    .locator('.sample-hit')
    .first()
    .evaluate((element: HTMLElement) => element.click())
  await page.getByRole('button', { name: 'close preview' }).click()
  await page.locator('.sample-hit:focus').waitFor()
  await page.setViewportSize({ width: 1280, height: 720 })

  const { countryCount, groupCount } = await checkMapTargets(page)
  assert.deepEqual(errors, [])
  console.log(`Checked ${countryCount} country targets and ${groupCount} regional groups.`)
} finally {
  await browser.close()
}

async function checkTitle(page: Page, label: string) {
  const title = label + ' | Plate Atlas'
  await page.waitForFunction((expected) => document.title === expected, title)
  assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), title)
  assert.equal(await page.locator('meta[name="twitter:title"]').getAttribute('content'), title)
}

// verify later rows are reachable before comparing every code with the dataset
async function scrollThrough(end: Locator) {
  while (await end.count()) {
    const current = await end.first().elementHandle()
    assert.ok(current)
    await current.evaluate((element) => element.scrollIntoView({ block: 'center' }))
    await current.waitForElementState('hidden')
    await current.dispose()
  }
}

async function checkMapTargets(page: Page) {
  await page.goto('/map')
  const countries = overview().countries
  let groupCount = 0
  for (const country of countries) {
    const key = normalizeCountryCode(country.code)
    const details = readDetails(key)
    const target = page.locator(`.geography:not(.regional) g[data-code="${key}"]`)
    // Tiny islands are also selectable from the list. Test the SVG target independently of zoom.
    await target.dispatchEvent('click')
    await page.waitForURL((url) => decodeURIComponent(url.pathname) === '/map/' + key)
    await checkTitle(page, country.country + ' · Map')
    const examples = Array.isArray(details)
    await page.locator(examples ? '.examples' : '.areas').waitFor({ state: 'attached' })
    assert.equal(
      await page.locator('.links a:last-child').getAttribute('href'),
      '/overview#country-' + key.replaceAll(' ', '-'),
    )
    if (!examples) {
      await scrollThrough(page.locator('.areas .list-end'))
      assert.equal(await page.locator('.areas button').count(), details.entries.length, key)
    }
    const groups = examples ? {} : (details.groups ?? {})
    for (const [id, codes] of Object.entries(groups)) {
      await page.locator(`.geography g[data-region="${id}"]`).dispatchEvent('click')
      await page.waitForURL((url) => url.searchParams.get('region') === id)
      await page.locator('.region-summary').waitFor({ state: 'attached' })
      await scrollThrough(page.locator('.areas .list-end'))
      const actual = await page
        .locator('.areas button')
        .evaluateAll((buttons) => buttons.map((b) => b.dataset.area))
      assert.deepEqual(actual.sort(), codes.sort(), key + '/' + id)
      await page.goBack()
      await page.locator('.region-summary').waitFor({ state: 'detached' })
      groupCount++
    }
    await page.goBack()
    await page.waitForURL('**/map')
    await checkTitle(page, 'World map')
  }
  return { countryCount: countries.length, groupCount }
}
