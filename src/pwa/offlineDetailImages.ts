import type { ICountry } from '@/models/country.model'
import { normalizeCountryCode } from '@/utils/favoriteStorage'
import { photoSizes, pickMirroredAssetUrl, thumbnailUrl } from '@/utils/assetUrl'
import { hasCountryDetailsFile } from '@/utils/countryDetailsLoader'
import { detailImageCacheName } from './cachePolicy'

export interface ICountryOfflineImageStatus {
  code: string
  country: string
  missingUrls: string[]
}

export type PhotoQuality = 'compact' | 'original'

interface PhotoPack {
  missingCountries: ICountryOfflineImageStatus[]
  missingImages: number
  missingBytes: number
}

export interface IOfflineImageSummary {
  countriesWithImages: number
  totalImages: number
  cacheAvailable: boolean
  compact: PhotoPack
  original: PhotoPack
}

function absoluteUrl(url: string): string {
  return new URL(url, window.location.href).toString()
}

function uniqueUrls(urls: string[]): string[] {
  return [...new Set(urls.filter(Boolean).map(absoluteUrl))]
}

export function downloadableDetailImageCountries(countries: ICountry[]): ICountry[] {
  return countries
    .filter((country) => hasCountryDetailsFile(country.code))
    .sort((a, b) => a.country.localeCompare(b.country))
}

export async function getCachedDetailImageObjectUrl(url: string): Promise<string> {
  if (!url || !('caches' in window)) {
    return ''
  }

  const cache = await caches.open(detailImageCacheName)
  const key = absoluteUrl(url)

  // on a network failure an older photo is still useful offline
  const cachedResponse =
    (await cache.match(key)) ?? (await cache.match(key, { ignoreSearch: true }))

  if (!cachedResponse) {
    return ''
  }

  const blob = await cachedResponse.blob()
  return URL.createObjectURL(blob)
}

async function migrateLegacyImage(cache: Cache, url: string) {
  // reuse pre-versioning downloads only if the bytes match this release
  const original = new URL(url)
  const revision = original.searchParams.get('v')
  if (!revision) return false
  original.search = ''
  const legacy = await cache.match(original)
  if (!legacy) return false

  const digest = await crypto.subtle.digest('SHA-256', await legacy.clone().arrayBuffer())
  const hash = Array.from(new Uint8Array(digest).slice(0, 8), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
  if (hash !== revision) return false

  await cache.put(url, legacy)
  await cache.delete(original)
  return true
}

function emptyPack(): PhotoPack {
  return { missingCountries: [], missingImages: 0, missingBytes: 0 }
}

export async function getOfflineImageSummary(countries: ICountry[]): Promise<IOfflineImageSummary> {
  const summary: IOfflineImageSummary = {
    countriesWithImages: 0,
    totalImages: 0,
    cacheAvailable: 'caches' in window,
    compact: emptyPack(),
    original: emptyPack(),
  }
  if (!summary.cacheAvailable) return summary

  const cache = await caches.open(detailImageCacheName)
  // check both download options with a single cache inventory
  const cached = new Set((await cache.keys()).map((request) => request.url))
  for (const { code, country } of countries) {
    const paths = __COUNTRY_IMAGES__[normalizeCountryCode(code)]
    if (!paths?.length) continue
    summary.countriesWithImages++
    summary.totalImages += paths.length
    const original: string[] = []
    const compact: string[] = []
    for (const path of paths) {
      const url = absoluteUrl(pickMirroredAssetUrl(path))
      // saved originals also satisfy the compact pack, including pre-versioning downloads
      if (cached.has(url)) continue
      if (cached.has(url.split('?')[0]) && (await migrateLegacyImage(cache, url))) continue
      const [fullSize, smallSize] = photoSizes[path]
      original.push(url)
      summary.original.missingBytes += fullSize

      const small = smallSize ? absoluteUrl(thumbnailUrl(path)) : url
      if (cached.has(small)) continue
      compact.push(small)
      summary.compact.missingBytes += smallSize ?? fullSize
    }

    for (const [pack, missingUrls] of [
      [summary.original, original],
      [summary.compact, compact],
    ] as const) {
      if (!missingUrls.length) continue
      pack.missingCountries.push({ code, country, missingUrls })
      pack.missingImages += missingUrls.length
    }
  }
  return summary
}

export async function cacheDetailImageUrls(
  urls: string[],
  onProgress?: (downloadedCount: number) => void,
): Promise<number> {
  if (!('caches' in window)) {
    return 0
  }

  const cache = await caches.open(detailImageCacheName)
  let downloadedCount = 0

  const pending = uniqueUrls(urls)
  // bound concurrent transfers and finish in-flight writes before allowing a retry
  let failed = false
  async function download() {
    while (!failed) {
      const url = pending.shift()
      if (!url) return
      try {
        if ((await cache.match(url)) || (await migrateLegacyImage(cache, url))) {
          continue
        }

        // download is explicit because detail images can be large on mobile
        const response = await fetch(url)

        if (!response.ok) {
          throw new Error(`failed to download ${url}`)
        }

        await cache.put(url, response)
        downloadedCount += 1
        onProgress?.(downloadedCount)
      } catch (error) {
        failed = true
        throw error
      }
    }
  }

  const results = await Promise.allSettled(Array.from({ length: 3 }, download))
  for (const result of results) {
    if (result.status === 'rejected') throw result.reason
  }

  return downloadedCount
}
