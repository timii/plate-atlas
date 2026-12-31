/// <reference lib="webworker" />

import { CacheableResponsePlugin } from 'workbox-cacheable-response'
import { clientsClaim } from 'workbox-core'
import { ExpirationPlugin } from 'workbox-expiration'
import { cleanupOutdatedCaches, PrecacheController, PrecacheRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { CacheFirst } from 'workbox-strategies'
import { detailImageCacheName } from './cachePolicy'

declare const self: ServiceWorkerGlobalScope

const precache = new PrecacheController()
precache.addToCacheList(self.__WB_MANIFEST)

async function install(event: ExtendableEvent) {
  // reuse previous releases and successful files from an interrupted install
  const cache = await caches.open(precache.strategy.cacheName)
  const cached = new Set((await cache.keys()).map((request) => request.url))
  const pending = [...precache.getURLsToCacheKeys()].filter(([, key]) => !cached.has(key))
  const total = pending.length
  if (!total) return

  const batchSize = 6
  let completed = 0
  let lastReport = 0
  async function report() {
    // send intermediate counts even if one large asset holds up the rest of a batch
    const now = performance.now()
    const batchComplete = completed % batchSize === 0 || completed === total
    if (!batchComplete && now - lastReport < 100) return
    lastReport = now
    const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })
    for (const client of clients) {
      if (client.url.startsWith(self.registration.scope)) {
        client.postMessage({ type: 'PRECACHE_PROGRESS', completed, total })
      }
    }
  }

  // keep workbox's revision keys and response checks, but limit concurrent writes on phones
  await report()
  for (let i = 0; i < total; i += batchSize) {
    const batch = pending.slice(i, i + batchSize)
    await Promise.all(
      batch.map(async ([url, cacheKey]) => {
        const request = new Request(url, {
          cache: url === cacheKey ? 'default' : 'reload',
          integrity: precache.getIntegrityForCacheKey(cacheKey),
        })
        await Promise.all(precache.strategy.handleAll({ event, request, params: { cacheKey } }))
        completed++
        await report()
      }),
    )
  }
}

self.addEventListener('install', (event) => event.waitUntil(install(event)))
// keep the current release intact until the user accepts a complete update
self.addEventListener('activate', precache.activate)
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting())
})
clientsClaim()
cleanupOutdatedCaches()

registerRoute(new PrecacheRoute(precache))
registerRoute(new NavigationRoute(precache.createHandlerBoundToURL('index.html')))
registerRoute(
  ({ url }) => url.pathname.includes('/images/detail/'),
  new CacheFirst({
    cacheName: detailImageCacheName,
    plugins: [
      new ExpirationPlugin({ maxEntries: 800 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  }),
)
