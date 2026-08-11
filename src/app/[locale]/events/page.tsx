import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { EventCard } from '@/components/cards'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getPastEvents, getUpcomingEvents } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, collectionPageJsonLd } from '@/lib/seo/structured-data'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const dict = getDictionary(raw)

  return buildMetadata({
    title: dict.events.title,
    description: dict.events.lead,
    path: '/events',
    locale: raw,
  })
}

export default async function EventsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  const [upcoming, past] = await Promise.all([getUpcomingEvents(12), getPastEvents(6)])

  // Upcoming events carry a registration count that past ones do not, so the
  // shared mapper takes only the fields the card actually renders.
  const toCardProps = (event: {
    slug: string
    title: string
    summary: string
    startAt: Date
    isOnline: boolean
    venueName: string | null
    cover: (typeof upcoming)[number]['cover']
  }) => ({
    slug: event.slug,
    title: t(event.title, locale),
    summary: t(event.summary, locale),
    startAt: event.startAt,
    isOnline: event.isOnline,
    venueName: event.venueName ? t(event.venueName, locale) : null,
    cover: event.cover,
  })

  return (
    <>
      <PageHero
        eyebrow={dict.nav.media}
        title={dict.events.title}
        lead={dict.events.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.events.title }]}
      />

      <JsonLd
        data={[
          collectionPageJsonLd({
            name: dict.events.title,
            description: dict.events.lead,
            path: '/events',
            locale,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.events.title, path: '/events' },
            ],
            locale,
          ),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        <h2 className="font-display text-title text-content">{dict.events.upcoming}</h2>

        {upcoming.length === 0 ? (
          <div className="mt-8">
            <EmptyState icon="calendar" title={dict.events.noEvents} />
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((event, index) => (
              <Reveal key={event.id} delay={(index % 3) * 90}>
                <EventCard locale={locale} event={toCardProps(event)} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {past.length > 0 ? (
        <section className="border-t border-line bg-surface-sunken py-16 lg:py-24">
          <div className="container-page">
            <h2 className="font-display text-title text-content">{dict.events.past}</h2>
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {past.map((event, index) => (
                <Reveal key={event.id} delay={(index % 2) * 80}>
                  <EventCard compact locale={locale} event={toCardProps(event)} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  )
}
