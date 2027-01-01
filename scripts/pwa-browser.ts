import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import { chromium, webkit, type BrowserType } from 'playwright'

const dist = new URL('../dist/', import.meta.url)
const scope = '/plate-atlas/'
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
}

// hold the last file so the browser has to display progress before offering a reload
let release = 1
let lastFile: ReturnType<typeof once> | undefined
const extraFiles = Array.from({ length: 6 }, (_, index) => ({
  url: `update-${index}.js`,
  revision: '3',
}))

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost')
  if (!pathname.startsWith(scope)) return res.writeHead(404).end()
  const file = pathname.slice(scope.length).replaceAll('%20', ' ') || 'index.html'
  if (!/^[\w./ -]+$/.test(file) || file.startsWith('/')) return res.writeHead(404).end()
  try {
    if (extraFiles.some(({ url }) => url === file)) {
      return res.writeHead(200, { 'Content-Type': types['.js'] }).end('// updated')
    }
    let body: Buffer | string = await readFile(new URL(file, dist))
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

async function testUpdates(engine: BrowserType) {
  release = 1
  const browser = await engine.launch()
  const download = new EventEmitter()
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const notice = page.getByRole('complementary', { name: 'App update' })
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    const url = `http://127.0.0.1:${address.port}${scope}`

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
    assert.ok(src)
    const original = new URL(src.replace('.thumb.webp', ''), url)
    original.searchParams.delete('size')
    assert.ok(migrated.includes(original.href))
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
    lastFile = once(download, 'finish')
    await button('Check for updates').click()
    await page.getByRole('progressbar', { name: '6 of 7 files' }).waitFor()
    assert.equal(await button('Check for updates').isDisabled(), true)
    assert.equal(await notice.count(), 0)
    download.emit('finish')
    await page.getByText('Update ready', { exact: true }).waitFor()
    assert.equal(await page.getByRole('progressbar').count(), 0)
    await button('Close the about dialog').click()
    await notice.getByRole('button', { name: 'Update now' }).click()
    await page.locator('html[data-release="3"]').waitFor({ state: 'attached' })

    // simulate a compact download without an original for the third photo
    const compact = page.locator('.detail-examples img').nth(2)
    const thumbnail = await compact.getAttribute('src')
    assert.ok(thumbnail?.includes('.thumb.webp'))
    await compact.evaluate(async (img: HTMLImageElement) => {
      const cache = await caches.open('plate-atlas-detail-images')
      await cache.add(img.src)
      const original = new URL(img.src.replace('.thumb.webp', ''))
      original.searchParams.delete('size')
      await cache.delete(original)
    })
    await context.setOffline(true)
    await page.reload()
    await image.waitFor()
    await image.scrollIntoViewIfNeeded()
    await page.waitForFunction(
      () =>
        (document.querySelector<HTMLImageElement>('.detail-examples img')?.naturalWidth ?? 0) > 0,
    )
    // the preview must keep the saved thumbnail when full resolution is unavailable
    await page.locator('.sample-hit').nth(2).click()
    await page.waitForFunction((src) => {
      const images = document.querySelectorAll<HTMLImageElement>('.preview-media img')
      return (
        images.length === 1 && images[0].getAttribute('src') === src && images[0].naturalWidth > 0
      )
    }, thumbnail)
    await page.keyboard.press('Escape')
    await page.locator('.preview-media').waitFor({ state: 'hidden' })
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'passed')
  } finally {
    download.emit('finish')
    await browser.close()
  }
}

server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  for (const engine of [chromium, webkit]) await testUpdates(engine)
} finally {
  server.close()
}
