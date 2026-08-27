import { cache } from 'react'

import { prisma } from '@/lib/db'
import { loc } from '@/lib/i18n/localized'

/**
 * Site settings.
 *
 * Every key has a default defined here, so a fresh database renders a complete
 * site and the admin screen always has something to show. Values stored in the
 * `Setting` table override the defaults; anything missing falls back silently.
 *
 * `type` drives the control rendered in the admin UI and how the value is
 * parsed on read.
 */

export type SettingType =
  | 'string'
  | 'text'
  | 'localized'
  | 'localizedText'
  | 'number'
  | 'boolean'
  | 'json'
  | 'media'
  | 'color'
  | 'url'
  | 'email'

export type SettingDefinition = {
  key: string
  label: string
  hint?: string
  type: SettingType
  group: string
  order: number
  default: unknown
}

export const SETTING_DEFINITIONS: SettingDefinition[] = [
  // --- General -------------------------------------------------------------
  {
    key: 'site.name',
    label: 'Organisation name',
    type: 'localized',
    group: 'general',
    order: 10,
    default: {
      en: "Human's Duty Association",
      ar: 'جمعية واجب الإنسان',
      fr: 'Association Devoir Humain',
    },
  },
  {
    key: 'site.shortName',
    label: 'Short name / acronym',
    hint: 'Used in the header lockup and browser tab.',
    type: 'string',
    group: 'general',
    order: 20,
    default: 'HDA',
  },
  {
    key: 'site.tagline',
    label: 'Tagline',
    type: 'localized',
    group: 'general',
    order: 30,
    default: {
      en: 'Bricks may fall, but knowledge stands tall.',
      ar: 'قد يسقط الحجر، لكن المعرفة تبقى واقفة.',
      fr: 'Les pierres peuvent tomber, le savoir reste debout.',
    },
  },
  {
    key: 'site.description',
    label: 'Site description',
    hint: 'Default meta description. Aim for 150–160 characters.',
    type: 'localizedText',
    group: 'general',
    order: 40,
    default: {
      en: "Human's Duty Association is a Lebanese NGO in the Bint Jbeil region, offering free education, youth development and community awareness programmes since 2011.",
      ar: 'جمعية واجب الإنسان جمعية أهلية لبنانية في منطقة بنت جبيل، تقدّم برامج مجانية في التعليم وتنمية الشباب والتوعية المجتمعية منذ عام ٢٠١١.',
      fr: "L'Association Devoir Humain est une ONG libanaise de la région de Bint Jbeil qui propose depuis 2011 des programmes gratuits d'éducation, de développement de la jeunesse et de sensibilisation communautaire.",
    },
  },
  {
    key: 'org.founded',
    label: 'Year founded',
    type: 'number',
    group: 'general',
    order: 50,
    default: 2011,
  },
  {
    key: 'org.registrationNumber',
    label: 'Ministry of Interior registration number',
    hint: 'Shown on the governance page and in the footer. Left blank until the real number is entered — never fill this with a placeholder.',
    type: 'string',
    group: 'general',
    order: 60,
    default: '',
  },
  {
    key: 'org.auditor',
    label: 'External auditor',
    hint: 'Leave blank unless an external audit is actually commissioned.',
    type: 'string',
    group: 'general',
    order: 70,
    default: '',
  },
  {
    key: 'org.legalForm',
    label: 'Legal form',
    type: 'localized',
    group: 'general',
    order: 80,
    default: {
      en: 'Non-profit association registered under Lebanese Law of Associations (1909)',
      ar: 'جمعية غير ربحية مسجّلة وفق قانون الجمعيات اللبناني (١٩٠٩)',
      fr: 'Association à but non lucratif enregistrée selon la loi libanaise sur les associations (1909)',
    },
  },

  // --- Contact -------------------------------------------------------------
  {
    key: 'contact.email',
    label: 'General email',
    type: 'email',
    group: 'contact',
    order: 10,
    default: 'info@humansduty.com',
  },
  {
    key: 'contact.pressEmail',
    label: 'Press email',
    type: 'email',
    group: 'contact',
    order: 20,
    default: 'press@humansduty.com',
  },
  {
    key: 'contact.donationsEmail',
    label: 'Donations email',
    type: 'email',
    group: 'contact',
    order: 30,
    default: 'give@humansduty.com',
  },
  {
    key: 'contact.phone',
    label: 'Main phone',
    type: 'string',
    group: 'contact',
    order: 40,
    default: '+961 70 113081',
  },
  {
    key: 'contact.whatsapp',
    label: 'WhatsApp',
    type: 'string',
    group: 'contact',
    order: 50,
    default: '+961 70 113081',
  },
  {
    key: 'contact.emergencyPhone',
    label: 'Safeguarding / emergency line',
    hint: 'Leave blank unless a separate line is actually staffed.',
    type: 'string',
    group: 'contact',
    order: 60,
    default: '',
  },
  {
    key: 'contact.address',
    label: 'Head office address',
    type: 'localizedText',
    group: 'contact',
    order: 70,
    default: {
      en: 'Saf Al Hawa, facing Byblos Bank\nBint Jbeil\nLebanon',
      ar: 'صف الهوا، مقابل بنك بيبلوس\nبنت جبيل\nلبنان',
      fr: 'Saf Al Hawa, face à la Byblos Bank\nBint Jbeil\nLiban',
    },
  },
  {
    key: 'contact.region',
    label: 'Governorate',
    hint: 'Used for addressRegion in the structured data. Not shown on the page.',
    type: 'string',
    group: 'contact',
    order: 75,
    default: 'Nabatieh Governorate',
  },
  {
    key: 'contact.hours',
    label: 'Opening hours',
    type: 'localizedText',
    group: 'contact',
    order: 80,
    default: {
      en: 'Monday–Friday, 08:30–17:00\nSaturday, 09:00–13:00',
      ar: 'الإثنين–الجمعة، ٨:٣٠–١٧:٠٠\nالسبت، ٩:٠٠–١٣:٠٠',
      fr: 'Lundi–vendredi, 08h30–17h00\nSamedi, 09h00–13h00',
    },
  },
  {
    key: 'contact.mapLatitude',
    label: 'Map latitude',
    type: 'number',
    group: 'contact',
    order: 90,
    default: 33.1206,
  },
  {
    key: 'contact.mapLongitude',
    label: 'Map longitude',
    type: 'number',
    group: 'contact',
    order: 100,
    default: 35.4306,
  },

  // --- Social --------------------------------------------------------------
  // Only the YouTube channel is filled in, because it is the only account whose
  // address is known. An empty value is dropped from the footer and from the
  // organisation's `sameAs` in the structured data, so a guessed handle here
  // would do real damage: it points visitors — and search engines — at an
  // account somebody else owns.
  { key: 'social.facebook', label: 'Facebook', type: 'url', group: 'social', order: 10, default: '' },
  { key: 'social.instagram', label: 'Instagram', type: 'url', group: 'social', order: 20, default: '' },
  { key: 'social.x', label: 'X (Twitter)', type: 'url', group: 'social', order: 30, default: '' },
  { key: 'social.linkedin', label: 'LinkedIn', type: 'url', group: 'social', order: 40, default: '' },
  { key: 'social.youtube', label: 'YouTube', type: 'url', group: 'social', order: 50, default: 'https://www.youtube.com/@humansduty1852' },
  { key: 'social.tiktok', label: 'TikTok', type: 'url', group: 'social', order: 60, default: '' },
  { key: 'social.xHandle', label: 'X handle', hint: 'Without the @. Used for Twitter card attribution.', type: 'string', group: 'social', order: 70, default: '' },

  // --- SEO -----------------------------------------------------------------
  {
    key: 'seo.titleTemplate',
    label: 'Title template',
    hint: 'Use %s where the page title should appear.',
    type: 'string',
    group: 'seo',
    order: 10,
    default: "%s | Human's Duty Association",
  },
  {
    key: 'seo.defaultOgImage',
    label: 'Default share image',
    hint: 'Leave empty to use the generated Open Graph image.',
    type: 'media',
    group: 'seo',
    order: 20,
    default: '',
  },
  {
    key: 'seo.keywords',
    label: 'Default keywords',
    type: 'text',
    group: 'seo',
    order: 30,
    default:
      'NGO Lebanon, Bint Jbeil NGO, free English courses Lebanon, free computer courses Bint Jbeil, vocational training south Lebanon, youth development Lebanon, community awareness Bint Jbeil, donate Lebanon',
  },
  {
    key: 'seo.organizationType',
    label: 'schema.org type',
    type: 'string',
    group: 'seo',
    order: 40,
    default: 'NGO',
  },
  { key: 'seo.googleVerification', label: 'Google Search Console token', type: 'string', group: 'seo', order: 50, default: '' },
  { key: 'seo.bingVerification', label: 'Bing Webmaster token', type: 'string', group: 'seo', order: 60, default: '' },

  // --- Donations -----------------------------------------------------------
  {
    key: 'donation.suggestedAmounts',
    label: 'Suggested amounts (USD)',
    type: 'json',
    group: 'donation',
    order: 10,
    default: [25, 50, 100, 250, 500, 1000],
  },
  {
    key: 'donation.impactStatements',
    label: 'What each amount buys',
    hint: 'Array of { amount, text: { en, ar, fr } }. Empty until real per-course costs are known — a figure invented here is a promise to a donor.',
    type: 'json',
    group: 'donation',
    order: 20,
    default: [],
  },
  {
    key: 'donation.bankDetails',
    label: 'Bank transfer details',
    hint: 'Account name, bank, IBAN and SWIFT. Nothing is published until this is filled in — the donate page hides the section while it is empty.',
    type: 'localizedText',
    group: 'donation',
    order: 30,
    default: { en: '', ar: '', fr: '' },
  },
  {
    key: 'donation.programAllocation',
    label: 'Expenditure breakdown (%)',
    hint: 'Array of { label: { en, ar, fr }, value }. Should total 100. Fill in from the actual accounts.',
    type: 'json',
    group: 'donation',
    order: 40,
    default: [],
  },

  // --- Appearance ----------------------------------------------------------
  { key: 'appearance.logo', label: 'Logo', type: 'media', group: 'appearance', order: 10, default: '' },
  { key: 'appearance.logoDark', label: 'Logo (dark background)', type: 'media', group: 'appearance', order: 20, default: '' },
  { key: 'appearance.favicon', label: 'Favicon', type: 'media', group: 'appearance', order: 30, default: '' },
  { key: 'appearance.brandColor', label: 'Primary brand colour', type: 'color', group: 'appearance', order: 40, default: '#0E3B2E' },
  { key: 'appearance.accentColor', label: 'Accent colour', type: 'color', group: 'appearance', order: 50, default: '#D4622A' },
  { key: 'appearance.showAnnouncementBar', label: 'Show announcement bar', type: 'boolean', group: 'appearance', order: 60, default: true },

  // --- Legal ---------------------------------------------------------------
  {
    key: 'legal.copyright',
    label: 'Copyright line',
    type: 'localized',
    group: 'legal',
    order: 10,
    default: {
      en: "© Human's Duty Association",
      ar: '© جمعية واجب الإنسان',
      fr: '© Association Devoir Humain',
    },
  },
  {
    key: 'legal.cookieNotice',
    label: 'Cookie notice',
    type: 'localizedText',
    group: 'legal',
    order: 20,
    default: {
      en: 'We use a single cookie to remember your language and theme. We do not run third-party trackers.',
      ar: 'نستخدم ملف تعريف ارتباط واحداً لتذكّر لغتك ومظهرك. لا نشغّل أدوات تتبّع خارجية.',
      fr: 'Nous utilisons un seul cookie pour mémoriser votre langue et votre thème. Aucun traceur tiers.',
    },
  },
]

