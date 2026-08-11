import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { AnnouncementBar } from '@/components/layout/announcement-bar'
import { BackToTop } from '@/components/layout/back-to-top'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteHeader } from '@/components/layout/site-header'
import { JsonLd } from '@/components/ui/primitives'
import { getActiveAnnouncement } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, LOCALES, LOCALE_META, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo/structured-data'
import { getSettings, readSetting } from '@/lib/settings'
import { absoluteUrl } from '@/lib/utils'

/** Pre-renders the three locale shells at build time. */
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}

  const settings = await getSettings()
  const siteName = t(readSetting(settings, 'site.name'), raw)

  return {
    title: {
      default: `${siteName} — ${t(readSetting(settings, 'site.tagline'), raw)}`,
      template: readSetting<string>(settings, 'seo.titleTemplate', `%s | ${siteName}`),
    },
    description: t(readSetting(settings, 'site.description'), raw),
    alternates: {
      canonical: absoluteUrl('/', raw),
      languages: {
        ...Object.fromEntries(
          LOCALES.map((entry) => [LOCALE_META[entry].tag, absoluteUrl('/', entry)]),
        ),
        'x-default': absoluteUrl('/', 'en'),
      },
    },
  }
}

/**
 * Locale shell.
 *
 * Owns `lang`/`dir`, the header and footer, and the two site-wide JSON-LD
 * entities (`Organization` and `WebSite`). Because every article, event and job
 * posting references those by `@id`, they must be present on every page — which
 * is exactly what a layout is for.
 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const meta = LOCALE_META[locale]

  const [settings, announcement] = await Promise.all([getSettings(), getActiveAnnouncement()])

  const showAnnouncement =
    announcement && readSetting<boolean>(settings, 'appearance.showAnnouncementBar', true)

  return (
    // `lang` and `dir` belong on a real element inside the tree: the root <html>
    // is shared with the admin, which is always LTR English.
    <div lang={meta.tag} dir={meta.dir} className="flex min-h-dvh flex-col">
      <JsonLd data={[organizationJsonLd(settings, locale), websiteJsonLd(settings, locale)]} />

      {showAnnouncement ? (
        <AnnouncementBar
          id={announcement.id}
          message={t(announcement.message, locale)}
          linkLabel={announcement.linkLabel ? t(announcement.linkLabel, locale) : undefined}
          url={announcement.href}
          level={announcement.level}
          dismissible={announcement.dismissible}
          locale={locale}
          dismissLabel={dict.a11y.dismissAnnouncement}
        />
      ) : null}

      <SiteHeader locale={locale} />

      <main id="main" className="flex-1">
        {children}
      </main>

      <SiteFooter locale={locale} />
      <BackToTop label={dict.nav.backToTop} />
    </div>
  )
}
