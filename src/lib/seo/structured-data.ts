import { SCHEMA_EMPLOYMENT_TYPE, type EmploymentType } from '@/lib/constants'
import { LOCALE_META, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import type { SettingsMap } from '@/lib/settings'
import { readSetting, socialLinks } from '@/lib/settings'
import { absoluteUrl, isoDate, siteUrl, stripHtml, truncate } from '@/lib/utils'

/**
 * JSON-LD builders.
 *
 * Everything is anchored to two stable `@id`s — `#organization` and `#website` —
 * so that articles, events and job postings reference the same entities rather
 * than restating them. Search engines treat that as one organisation with many
 * publications instead of dozens of unrelated ones.
 */

export const ORG_ID = `${siteUrl()}/#organization`
export const WEBSITE_ID = `${siteUrl()}/#website`

type Json = Record<string, unknown>

function compact(input: Json): Json {
  const out: Json = {}
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value) && value.length === 0) continue
    out[key] = value
  }
  return out
}

export function organizationJsonLd(settings: SettingsMap, locale: Locale): Json {
  const name = t(readSetting(settings, 'site.name'), locale)
  const description = t(readSetting(settings, 'site.description'), locale)
  const address = t(readSetting(settings, 'contact.address'), locale)
  // The address setting is written as street / town / country, one per line.
  const [street = '', town = ''] = address.split('\n')
  const locality = town.split(',')[0]?.trim() ?? ''
  const region = readSetting<string>(settings, 'contact.region', '')

  return compact({
    '@context': 'https://schema.org',
    '@type': ['NGO', 'Organization'],
    '@id': ORG_ID,
    name,
    alternateName: readSetting<string>(settings, 'site.shortName', ''),
    url: siteUrl(),
    logo: compact({
      '@type': 'ImageObject',
      url: `${siteUrl()}${readSetting<string>(settings, 'appearance.logo', '') || '/icon.svg'}`,
      caption: name,
    }),
    image: `${siteUrl()}/opengraph-image`,
    description,
    slogan: t(readSetting(settings, 'site.tagline'), locale),
    foundingDate: String(readSetting<number>(settings, 'org.founded', 2011)),
    foundingLocation: compact({
      '@type': 'Place',
      address: compact({ '@type': 'PostalAddress', addressLocality: locality, addressCountry: 'LB' }),
    }),
    nonprofitStatus: 'NonprofitANBI',
    email: readSetting<string>(settings, 'contact.email', ''),
    telephone: readSetting<string>(settings, 'contact.phone', ''),
    address: compact({
      '@type': 'PostalAddress',
      streetAddress: street,
      addressLocality: locality,
      addressRegion: region,
      addressCountry: 'LB',
    }),
    areaServed: compact({ '@type': 'Country', name: 'Lebanon' }),
    knowsLanguage: ['ar', 'en', 'fr'],
    sameAs: socialLinks(settings).map((link) => link.url),
    contactPoint: [
      compact({
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: readSetting<string>(settings, 'contact.email', ''),
        telephone: readSetting<string>(settings, 'contact.phone', ''),
        availableLanguage: ['Arabic', 'English', 'French'],
        areaServed: 'LB',
      }),
      compact({
        '@type': 'ContactPoint',
        contactType: 'media relations',
        email: readSetting<string>(settings, 'contact.pressEmail', ''),
        availableLanguage: ['Arabic', 'English', 'French'],
      }),
      compact({
        '@type': 'ContactPoint',
        contactType: 'donations',
        email: readSetting<string>(settings, 'contact.donationsEmail', ''),
        availableLanguage: ['Arabic', 'English', 'French'],
      }),
    ],
    identifier: compact({
      '@type': 'PropertyValue',
      name: 'Lebanese Ministry of Interior registration',
      value: readSetting<string>(settings, 'org.registrationNumber', ''),
    }),
  })
}

