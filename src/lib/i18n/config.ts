/**
 * Locale configuration.
 *
 * Human's Duty Association publishes in Arabic (the working language of its
 * field teams), English (donors and international partners) and French (the
 * Lebanese administrative and academic sphere). English is the default because
 * it is the fallback for any missing translation.
 */

export const LOCALES = ['en', 'ar', 'fr'] as const

export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'

export const LOCALE_META: Record<
  Locale,
  {
    code: Locale
    /** BCP-47 tag used in `lang`, `hreflang` and `Intl` formatters. */
    tag: string
    dir: 'ltr' | 'rtl'
    /** Name in the language itself — how it appears in the switcher. */
    native: string
    english: string
    ogLocale: string
  }
> = {
  en: { code: 'en', tag: 'en', dir: 'ltr', native: 'English', english: 'English', ogLocale: 'en_US' },
  ar: { code: 'ar', tag: 'ar-LB', dir: 'rtl', native: 'العربية', english: 'Arabic', ogLocale: 'ar_LB' },
  fr: { code: 'fr', tag: 'fr-LB', dir: 'ltr', native: 'Français', english: 'French', ogLocale: 'fr_FR' },
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE
}

export function isRtl(locale: Locale): boolean {
  return LOCALE_META[locale].dir === 'rtl'
}

/**
 * Picks the best locale from an `Accept-Language` header, falling back to the
 * default. Used by the middleware for first-visit redirects only — an explicit
 * `/ar/...` URL always wins.
 */
export function negotiateLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE

  const ranked = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag, q] = part.trim().split(';q=')
      return { tag: tag.trim().toLowerCase(), q: q ? Number(q) : 1 }
    })
    .filter((entry) => entry.tag.length > 0)
    .sort((a, b) => b.q - a.q)

  for (const entry of ranked) {
    const base = entry.tag.split('-')[0]
    if (isLocale(base)) return base
  }

  return DEFAULT_LOCALE
}
