import { DEFAULT_LOCALE, LOCALE_META, type Locale } from './i18n/config'

/** Minimal class-name joiner. Falsy entries are dropped. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

// --- Slugs -----------------------------------------------------------------

/**
 * URL-safe slug generator that keeps Arabic letters intact.
 *
 * Latin text is transliterated down to ASCII; Arabic script is preserved because
 * Arabic-language slugs rank and read better than transliterated ones, and
 * modern browsers handle percent-encoded UTF-8 paths transparently.
 */
export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // strip Latin diacritics
    .replace(/[’'"“”«»]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96)
}

/** Appends a numeric suffix until `exists` reports the slug as free. */
export async function uniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>,
): Promise<string> {
  const root = slugify(base) || 'item'
  if (!(await exists(root))) return root

  for (let n = 2; n < 200; n += 1) {
    const candidate = `${root}-${n}`
    if (!(await exists(candidate))) return candidate
  }

  return `${root}-${Date.now().toString(36)}`
}

// --- URLs ------------------------------------------------------------------

/**
 * Absolute site origin, without a trailing slash.
 *
 * `SITE_URL` is checked first and is the one to set in production. It is a
 * server-only variable, so it is read at *runtime* — which means one built
 * image can be promoted from staging to production without a rebuild.
 *
 * `NEXT_PUBLIC_SITE_URL` is inlined at build time, so changing it later has no
 * effect on an existing build. It remains as the fallback (and is what the
 * client bundle sees, where `SITE_URL` resolves to undefined).
 */
export function siteUrl(): string {
  const raw =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    'http://localhost:3000'
  return raw.replace(/\/+$/, '')
}

/** Builds a locale-prefixed path: `href('/about', 'ar')` → `/ar/about`. */
export function href(path: string, locale: Locale = DEFAULT_LOCALE): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  if (clean === '/') return `/${locale}`
  return `/${locale}${clean}`
}

/** Absolute URL for canonical tags, sitemaps and structured data. */
export function absoluteUrl(path: string, locale?: Locale): string {
  const relative = locale ? href(path, locale) : path.startsWith('/') ? path : `/${path}`
  return `${siteUrl()}${relative}`
}

/** Strips the locale prefix from a pathname: `/ar/news/x` → `/news/x`. */
export function stripLocale(pathname: string): string {
  const match = pathname.match(/^\/(en|ar|fr)(\/|$)/)
  if (!match) return pathname || '/'
  const rest = pathname.slice(match[1].length + 1)
  return rest || '/'
}

export function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) || url.startsWith('mailto:') || url.startsWith('tel:')
}

// --- Formatting ------------------------------------------------------------

export function formatDate(
  value: Date | string | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' },
): string {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  // Arabic pages use Western digits for dates: field staff and donors both read
  // them, and mixed numeral systems in the same table are hard to scan.
  const tag = locale === 'ar' ? 'ar-LB-u-nu-latn' : LOCALE_META[locale].tag
  return new Intl.DateTimeFormat(tag, { ...options, timeZone: 'Asia/Beirut' }).format(date)
}

export function formatDateTime(
  value: Date | string | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
): string {
  return formatDate(value, locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Machine-readable ISO date for `<time datetime>` and structured data. */
export function isoDate(value: Date | string | null | undefined): string {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString()
}

export function formatNumber(value: number, locale: Locale = DEFAULT_LOCALE): string {
  const tag = locale === 'ar' ? 'ar-LB-u-nu-latn' : LOCALE_META[locale].tag
  return new Intl.NumberFormat(tag).format(value)
}

export function formatCurrency(
  value: number,
  currency = 'USD',
  locale: Locale = DEFAULT_LOCALE,
): string {
  const tag = locale === 'ar' ? 'ar-LB-u-nu-latn' : LOCALE_META[locale].tag
  try {
    return new Intl.NumberFormat(tag, {
      style: 'currency',
      currency,
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value)
  } catch {
    return `${currency} ${formatNumber(value, locale)}`
  }
}

/** Condenses large figures for stat tiles: 14200 → "14.2K". */
export function compactNumber(value: number, locale: Locale = DEFAULT_LOCALE): string {
  const tag = locale === 'ar' ? 'ar-LB-u-nu-latn' : LOCALE_META[locale].tag
  return new Intl.NumberFormat(tag, { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}

export function formatRelative(
  value: Date | string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const date = value instanceof Date ? value : new Date(value)
  const diff = date.getTime() - Date.now()
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31_536_000_000],
    ['month', 2_592_000_000],
    ['week', 604_800_000],
    ['day', 86_400_000],
    ['hour', 3_600_000],
    ['minute', 60_000],
  ]
  const tag = locale === 'ar' ? 'ar-LB-u-nu-latn' : LOCALE_META[locale].tag
  const rtf = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' })

  for (const [unit, ms] of units) {
    if (Math.abs(diff) >= ms) return rtf.format(Math.round(diff / ms), unit)
  }
  return rtf.format(0, 'minute')
}

// --- Text ------------------------------------------------------------------

/** Removes HTML tags and collapses whitespace — used for meta descriptions. */
export function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

/** Truncates on a word boundary and appends an ellipsis. */
export function truncate(text: string, max = 160): string {
  const clean = text.trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`
}

/** Reading time in minutes; Arabic reads slower per word in our testing. */
export function readingMinutes(html: string, locale: Locale = DEFAULT_LOCALE): number {
  const words = stripHtml(html).split(/\s+/).filter(Boolean).length
  const wpm = locale === 'ar' ? 150 : 220
  return Math.max(1, Math.round(words / wpm))
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

// --- Misc ------------------------------------------------------------------

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Splits an array into chunks of `size`. */
export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

export function unique<T>(items: T[]): T[] {
  return Array.from(new Set(items))
}

/** Deterministic pseudo-random pick, so SSR and hydration agree. */
export function pickBySeed<T>(items: T[], seed: string): T | undefined {
  if (items.length === 0) return undefined
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(i)
    hash |= 0
  }
  return items[Math.abs(hash) % items.length]
}

export function parsePageParam(value: unknown, fallback = 1): number {
  const n = Number(Array.isArray(value) ? value[0] : value)
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : fallback
}

/** Builds a query string, dropping empty values. */
export function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}