export function websiteJsonLd(settings: SettingsMap, locale: Locale): Json {
  const name = t(readSetting(settings, 'site.name'), locale)

  return compact({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: siteUrl(),
    name,
    description: t(readSetting(settings, 'site.description'), locale),
    inLanguage: LOCALE_META[locale].tag,
    publisher: { '@id': ORG_ID },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${absoluteUrl('/search', locale)}?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  })
}

export type Crumb = { name: string; path: string }

export function breadcrumbJsonLd(crumbs: Crumb[], locale: Locale): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path, locale),
    })),
  }
}

export function articleJsonLd(input: {
  headline: string
  description: string
  path: string
  locale: Locale
  image?: string | null
  publishedAt?: Date | string | null
  updatedAt?: Date | string | null
  authorName?: string | null
  section?: string | null
  keywords?: string[]
  wordCount?: number
  isPressRelease?: boolean
}): Json {
  return compact({
    '@context': 'https://schema.org',
    '@type': input.isPressRelease ? 'NewsArticle' : 'Article',
    '@id': `${absoluteUrl(input.path, input.locale)}#article`,
    headline: truncate(input.headline, 110),
    description: truncate(stripHtml(input.description), 300),
    inLanguage: LOCALE_META[input.locale].tag,
    mainEntityOfPage: { '@type': 'WebPage', '@id': absoluteUrl(input.path, input.locale) },
    image: input.image ? [input.image.startsWith('http') ? input.image : `${siteUrl()}${input.image}`] : undefined,
    datePublished: isoDate(input.publishedAt) || undefined,
    dateModified: isoDate(input.updatedAt) || isoDate(input.publishedAt) || undefined,
    author: input.authorName
      ? { '@type': 'Person', name: input.authorName }
      : { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    articleSection: input.section ?? undefined,
    keywords: input.keywords?.length ? input.keywords.join(', ') : undefined,
    wordCount: input.wordCount,
    isAccessibleForFree: true,
  })
}

export function eventJsonLd(input: {
  name: string
  description: string
  path: string
  locale: Locale
  startAt: Date
  endAt?: Date | null
  isOnline: boolean
  onlineUrl?: string | null
  venueName?: string
  address?: string
  latitude?: number | null
  longitude?: number | null
  image?: string | null
  price?: number | null
  currency?: string
  registrationUrl?: string | null
  capacity?: number | null
}): Json {
  const location = input.isOnline
    ? compact({
        '@type': 'VirtualLocation',
        url: input.onlineUrl ?? absoluteUrl(input.path, input.locale),
      })
    : compact({
        '@type': 'Place',
        name: input.venueName,
        address: compact({
          '@type': 'PostalAddress',
          streetAddress: input.address,
          addressCountry: 'LB',
        }),
        geo:
          input.latitude != null && input.longitude != null
            ? { '@type': 'GeoCoordinates', latitude: input.latitude, longitude: input.longitude }
            : undefined,
      })

  return compact({
    '@context': 'https://schema.org',
    '@type': 'Event',
    '@id': `${absoluteUrl(input.path, input.locale)}#event`,
    name: input.name,
    description: truncate(stripHtml(input.description), 500),
    inLanguage: LOCALE_META[input.locale].tag,
    startDate: isoDate(input.startAt),
    endDate: isoDate(input.endAt) || undefined,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: input.isOnline
      ? 'https://schema.org/OnlineEventAttendanceMode'
      : 'https://schema.org/OfflineEventAttendanceMode',
    location,
    image: input.image ? [input.image.startsWith('http') ? input.image : `${siteUrl()}${input.image}`] : undefined,
    organizer: { '@id': ORG_ID },
    maximumAttendeeCapacity: input.capacity ?? undefined,
    offers: compact({
      '@type': 'Offer',
      price: input.price ?? 0,
      priceCurrency: input.currency ?? 'USD',
      availability: 'https://schema.org/InStock',
      url: input.registrationUrl ?? absoluteUrl(input.path, input.locale),
      validFrom: isoDate(new Date()),
    }),
  })
}

export function jobPostingJsonLd(input: {
  title: string
  description: string
  path: string
  locale: Locale
  department?: string
  employment: EmploymentType
  workMode?: string
  location: string
  postedAt: Date
  deadline?: Date | null
  salaryMin?: number | null
  salaryMax?: number | null
  currency?: string
  salaryPeriod?: string
  settings: SettingsMap
}): Json {
  const salary =
    input.salaryMin || input.salaryMax
      ? compact({
          '@type': 'MonetaryAmount',
          currency: input.currency ?? 'USD',
          value: compact({
            '@type': 'QuantitativeValue',
            minValue: input.salaryMin ?? undefined,
            maxValue: input.salaryMax ?? undefined,
            unitText: (input.salaryPeriod ?? 'MONTH').toUpperCase(),
          }),
        })
      : undefined

  return compact({
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    '@id': `${absoluteUrl(input.path, input.locale)}#job`,
    title: input.title,
    description: input.description,
    inLanguage: LOCALE_META[input.locale].tag,
    datePosted: isoDate(input.postedAt),
    validThrough: isoDate(input.deadline) || undefined,
    employmentType: SCHEMA_EMPLOYMENT_TYPE[input.employment] ?? 'OTHER',
    hiringOrganization: { '@id': ORG_ID },
    jobLocation: compact({
      '@type': 'Place',
      address: compact({
        '@type': 'PostalAddress',
        addressLocality: input.location,
        addressCountry: 'LB',
      }),
    }),
    jobLocationType: input.workMode === 'REMOTE' ? 'TELECOMMUTE' : undefined,
    applicantLocationRequirements:
      input.workMode === 'REMOTE' ? { '@type': 'Country', name: 'Lebanon' } : undefined,
    baseSalary: salary,
    industry: 'Humanitarian aid and development',
    occupationalCategory: input.department,
    directApply: true,
  })
}

export function faqJsonLd(
  items: Array<{ question: string; answer: string }>,
): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: stripHtml(item.answer) },
    })),
  }
}

