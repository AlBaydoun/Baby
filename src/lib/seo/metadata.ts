import type { Metadata } from 'next'

import { DEFAULT_LOCALE, LOCALES, LOCALE_META, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { getSettings, readSetting } from '@/lib/settings'
import { absoluteUrl, siteUrl, stripHtml, truncate } from '@/lib/utils'

export type BuildMetadataInput = {
  /** Page title without the site suffix — the template adds it. */
  title: string
  description?: string
  /** Locale-less path, e.g. `/news/beirut-response`. */
  path: string
  locale: Locale
  /** Absolute or site-relative image URL for Open Graph / Twitter cards. */
  image?: string | null
  imageAlt?: string
  type?: 'website' | 'article' | 'profile'
  publishedTime?: string | Date | null
  modifiedTime?: string | Date | null
  authors?: string[]
  section?: string
  tags?: string[]
  noindex?: boolean
  /** Locales that actually have a translation of this page. */
  availableLocales?: Locale[]
  canonicalOverride?: string | null
  keywords?: string[]
}

function toIso(value: string | Date | null | undefined): string | undefined {
  if (!value) return undefined
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function absolutise(image: string | null | undefined): string | null {
  if (!image) return null
  if (/^https?:\/\//i.test(image)) return image
  return `${siteUrl()}${image.startsWith('/') ? '' : '/'}${image}`
}

/**
 * Builds a complete `Metadata` object for a public page.
 *
 * Two decisions worth knowing about:
 *
 *  * `hreflang` alternates are emitted only for locales that genuinely have the
 *    content. Advertising a translation that falls back to English is a
 *    self-inflicted duplicate-content problem.
 *  * Indexing is switched off wholesale when `NEXT_PUBLIC_ALLOW_INDEXING` is
 *    not "true", so preview deployments can never outrank production.
 */
export async function buildMetadata(input: BuildMetadataInput): Promise<Metadata> {
  const settings = await getSettings()

  const siteName = t(readSetting(settings, 'site.name'), input.locale)
  const titleTemplate = readSetting<string>(settings, 'seo.titleTemplate', '%s')
  const defaultDescription = t(readSetting(settings, 'site.description'), input.locale)
  const defaultOgImage = readSetting<string>(settings, 'seo.defaultOgImage', '')
  const xHandle = readSetting<string>(settings, 'social.xHandle', '')

  const description = truncate(stripHtml(input.description || defaultDescription), 300)
  const canonical = input.canonicalOverride || absoluteUrl(input.path, input.locale)

  const indexingAllowed =
    process.env.NEXT_PUBLIC_ALLOW_INDEXING !== 'false' && !input.noindex

  const locales = (input.availableLocales?.length ? input.availableLocales : LOCALES).filter(
    (locale): locale is Locale => LOCALES.includes(locale),
  )

  const languages: Record<string, string> = {}
  for (const locale of locales) {
    languages[LOCALE_META[locale].tag] = absoluteUrl(input.path, locale)
  }
  // `x-default` points at the version served to an unmatched language.
  languages['x-default'] = absoluteUrl(input.path, DEFAULT_LOCALE)

  const ogImage = absolutise(input.image) ?? absolutise(defaultOgImage) ?? `${siteUrl()}/opengraph-image`

  const keywords =
    input.keywords ??
    readSetting<string>(settings, 'seo.keywords', '')
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)

  return {
    title: input.title,
    description,
    keywords: keywords.length ? keywords : undefined,
    applicationName: siteName,
    metadataBase: new URL(siteUrl()),

    alternates: { canonical, languages },

    robots: indexingAllowed
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        }
      : { index: false, follow: false, nocache: true },

    openGraph: {
      type: input.type === 'article' ? 'article' : input.type === 'profile' ? 'profile' : 'website',
      title: titleTemplate.includes('%s')
        ? titleTemplate.replace('%s', input.title)
        : `${input.title} | ${siteName}`,
      description,
      url: canonical,
      siteName,
      locale: LOCALE_META[input.locale].ogLocale,
      alternateLocale: locales
        .filter((locale) => locale !== input.locale)
        .map((locale) => LOCALE_META[locale].ogLocale),
      images: [{ url: ogImage, width: 1200, height: 630, alt: input.imageAlt ?? input.title }],
      ...(input.type === 'article'
        ? {
            publishedTime: toIso(input.publishedTime),
            modifiedTime: toIso(input.modifiedTime),
            authors: input.authors,
            section: input.section,
            tags: input.tags,
          }
        : {}),
    },

    twitter: {
      card: 'summary_large_image',
      title: input.title,
      description,
      images: [ogImage],
      ...(xHandle ? { site: `@${xHandle}`, creator: `@${xHandle}` } : {}),
    },

    other: {
      'og:image:secure_url': ogImage,
    },
  }
}

/** Metadata for pages that must never be indexed (admin, previews, search). */
export function privateMetadata(title: string): Metadata {
  return {
    title,
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  }
}
