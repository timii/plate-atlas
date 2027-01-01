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

  const concurrency = 6
  let completed = 0
  let lastReport = 0
  async function report() {
    // limit progress messages while still showing slower transfers
    const now = performance.now()
    const reportDue = completed % concurrency === 0 || completed === total
    if (!reportDue && now - lastReport < 100) return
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
  const queue = pending.values()
  async function download() {
    for (const [url, cacheKey] of queue) {
      const request = new Request(url, {
        cache: url === cacheKey ? 'default' : 'reload',
        integrity: precache.getIntegrityForCacheKey(cacheKey),
      })
      await Promise.all(precache.strategy.handleAll({ event, request, params: { cacheKey } }))
      completed++
      await report()
    }
  }
  await Promise.all(Array.from({ length: concurrency }, download))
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

// share one read of the flag bundle across all visible rows
let flags: Promise<Record<string, string>> | undefined
async function readFlags() {
  const response = await precache.matchPrecache('flags.json')
  if (!response) return {}
  return response.json() as Promise<Record<string, string>>
}
registerRoute(
  ({ sameOrigin, url }) => sameOrigin && url.pathname.includes('/images/overview/'),
  async ({ request, url }) => {
    flags ??= readFlags()
    const encoded = (await flags)[decodeURIComponent(url.pathname.split('/').pop() ?? '')]
    if (!encoded) return fetch(request)
    const bytes = Uint8Array.from(atob(encoded), (letter) => letter.charCodeAt(0))
    return new Response(bytes, { headers: { 'Content-Type': 'image/png' } })
  },
)

const photos = registerRoute(
  ({ sameOrigin, url }) => sameOrigin && url.pathname.includes('/images/detail/'),
  new CacheFirst({
    cacheName: detailImageCacheName,
    plugins: [
      new ExpirationPlugin({ maxEntries: 800 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  }),
)

// an offline pack stores originals, so thumbnails must also work before the first gallery visit
photos.setCatchHandler(async ({ request }) => {
  const original = new URL(request.url)
  if (original.pathname.endsWith('.thumb.webp')) {
    original.pathname = original.pathname.slice(0, -'.thumb.webp'.length)
    original.searchParams.delete('size')
    const cache = await caches.open(detailImageCacheName)
    const cached = await cache.match(original)
    if (cached) return cached
  }
  return Response.error()
})