export function itemListJsonLd(input: {
  name: string
  path: string
  locale: Locale
  items: Array<{ name: string; path: string; image?: string | null; description?: string }>
}): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: input.name,
    url: absoluteUrl(input.path, input.locale),
    numberOfItems: input.items.length,
    itemListElement: input.items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absoluteUrl(item.path, input.locale),
      name: item.name,
    })),
  }
}

export function personJsonLd(input: {
  name: string
  jobTitle?: string
  description?: string
  image?: string | null
  email?: string | null
  sameAs?: string[]
}): Json {
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: input.name,
    jobTitle: input.jobTitle,
    description: input.description ? truncate(stripHtml(input.description), 300) : undefined,
    image: input.image ? (input.image.startsWith('http') ? input.image : `${siteUrl()}${input.image}`) : undefined,
    email: input.email ?? undefined,
    worksFor: { '@id': ORG_ID },
    sameAs: input.sameAs,
  })
}

/**
 * `DonateAction` on the donation page tells search engines the site accepts
 * donations, which is what powers the "Donate" button in some result layouts.
 */
export function donateActionJsonLd(locale: Locale, settings: SettingsMap): Json {
  return compact({
    '@context': 'https://schema.org',
    '@type': 'DonateAction',
    name: 'Donate to ' + t(readSetting(settings, 'site.name'), locale),
    recipient: { '@id': ORG_ID },
    target: {
      '@type': 'EntryPoint',
      urlTemplate: absoluteUrl('/donate', locale),
      actionPlatform: [
        'https://schema.org/DesktopWebPlatform',
        'https://schema.org/MobileWebPlatform',
      ],
    },
  })
}

export function collectionPageJsonLd(input: {
  name: string
  description: string
  path: string
  locale: Locale
}): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${absoluteUrl(input.path, input.locale)}#collection`,
    name: input.name,
    description: truncate(stripHtml(input.description), 300),
    url: absoluteUrl(input.path, input.locale),
    inLanguage: LOCALE_META[input.locale].tag,
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': ORG_ID },
  }
}

/** Serialises JSON-LD safely for embedding in a `<script>` tag. */
export function jsonLdScript(data: Json | Json[]): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
