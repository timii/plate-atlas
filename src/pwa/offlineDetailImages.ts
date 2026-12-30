import {
  type ICountry,
  type ICountryDetailExampleImages,
  isOfTypeExampleImages,
} from '@/models/country.model'
import { pickMirroredAssetUrl } from '@/utils/assetUrl'
import { hasCountryDetailsFile, loadCountryDetails } from '@/utils/countryDetailsLoader'

export const detailImageCacheName = 'plate-atlas-detail-images'

export interface ICountryOfflineImageStatus {
  code: string
  country: string
  imageUrls: string[]
  missingUrls: string[]
}

export interface IOfflineImageSummary {
  countries: ICountryOfflineImageStatus[]
  countriesWithImages: number
  missingCountries: ICountryOfflineImageStatus[]
  totalImages: number
  missingImages: number
  cacheAvailable: boolean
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

function urlsFromExampleImages(exampleImages: ICountryDetailExampleImages[]): string[] {
  return uniqueUrls(
    exampleImages.flatMap((category) => {
      return category.images.flatMap((image) => {
        return [pickMirroredAssetUrl(image.thumbLocal), pickMirroredAssetUrl(image.fullSizeLocal)]
      })
    }),
  )
}

export async function collectCountryDetailImageUrls(country: ICountry): Promise<string[]> {
  const details = await loadCountryDetails(country.code)

  return urlsFromExampleImages(isOfTypeExampleImages(details) ? details : (details.examples ?? []))
}

export async function cacheCountryDetailImages(
  exampleImages: ICountryDetailExampleImages[],
): Promise<number> {
  return cacheDetailImageUrls(urlsFromExampleImages(exampleImages))
}

export async function getCachedDetailImageObjectUrl(url: string): Promise<string> {
  if (!url || !('caches' in window)) {
    return ''
  }

  const cache = await caches.open(detailImageCacheName)
  const key = absoluteUrl(url)

  // on a network failure an older photo is still useful offline
  const cachedResponse = (await cache.match(key)) ?? (await cache.match(key, { ignoreSearch: true }))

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

async function missingUrlsFromCache(cache: Cache, cachedUrls: Set<string>, urls: string[]) {
  const missingUrls: string[] = []

  for (const url of urls) {
    if (cachedUrls.has(url)) continue
    const [original] = url.split('?')
    if (cachedUrls.has(original) && (await migrateLegacyImage(cache, url))) continue
    missingUrls.push(url)
  }

  return missingUrls
}

export async function getOfflineImageSummary(countries: ICountry[]): Promise<IOfflineImageSummary> {
  if (!('caches' in window)) {
    return {
      countries: [],
      countriesWithImages: 0,
      missingCountries: [],
      totalImages: 0,
      missingImages: 0,
      cacheAvailable: false,
    }
  }

  const cache = await caches.open(detailImageCacheName)
  // compare keys once instead of opening every photo on each mobile launch
  const cachedUrls = new Set((await cache.keys()).map((request) => request.url))
  const statuses: ICountryOfflineImageStatus[] = []

  for (const country of countries) {
    const imageUrls = await collectCountryDetailImageUrls(country)

    if (imageUrls.length === 0) {
      continue
    }

    statuses.push({
      code: country.code,
      country: country.country,
      imageUrls,
      missingUrls: await missingUrlsFromCache(cache, cachedUrls, imageUrls),
    })
  }

  const missingCountries = statuses.filter((status) => status.missingUrls.length > 0)

  return {
    countries: statuses,
    countriesWithImages: statuses.length,
    missingCountries,
    totalImages: statuses.reduce((total, status) => total + status.imageUrls.length, 0),
    missingImages: statuses.reduce((total, status) => total + status.missingUrls.length, 0),
    cacheAvailable: true,
  }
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

  for (const url of uniqueUrls(urls)) {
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
  }

  return downloadedCount
}