const DEFAULTS: Record<string, unknown> = Object.fromEntries(
  SETTING_DEFINITIONS.map((definition) => [definition.key, definition.default]),
)

export type SettingsMap = Record<string, unknown>

function parseStored(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return raw
  }
}

/**
 * Loads all settings, merged over the defaults.
 *
 * Memoised per request. There are fewer than a hundred rows, so one query for
 * the whole table beats a query per key by a wide margin.
 */
export const getSettings = cache(async (): Promise<SettingsMap> => {
  try {
    const rows = await prisma.setting.findMany()
    const stored = Object.fromEntries(rows.map((row) => [row.key, parseStored(row.value)]))
    return { ...DEFAULTS, ...stored }
  } catch (error) {
    // A missing table (fresh checkout, migration pending) must not blank the site.
    console.error('[settings] falling back to defaults:', error)
    return { ...DEFAULTS }
  }
})

export async function getSetting<T = unknown>(key: string, fallback?: T): Promise<T> {
  const settings = await getSettings()
  const value = settings[key]
  return (value === undefined || value === null || value === '' ? fallback ?? DEFAULTS[key] : value) as T
}

/** Synchronous accessor for an already-loaded settings map. */
export function readSetting<T = unknown>(settings: SettingsMap, key: string, fallback?: T): T {
  const value = settings[key]
  if (value === undefined || value === null || value === '') {
    return (fallback ?? DEFAULTS[key]) as T
  }
  return value as T
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  const definition = SETTING_DEFINITIONS.find((entry) => entry.key === key)

  await prisma.setting.upsert({
    where: { key },
    create: {
      key,
      value: JSON.stringify(value),
      type: definition?.type ?? 'string',
      group: definition?.group ?? 'general',
      label: definition?.label ?? key,
      hint: definition?.hint ?? null,
      order: definition?.order ?? 0,
    },
    update: { value: JSON.stringify(value) },
  })
}

