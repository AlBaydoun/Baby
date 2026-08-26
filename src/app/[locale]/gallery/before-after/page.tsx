import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BeforeAfterSlider } from '@/components/before-after'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getBeforeAfters } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, collectionPageJsonLd } from '@/lib/seo/structured-data'
import { formatDate } from '@/lib/utils'

export const revalidate = 600

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const dict = getDictionary(raw)

  return buildMetadata({
    title: dict.media.beforeAfterTitle,
    description: dict.media.beforeAfterLead,
    path: '/gallery/before-after',
    locale: raw,
  })
}

/**
 * Before/after comparisons.
 *
 * Each pair gets the full width of the column. Putting two of these side by
 * side would halve the size of the thing the page exists to show.
 */
export default async function BeforeAfterPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const comparisons = await getBeforeAfters()

  return (
    <>
      <PageHero
        eyebrow={dict.gallery.title}
        title={dict.media.beforeAfterTitle}
        lead={dict.media.beforeAfterLead}
        locale={locale}
        breadcrumbs={[
          { name: dict.gallery.title, path: '/gallery' },
          { name: dict.media.beforeAfterTitle },
        ]}
      />

      <JsonLd
        data={[
          collectionPageJsonLd({
            name: dict.media.beforeAfterTitle,
            description: dict.media.beforeAfterLead,
            path: '/gallery/before-after',
            locale,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.gallery.title, path: '/gallery' },
              { name: dict.media.beforeAfterTitle, path: '/gallery/before-after' },
            ],
            locale,
          ),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        {comparisons.length === 0 ? (
          <EmptyState icon="image" title={dict.media.noBeforeAfter} />
        ) : (
          <div className="mx-auto max-w-4xl space-y-20 lg:space-y-28">
            {comparisons.map((entry, index) => {
              const before = entry.before
              const after = entry.after
              if (!before || !after) return null

              const meta = [
                entry.location ? t(entry.location, locale) : null,
                entry.beforeDate && entry.afterDate
                  ? `${formatDate(entry.beforeDate, locale, { year: 'numeric', month: 'long' })} → ${formatDate(
                      entry.afterDate,
                      locale,
                      { year: 'numeric', month: 'long' },
                    )}`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')

              return (
                <Reveal key={entry.id} delay={index === 0 ? 0 : 80}>
                  <article>
                    <header className="mb-6">
                      <h2 className="font-display text-title text-content">
                        {t(entry.title, locale)}
                      </h2>
                      {meta ? (
                        <p className="mt-2 text-sm text-content-subtle">{meta}</p>
                      ) : null}
                    </header>

                    <BeforeAfterSlider
                      locale={locale}
                      beforeLabel={
                        entry.beforeLabel ? t(entry.beforeLabel, locale) : dict.media.before
                      }
                      afterLabel={entry.afterLabel ? t(entry.afterLabel, locale) : dict.media.after}
                      before={{
                        url: before.url,
                        alt: t(before.alt, locale) || `${t(entry.title, locale)} — ${dict.media.before}`,
                        blurDataUrl: before.blurDataUrl,
                      }}
                      after={{
                        url: after.url,
                        alt: t(after.alt, locale) || `${t(entry.title, locale)} — ${dict.media.after}`,
                        blurDataUrl: after.blurDataUrl,
                      }}
                    />

                    {entry.description ? (
                      <p className="mt-6 text-lg leading-relaxed text-content-muted">
                        {t(entry.description, locale)}
                      </p>
                    ) : null}

                    {entry.project ? (
                      <p className="mt-4">
                        <SmartLink
                          to={`/projects/${entry.project.slug}`}
                          locale={locale}
                          className="text-sm font-semibold text-cedar-800 hover:text-ember-600 dark:text-cedar-200"
                        >
                          {t(entry.project.title, locale)} →
                        </SmartLink>
                      </p>
                    ) : null}
                  </article>
                </Reveal>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}
