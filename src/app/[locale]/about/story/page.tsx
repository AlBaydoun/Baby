import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { SmartImage } from '@/components/ui/smart-image'
import { getMilestones } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'

export const revalidate = 900

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const dict = getDictionary(raw)

  return buildMetadata({
    title: dict.about.historyTitle,
    description: dict.about.historyLead,
    path: '/about/story',
    locale: raw,
  })
}

export default async function StoryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const milestones = await getMilestones()

  return (
    <>
      <PageHero
        eyebrow={dict.nav.about}
        title={dict.about.historyTitle}
        lead={dict.about.historyLead}
        locale={locale}
        breadcrumbs={[
          { name: dict.about.title, path: '/about' },
          { name: dict.about.historyTitle },
        ]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.about.title, path: '/about' },
            { name: dict.about.historyTitle, path: '/about/story' },
          ],
          locale,
        )}
      />

      <section className="container-page py-16 lg:py-24">
        {milestones.length === 0 ? (
          <EmptyState icon="flag" title={dict.common.noResults} />
        ) : (
          // A single continuous rule with year markers reads as one narrative,
          // where a stack of separate cards would read as unrelated events.
          <ol className="relative mx-auto max-w-3xl border-s-2 border-line ps-8 sm:ps-12">
            {milestones.map((milestone, index) => (
              <Reveal key={milestone.id} delay={(index % 4) * 80} as="li">
                <div className="relative pb-16 last:pb-0">
                  <span
                    className="absolute -start-[2.4rem] top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-4 border-surface bg-ember-500 sm:-start-[3.4rem]"
                    aria-hidden
                  />

                  <p className="font-display text-4xl leading-none text-content">{milestone.year}</p>

                  <h2 className="mt-4 font-display text-2xl text-content">
                    {t(milestone.title, locale)}
                  </h2>

                  <p className="mt-3 leading-relaxed text-content-muted">
                    {t(milestone.description, locale)}
                  </p>

                  {milestone.image ? (
                    <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl bg-surface-sunken">
                      <SmartImage
                        media={milestone.image}
                        locale={locale}
                        alt=""
                        sizes="(max-width: 768px) 100vw, 60vw"
                      />
                    </div>
                  ) : null}
                </div>
              </Reveal>
            ))}
          </ol>
        )}
      </section>
    </>
  )
}
