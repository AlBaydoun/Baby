import { DEFAULT_LOCALE, LOCALES, type Locale } from './config'

/**
 * A piece of text that exists in several languages.
 *
 * Stored in the database as a JSON string so the model is portable across
 * SQLite/MySQL/PostgreSQL. Always read it back through `t()` — that guarantees
 * the fallback chain is applied and that legacy plain-string rows (imported
 * content, seeds written by hand) keep working.
 */
export type LocalizedString = Partial<Record<Locale, string>>

/** Fallback order per locale. Arabic and French fall back to English. */
const FALLBACK_CHAIN: Record<Locale, Locale[]> = {
  en: ['en', 'ar', 'fr'],
  ar: ['ar', 'en', 'fr'],
  fr: ['fr', 'en', 'ar'],
}

/** Parses a database column into a `LocalizedString`. Never throws. */
export function parseLocalized(value: unknown): LocalizedString {
  if (value == null) return {}

  if (typeof value === 'object') {
    return value as LocalizedString
  }

  if (typeof value !== 'string') return {}

  const trimmed = value.trim()
  if (!trimmed) return {}

  // Plain (non-JSON) strings are treated as default-locale content.
  if (!trimmed.startsWith('{')) return { [DEFAULT_LOCALE]: value }

  try {
    const parsed = JSON.parse(trimmed)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as LocalizedString
    }
  } catch {
    // Malformed JSON: fall through and treat the raw text as content.
  }

  return { [DEFAULT_LOCALE]: value }
}

/**
 * Resolves localized content for a locale, walking the fallback chain.
 * Returns an empty string rather than `undefined` so it is safe to render.
 */
export function t(value: unknown, locale: Locale = DEFAULT_LOCALE): string {
  const map = parseLocalized(value)

  for (const candidate of FALLBACK_CHAIN[locale] ?? FALLBACK_CHAIN[DEFAULT_LOCALE]) {
    const text = map[candidate]
    if (typeof text === 'string' && text.trim().length > 0) return text
  }

  // Last resort: any non-empty value present on the object.
  for (const text of Object.values(map)) {
    if (typeof text === 'string' && text.trim().length > 0) return text
  }

  return ''
}

/** True when the given locale has its own (non-fallback) translation. */
export function hasTranslation(value: unknown, locale: Locale): boolean {
  const map = parseLocalized(value)
  const text = map[locale]
  return typeof text === 'string' && text.trim().length > 0
}

/** Serialises a `LocalizedString` for storage, dropping empty entries. */
export function serializeLocalized(value: LocalizedString | string | null | undefined): string {
  if (value == null) return JSON.stringify({})
  if (typeof value === 'string') return JSON.stringify({ [DEFAULT_LOCALE]: value })

  const cleaned: LocalizedString = {}
  for (const locale of LOCALES) {
    const text = value[locale]
    if (typeof text === 'string' && text.trim().length > 0) cleaned[locale] = text
  }
  return JSON.stringify(cleaned)
}

/** Convenience builder used heavily by the seed script. */
export function loc(en: string, ar?: string, fr?: string): string {
  return serializeLocalized({ en, ar, fr })
}

/**
 * Locales for which a record has real content. Drives `hreflang` alternates so
 * we never advertise a translation that does not exist.
 */
export function translatedLocales(...values: unknown[]): Locale[] {
  return LOCALES.filter((locale) => values.every((value) => hasTranslation(value, locale)))
}

// --- JSON list helpers -----------------------------------------------------
// List columns follow the same "portable JSON in a String column" pattern.

export function parseList<T = string>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[]
  if (typeof value !== 'string' || !value.trim()) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

export function serializeList(value: unknown[] | null | undefined): string {
  return JSON.stringify(Array.isArray(value) ? value : [])
}

/** Structured highlight/outcome rows: `{ label: LocalizedString, value, unit }`. */
export type LabelledValue = {
  label: LocalizedString | string
  value: string
  unit?: string
}
