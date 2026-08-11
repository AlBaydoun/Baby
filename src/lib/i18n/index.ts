import { ar } from './dictionaries/ar'
import { en, type Dictionary } from './dictionaries/en'
import { fr } from './dictionaries/fr'
import { DEFAULT_LOCALE, type Locale } from './config'

const DICTIONARIES: Record<Locale, Dictionary> = { en, ar, fr }

/**
 * Returns the UI dictionary for a locale.
 *
 * Dictionaries are plain objects compiled into the bundle rather than loaded
 * asynchronously — the whole set is a few kilobytes, and keeping it synchronous
 * means server components never need to await translations.
 */
export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE]
}

export type { Dictionary }
export * from './config'
export * from './localized'
