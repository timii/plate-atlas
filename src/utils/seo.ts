import { CONTINENT_TONE_MAP } from '@/constants/continentTone'
import countriesJson from '@/data/current-license-plates.json'
import type { ICountry, ICountryData } from '@/models/country.model'
import { normalizeCountryCode } from '@/utils/favoriteStorage'
import type { RouteLocationNormalizedLoaded } from 'vue-router'

type StructuredDataEntry = Record<string, unknown>

type SeoEntry = {
  canonicalPath: string
  description: string
  structuredData: StructuredDataEntry[]
  title: string
}

const seoBaseUrl = 'https://timii.github.io/plate-atlas'
const defaultDescription =
  'Explore international vehicle registration codes and license plate formats by country or territory, code, and continent.'
const countryData = countriesJson as ICountryData
const overviewTitle = pageTitle('Countries and territories')

function pageTitle(view: string, place?: string): string {
  return `${place ? place + ' · ' : ''}${view} | Plate Atlas`
}

function siteUrl(path: string): string {
  return `${seoBaseUrl}${path}`
}

function findCountry(codeParam: string | string[] | undefined): ICountry | null {
  const code = Array.isArray(codeParam) ? codeParam[0] : codeParam
  if (!code) {
    return null
  }

  // reuse shipped country data so route seo can resolve country metadata without extra requests
  return (
    countryData.countries.find((country) => {
      return normalizeCountryCode(country.code) === normalizeCountryCode(code)
    }) ?? null
  )
}

function websiteSchema(): StructuredDataEntry {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Plate Atlas',
    url: siteUrl('/overview'),
    description: defaultDescription,
  }
}

function breadcrumbSchema(items: Array<{ name: string; path: string }>): StructuredDataEntry {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: siteUrl(item.path),
    })),
  }
}

function overviewStructuredData(): StructuredDataEntry[] {
  return [
    websiteSchema(),
    breadcrumbSchema([{ name: 'Countries and territories', path: '/overview' }]),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: overviewTitle,
      url: siteUrl('/overview'),
      description: defaultDescription,
      numberOfItems: countryData.countries.length,
    },
  ]
}

function detailStructuredData(matchedCountry: ICountry, detailPath: string): StructuredDataEntry[] {
  const countryName = matchedCountry.country
  return [
    websiteSchema(),
    breadcrumbSchema([
      { name: 'Countries and territories', path: '/overview' },
      { name: countryName, path: detailPath },
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: pageTitle('Plate details', countryName),
      url: siteUrl(detailPath),
      description: `Explore license plate format details, regional identifiers, and example plates for ${countryName}.`,
      isPartOf: siteUrl('/overview'),
      about: { '@type': 'Place', name: countryName },
      keywords: [
        countryName,
        matchedCountry.code,
        'license plate format',
        'vehicle registration code',
      ].join(', '),
    },
  ]
}

function seoEntryForRoute(route: RouteLocationNormalizedLoaded): SeoEntry {
  if (route.name === 'map') {
    const country = findCountry(route.params.code)
    const filter = route.query.continent
    const validFilter = typeof filter === 'string' && Object.hasOwn(CONTINENT_TONE_MAP, filter)
    const place = country?.country ?? (validFilter ? filter : undefined)

    return {
      canonicalPath: '/map',
      title: place ? pageTitle('Map', place) : pageTitle('World map'),
      description: 'Explore country and regional license plate codes on an interactive world map.',
      structuredData: [websiteSchema()],
    }
  }

  if (route.name === 'detail') {
    const matchedCountry = findCountry(route.params.code)
    if (!matchedCountry) {
      return {
        canonicalPath: '/overview',
        title: pageTitle('Country or territory not found'),
        description: defaultDescription,
        structuredData: [websiteSchema()],
      }
    }

    const countryName = matchedCountry.country
    const detailPath = `/overview/${normalizeCountryCode(String(route.params.code ?? ''))}`

    return {
      canonicalPath: detailPath,
      title: pageTitle('Plate details', countryName),
      description: `Explore license plate format details, regional identifiers, and example plates for ${countryName}.`,
      structuredData: detailStructuredData(matchedCountry, detailPath),
    }
  }

  // treat overview as default entry for the app and fallback route metadata
  return {
    canonicalPath: '/overview',
    title: overviewTitle,
    description: defaultDescription,
    structuredData: overviewStructuredData(),
  }
}

function ensureMetaElement(
  attributeName: 'name' | 'property',
  attributeValue: string,
): HTMLMetaElement {
  const selector = `meta[${attributeName}="${attributeValue}"]`
  const existingElement = document.head.querySelector<HTMLMetaElement>(selector)
  if (existingElement) {
    return existingElement
  }

  const metaElement = document.createElement('meta')
  metaElement.setAttribute(attributeName, attributeValue)
  document.head.append(metaElement)
  return metaElement
}

function ensureCanonicalElement(): HTMLLinkElement {
  const existingElement = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (existingElement) {
    return existingElement
  }

  const linkElement = document.createElement('link')
  linkElement.rel = 'canonical'
  document.head.append(linkElement)
  return linkElement
}

function ensureStructuredDataElement(): HTMLScriptElement {
  const existingElement = document.head.querySelector<HTMLScriptElement>(
    'script[data-atlas-seo="structured-data"]',
  )
  if (existingElement) {
    return existingElement
  }

  const scriptElement = document.createElement('script')
  scriptElement.type = 'application/ld+json'
  scriptElement.dataset.atlasSeo = 'structured-data'
  document.head.append(scriptElement)
  return scriptElement
}

export function syncRouteSeo(route: RouteLocationNormalizedLoaded) {
  const seoEntry = seoEntryForRoute(route)
  const canonicalUrl = siteUrl(seoEntry.canonicalPath)

  // update both search and social tags from same route-derived payload
  document.title = seoEntry.title
  ensureMetaElement('name', 'description').content = seoEntry.description
  ensureMetaElement('property', 'og:title').content = seoEntry.title
  ensureMetaElement('property', 'og:description').content = seoEntry.description
  ensureMetaElement('property', 'og:url').content = canonicalUrl
  ensureMetaElement('name', 'twitter:title').content = seoEntry.title
  ensureMetaElement('name', 'twitter:description').content = seoEntry.description
  ensureCanonicalElement().href = canonicalUrl

  // keep route-specific structured data in one replaceable script node
  ensureStructuredDataElement().textContent = JSON.stringify(seoEntry.structuredData)
}
