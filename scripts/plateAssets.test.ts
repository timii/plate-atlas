import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { relative, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test, vi } from 'vitest'
import { normalizeCountryCode } from '../src/utils/favoriteStorage'
import { cacheDetailImageUrls } from '../src/pwa/offlineDetailImages'
import { overview } from './data'
import { photoInventory } from './plateAssets'

test('the offline inventory covers every mirrored photo once under a searchable country', () => {
  const keys = new Set(overview().countries.map(({ code }) => normalizeCountryCode(code)))
  const inventory = photoInventory()
  for (const key of Object.keys(inventory)) assert.ok(keys.has(key), key)
  const directory = fileURLToPath(new URL('../public/images/detail/', import.meta.url))
  const files = readdirSync(directory, {
    recursive: true,
    withFileTypes: true,
  })
  const paths = files
    .filter((file) => file.isFile())
    .map(
      (file) =>
        'images/detail/' +
        relative(directory, join(file.parentPath, file.name)).replaceAll('\\', '/'),
    )
  assert.deepEqual(Object.values(inventory).flat().sort(), paths.sort())
})

test('interrupted photo downloads finish in-flight writes and resume only missing files', async () => {
  const stored = new Set<string>()
  const cache = {
    match: (url: string) => stored.has(url),
    put: (url: string) => stored.add(url),
  }
  const caches = { open: async () => cache }
  const location = { href: 'https://example.org/' }
  vi.stubGlobal('caches', caches)
  vi.stubGlobal('window', { caches, location })
  const urls = ['/a', '/b', '/c', '/d', '/d']
  const requests: string[] = []
  vi.stubGlobal('fetch', async (url: string) => {
    requests.push(new URL(url).pathname)
    return { ok: requests.length !== 1 }
  })
  try {
    await assert.rejects(cacheDetailImageUrls(urls), /failed to download/)
    assert.equal(stored.size, 2)
    const progress: number[] = []
    assert.equal(await cacheDetailImageUrls(urls, (count) => progress.push(count)), 2)
    assert.deepEqual(progress, [1, 2])
    assert.deepEqual(requests.sort(), ['/a', '/a', '/b', '/c', '/d'])
    assert.equal(await cacheDetailImageUrls(urls), 0)
  } finally {
    vi.unstubAllGlobals()
  }
})
