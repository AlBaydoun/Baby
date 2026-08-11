import { getNavigation } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { getSettings, readSetting } from '@/lib/settings'

import { HeaderClient, type NavNode } from './header-client'

/**
 * Server half of the header: resolves navigation and branding, then hands
 * plain strings to the interactive client component. Localised JSON never
 * crosses into the client bundle this way, and the dictionary is not shipped
 * twice.
 */
export async function SiteHeader({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale)

  const [headerItems, utilityItems, settings] = await Promise.all([
    getNavigation('HEADER'),
    getNavigation('TOPBAR'),
    getSettings(),
  ])

  const toNode = (item: {
    id: string
    label: string
    href: string
    description?: string | null
    highlight?: boolean
    newTab?: boolean
    children?: Array<{
      id: string
      label: string
      href: string
      description?: string | null
      newTab?: boolean
    }>
  }): NavNode => ({
    id: item.id,
    label: t(item.label, locale),
    href: item.href,
    description: item.description ? t(item.description, locale) : undefined,
    highlight: item.highlight,
    newTab: item.newTab,
    children: (item.children ?? []).map((child) => ({
      id: child.id,
      label: t(child.label, locale),
      href: child.href,
      description: child.description ? t(child.description, locale) : undefined,
      newTab: child.newTab,
      children: [],
    })),
  })

  // A database with no navigation rows still needs a usable header — on a fresh
  // install, before anyone has opened the admin, this is what visitors see.
  const nav: NavNode[] =
    headerItems.length > 0 ? headerItems.map(toNode) : fallbackNavigation(locale)

  return (
    <HeaderClient
      locale={locale}
      dict={dict}
      nav={nav}
      utility={utilityItems.map(toNode)}
      siteName={t(readSetting(settings, 'site.name'), locale)}
      shortName={readSetting<string>(settings, 'site.shortName', 'HDA')}
      logoUrl={readSetting<string>(settings, 'appearance.logo', '') || null}
    />
  )
}

function fallbackNavigation(locale: Locale): NavNode[] {
  const dict = getDictionary(locale)

  const node = (id: string, label: string, path: string, children: NavNode[] = []): NavNode => ({
    id,
    label,
    href: path,
    children,
  })

  return [
    node('about', dict.nav.about, '/about', [
      node('about-who', dict.nav.whoWeAre, '/about'),
      node('about-story', dict.nav.story, '/about/story'),
      node('about-team', dict.nav.team, '/about/team'),
      node('about-governance', dict.nav.governance, '/about/governance'),
      node('about-partners', dict.nav.partners, '/about/partners'),
    ]),
    node('programs', dict.nav.programs, '/programs', [
      node('programs-all', dict.nav.allPrograms, '/programs'),
      node('projects', dict.nav.projects, '/projects'),
      node('impact', dict.nav.impact, '/impact'),
      node('reports', dict.nav.reports, '/reports'),
    ]),
    node('media', dict.nav.media, '/news', [
      node('news', dict.nav.news, '/news'),
      node('stories', dict.nav.stories, '/stories'),
      node('events', dict.nav.events, '/events'),
      node('gallery', dict.nav.gallery, '/gallery'),
    ]),
    node('involved', dict.nav.getInvolved, '/get-involved', [
      node('volunteer', dict.nav.volunteer, '/get-involved/volunteer'),
      node('careers', dict.nav.careers, '/get-involved/careers'),
      node('partner', dict.nav.partnerWithUs, '/get-involved/partner'),
    ]),
    node('contact', dict.nav.contact, '/contact'),
  ]
}