export async function setSettings(values: Record<string, unknown>): Promise<void> {
  await prisma.$transaction(
    Object.entries(values).map(([key, value]) => {
      const definition = SETTING_DEFINITIONS.find((entry) => entry.key === key)
      return prisma.setting.upsert({
        where: { key },
        create: {
          key,
          value: JSON.stringify(value),
          type: definition?.type ?? 'string',
          group: definition?.group ?? 'general',
          label: definition?.label ?? key,
          hint: definition?.hint ?? null,
          order: definition?.order ?? 0,
        },
        update: { value: JSON.stringify(value) },
      })
    }),
  )
}

/** Social links that are actually configured, ready to render. */
export function socialLinks(settings: SettingsMap): Array<{ key: string; label: string; url: string }> {
  const entries: Array<[string, string]> = [
    ['facebook', 'Facebook'],
    ['instagram', 'Instagram'],
    ['x', 'X'],
    ['linkedin', 'LinkedIn'],
    ['youtube', 'YouTube'],
    ['tiktok', 'TikTok'],
  ]

  return entries
    .map(([key, label]) => ({ key, label, url: String(settings[`social.${key}`] ?? '') }))
    .filter((entry) => entry.url.length > 0)
}

/** Seed helper — writes every default into the database. */
export function defaultSettingRows() {
  return SETTING_DEFINITIONS.map((definition) => ({
    key: definition.key,
    value: JSON.stringify(definition.default),
    type: definition.type,
    group: definition.group,
    label: definition.label,
    hint: definition.hint ?? null,
    order: definition.order,
  }))
}

export { loc }
