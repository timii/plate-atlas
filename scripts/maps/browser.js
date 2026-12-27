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
  assert.equal(await page.locator('.active .marker').count(), 2)
  await page.goto('/map/ind?area=MH-02')
  await page.locator('.selection').waitFor()
  assert.match(await page.locator('.selection h2').innerText(), /Mumbai West/)
  await page.goto('/map/rks')
  await page.locator('.examples').waitFor()
  assert.equal(await page.locator('.examples figure').count(), 3)
  assert.equal(await page.locator('.areas button').count(), 7)
  await page.goto('/overview/rks')
  await checkTitle('Kosovo · Plate details')
  await page.locator('.detail-examples').waitFor()
  assert.equal(await page.locator('.detail-examples .group').count(), 3)
  assert.equal(await page.locator('.detail-codes .row').count(), 7)

  await page.setViewportSize({ width: 390, height: 844 })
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
