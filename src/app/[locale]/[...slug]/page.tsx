import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'

import { PageHero } from '@/components/sections/page-hero'
import { JsonLd, RichText } from '@/components/ui/primitives'
import { getPageBySlug, getPageSlugs } from '@/lib/content/queries'
import { prisma } from '@/lib/db'
import { getDictionary } from '@/lib/i18n'
import { isLocale, LOCALES, type Locale } from '@/lib/i18n/config'
import { t, translatedLocales } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'
import { cn, formatDate, href, isExternalUrl } from '@/lib/utils'

export const revalidate = 600

/**
 * Catch-all route for CMS pages and legacy URLs.
 *
 * Any locale-prefixed path that no other route claims lands here. It is checked
 * against the `Page` table first, then the `Redirect` table — which is what
 * makes it safe for editors to rename a page without breaking links people have
 * already shared or search engines have already indexed.
 */

export async function generateStaticParams() {
  const pages = await getPageSlugs().catch(() => [])
  return LOCALES.flatMap((locale) =>
    pages.map((page) => ({ locale, slug: page.slug.split('/') })),
  )
}

type Props = { params: Promise<{ locale: string; slug: string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) return {}

  const path = slug.join('/')
  const page = await getPageBySlug(path)
  if (!page) return {}

  return buildMetadata({
    title: t(page.metaTitle, raw) || t(page.title, raw),
    description: t(page.metaDescription, raw) || t(page.lead, raw),
    path: `/${page.slug}`,
    locale: raw,
    image: page.cover?.url,
    noindex: page.noindex,
    availableLocales: translatedLocales(page.title, page.body),
  })
}

export default async function CmsPage({ params }: Props) {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const path = slug.join('/')

  const page = await getPageBySlug(path)

  if (!page) {
    await followRedirect(`/${path}`, locale)
    notFound()
  }

  const isLegal = page.template === 'legal'

  return (
    <>
      <PageHero
        title={t(page.title, locale)}
        lead={page.lead ? t(page.lead, locale) : undefined}
        locale={locale}
        image={page.template === 'landing' ? page.cover : undefined}
        breadcrumbs={[{ name: t(page.title, locale) }]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: t(page.title, locale), path: `/${page.slug}` },
          ],
          locale,
        )}
      />

      <section className={cn('container-page py-16 lg:py-24')}>
        <div className={cn(page.template === 'wide' ? 'max-w-none' : 'mx-auto max-w-[72ch]')}>
          <RichText html={t(page.body, locale)} />

          {isLegal ? (
            <p className="mt-14 border-t border-line pt-6 text-sm text-content-subtle">
              {dict.common.updated}: {formatDate(page.updatedAt, locale)}
            </p>
          ) : null}
        </div>
      </section>
    </>
  )
}

/**
 * Looks the path up in the redirect table and, if found, issues the redirect.
 *
 * The hit counter tells editors which legacy URLs still receive traffic, so
 * they know which redirects are safe to retire.
 */
async function followRedirect(source: string, locale: Locale): Promise<void> {
  const record = await prisma.redirect
    .findFirst({ where: { OR: [{ source }, { source: `${source}/` }] } })
    .catch(() => null)

  if (!record) return

  void prisma.redirect
    .update({ where: { id: record.id }, data: { hits: { increment: 1 } } })
    .catch(() => undefined)

  const destination = isExternalUrl(record.destination)
    ? record.destination
    : href(record.destination, locale)

  if (record.permanent) permanentRedirect(destination)
  redirect(destination)
}
