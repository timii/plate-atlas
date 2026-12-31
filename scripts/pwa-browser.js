import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import { chromium, webkit } from 'playwright'

const dist = new URL('../dist/', import.meta.url)
const scope = '/plate-atlas/'
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
}

// hold the last file so the browser has to display progress before offering a reload
let release = 1
let finishDownload
let lastFile
const extraFiles = Array.from({ length: 6 }, (_, index) => ({
  url: `update-${index}.js`,
  revision: '3',
}))

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  if (!pathname.startsWith(scope)) return res.writeHead(404).end()
  const file = pathname.slice(scope.length).replaceAll('%20', ' ') || 'index.html'
  if (!/^[\w./ -]+$/.test(file) || file.startsWith('/')) return res.writeHead(404).end()
  try {
    if (extraFiles.some(({ url }) => url === file)) {
      return res.writeHead(200, { 'Content-Type': types['.js'] }).end('// updated')
    }
    let body = await readFile(new URL(file, dist))
    if (file === 'sw.js') {
      const entries = [
        ...(release === 3 ? extraFiles : []),
        { url: 'index.html', revision: `release-${release}` },
      ]
      body = body
        .toString()
        .replace(
          /\{"revision":"[^"]+","url":"index\.html"\}/,
          entries.map((entry) => JSON.stringify(entry)).join(','),
        )
    }
    if (file === 'index.html') {
      if (release === 3) await lastFile
      body = body.toString().replace('<html ', `<html data-release="${release}" `)
    }
    res
      .writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      })
      .end(body)
  } catch {
    res.writeHead(404).end()
  }
})

async function testUpdates(engine) {
  release = 1
  const browser = await engine.launch()
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const button = (name) => page.getByRole('button', { name, exact: true })
    const notice = page.getByRole('complementary', { name: 'App update' })
    const url = `http://127.0.0.1:${server.address().port}${scope}`

    await page.goto(url)
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    assert.equal(await notice.count(), 0)
    await button('About Plate Atlas').click()
    await page.getByText('Up to date').waitFor()
    await context.setOffline(true)
    await button('Check for updates').click()
    await page.getByText(/Offline. Reconnect/).waitFor()
    await context.setOffline(false)
    await page.getByText('Up to date').waitFor()
    await button('Close the about dialog').click()

    // a matching download from the previous cache format should be reused
    await page.evaluate(async () => {
      const cache = await caches.open('plate-atlas-detail-images')
      await cache.add('/plate-atlas/images/detail/bru/bru-01-01.jpg')
      await cache.put('/plate-atlas/images/detail/bru/bru-01-02.jpg', new Response('old photo'))
    })
    await page.reload()
    await page.getByTitle('Offline plate images', { exact: true }).waitFor({ timeout: 60000 })
    const migrated = await page.evaluate(async () => {
      const cache = await caches.open('plate-atlas-detail-images')
      return (await cache.keys()).map((key) => key.url)
    })
    assert.ok(!migrated.some((url) => url.includes('bru-01-02.jpg?v=')))

    const route = url + 'overview/bru'
    await page.goto(route)
    const image = page.locator('.detail-examples img').first()
    await image.waitFor()
    const src = await image.getAttribute('src')
    assert.ok(migrated.includes(new URL(src, url).href))
    await page.evaluate(() => localStorage.setItem('plate-atlas:favorites:v1', '["bru"]'))

    release++
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await notice.waitFor()
    await button('Later').click()
    assert.equal(await page.locator('html').getAttribute('data-release'), '1')
    await button('About Plate Atlas').click()
    await button('Update now').click()
    await page.locator('html[data-release="2"]').waitFor({ state: 'attached' })
    assert.equal(page.url(), route)
    assert.equal(
      await page.evaluate(() => localStorage.getItem('plate-atlas:favorites:v1')),
      '["bru"]',
    )

    await button('About Plate Atlas').click()
    await page.getByText('Up to date').waitFor()
    assert.notEqual(await page.locator('.meta-item dd').first().innerText(), 'Unavailable')
    // let the dialog finish opening before the automatic check can see the next release
    await button('Check for updates').click({ trial: true })
    release++
    lastFile = new Promise((resolve) => {
      finishDownload = resolve
    })
    await button('Check for updates').click()
    await page.getByRole('progressbar', { name: '6 of 7 files' }).waitFor()
    assert.equal(await button('Check for updates').isDisabled(), true)
    assert.equal(await notice.count(), 0)
    finishDownload()
    await page.getByText('Update ready', { exact: true }).waitFor()
    assert.equal(await page.getByRole('progressbar').count(), 0)
    await button('Close the about dialog').click()
    await notice.getByRole('button', { name: 'Update now' }).click()
    await page.locator('html[data-release="3"]').waitFor({ state: 'attached' })
    await context.setOffline(true)
    await page.reload()
    await image.waitFor()
    await image.scrollIntoViewIfNeeded()
    await page.waitForFunction(
      () => document.querySelector('.detail-examples img')?.naturalWidth > 0,
    )
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'passed')
  } finally {
    finishDownload?.()
    await browser.close()
  }
}

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
try {
  for (const engine of [chromium, webkit]) await testUpdates(engine)
} finally {
  server.close()
}
