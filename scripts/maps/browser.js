import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const baseURL = process.argv[2]
if (!baseURL) throw new Error('Pass the URL of the running Vite checkout')
const read = (file) =>
  JSON.parse(readFileSync(new URL('../../src/data/' + file + '.json', import.meta.url), 'utf8'))
const app = fileURLToPath(new URL('../../src/App.vue', import.meta.url)).replaceAll('\\', '/')
const moduleText = await (await fetch(new URL('/src/App.vue', baseURL))).text()
assert.ok(moduleText.includes(app), 'The Vite server must serve this checkout')

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ baseURL, reducedMotion: 'reduce' })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const checkTitle = async (label) => {
    const title = label + ' | Plate Atlas'
    await page.waitForFunction((expected) => document.title === expected, title)
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), title)
    assert.equal(await page.locator('meta[name="twitter:title"]').getAttribute('content'), title)
  }

  await page.goto('/overview')
  await checkTitle('Countries and territories')
  await page.goto('/overview/invalid')
  await checkTitle('Country or territory not found')
  await page.goto('/map?continent=Europe')
  await checkTitle('Europe · Map')
  await page.goto('/map')
  await checkTitle('World map')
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
  await page.waitForFunction(() => document.querySelector('.areas').scrollTop > 0)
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
    ['al', 'KO'],
    ['e', 'GE'],
    ['g', 'G1'],
    ['ls', 'A'],
    ['lt', 'T'],
  ]) {
    const { examples } = read('countries/en/' + key)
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
    ['mya', 'MDY-17', 'Patheingyi', 0],
    ['mya', 'YGN-22', 'Township unconfirmed', 0],
    ['wan', 'PHC', 'Port Harcourt', 1],
    ['ind', 'KL-86', 'Payyannur', 1],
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
  ]) {
    await page.goto('/map/' + country + '?area=' + encodeURIComponent(code))
    await page.locator('.selection').waitFor({ state: 'attached' })
    assert.ok((await page.locator('.selection').textContent()).includes(name), code)
    // The selection can render before ResizeObserver sets the scale for labels and markers.
    await map.locator('.labels').waitFor({ state: 'attached' })
    assert.equal(await map.locator('.active .marker').count(), markers, country + '/' + code)
    if (country === 'az')
      assert.equal(await map.locator('.active path').count(), code === '85' ? 8 : 1)
    if (country === 'mya')
      assert.equal(await map.locator('.active path').count(), code === 'YGN-22' ? 0 : 1)
    if (markers > 1) {
      const bounds = await map.boundingBox()
      for (const point of await map.locator('.active .marker').all()) {
        const box = await point.boundingBox()
        assert.ok(box.x >= bounds.x && box.x + box.width <= bounds.x + bounds.width, code)
        assert.ok(box.y >= bounds.y && box.y + box.height <= bounds.y + bounds.height, code)
      }
    }
  }
  // Use real pointer coordinates so overlapping transparent hit circles participate.
  await page.setViewportSize({ width: 375, height: 667 })
  for (const code of ['BVO', 'SE', 'SI']) {
    await page.goto('/map/bh')
    const marker = page.locator(`[data-code="${code}"] .marker`)
    const box = await marker.boundingBox()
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
  const entries = read('countries/en/f').entries.length
  await page.getByText('Map unavailable. Search all ' + entries + ' entries below.').waitFor()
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
    ['ind', 'Place markers', 148],
    ['f', 'Area codes', 101],
    ['nep?region=KOSHI', 'Place markers', 6],
    ['a', 'Historical', 8],
    ['n', 'Special series', 23],
    ['lar', 'Unresolved', 4],
  ]) {
    await page.goto('/map/' + path)
    await page.locator('.areas button').first().waitFor({ state: 'attached' })
    await page.locator('.settings summary').click()
    const label = page.locator('.coverage').getByText(category, { exact: true })
    assert.equal(await label.evaluate((el) => Number(el.nextElementSibling.textContent)), count)
  }

  await page.goto('/map/gr')
  const search = page.getByRole('textbox', { name: 'Search area codes' })
  await search.fill('AX')
  await page.locator('.areas button[data-area="ΑΧ"]').click()
  await page.waitForURL((url) => url.searchParams.get('area') === 'ΑΧ')
  assert.match(await page.locator('.selection').textContent(), /Patras/)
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
  assert.match(await page.locator('.selection h2').textContent(), /Pristina/)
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
  await page.locator('.example-map').evaluate((link) => link.click())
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
  await checkTitle('Kosovo · Plate details')
  await page.locator('#area-01').waitFor()
  assert.equal(await page.locator('.detail-examples .group').count(), 3)
  assert.equal(await page.locator('.detail-codes .row').count(), 7)
  assert.equal(await page.locator('.detail-codes .row img').count(), 0)
  const count = await page.locator('.detail-codes .count').boundingBox()
  const shortcut = await page.locator('.examples-link').boundingBox()
  assert.ok(shortcut.height >= 44)
  assert.ok(Math.abs(count.y + count.height / 2 - shortcut.y - shortcut.height / 2) < 1)
  await page.locator('.examples-link').click()
  await page.locator('#plate-examples:focus').waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  await page.setViewportSize({ width: 1280, height: 720 })

  await page.goto('/map')
  const countries = read('current-license-plates').countries
  let groupCount = 0
  for (const country of countries) {
    const key = country.code.toLowerCase().replace(/\?$/, '')
    const details = read('countries/en/' + key)
    const target = page.locator(`.geography:not(.regional) g[data-code="${key}"]`)
    // Tiny islands are also selectable from the list. Test the SVG target independently of zoom.
    await target.dispatchEvent('click')
    await page.waitForURL((url) => decodeURIComponent(url.pathname) === '/map/' + key)
    await checkTitle(country.country + ' · Map')
    const examples = Array.isArray(details)
    await page.locator(examples ? '.examples' : '.areas').waitFor({ state: 'attached' })
    assert.equal(
      await page.locator('.links a:last-child').getAttribute('href'),
      '/overview#country-' + key.replaceAll(' ', '-'),
    )
    if (!examples)
      assert.equal(await page.locator('.areas button').count(), details.entries.length, key)
    for (const [id, codes] of Object.entries(details.groups ?? {})) {
      await page.locator(`.geography g[data-region="${id}"]`).dispatchEvent('click')
      await page.waitForURL((url) => url.searchParams.get('region') === id)
      await page.locator('.region-summary').waitFor({ state: 'attached' })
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
    await checkTitle('World map')
  }
  assert.deepEqual(errors, [])
  console.log(`Checked ${countries.length} country targets and ${groupCount} regional groups.`)
} finally {
  await browser.close()
}
