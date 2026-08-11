import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { EventRegistrationForm } from '@/components/forms/event-registration-form'
import { Icon } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { Badge, JsonLd, RichText } from '@/components/ui/primitives'
import { EVENT_KIND_OPTIONS, governorateByKey, labelFor } from '@/lib/constants'
import { getEventBySlug, getEventSlugs } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, LOCALES, type Locale } from '@/lib/i18n/config'
import { t, translatedLocales } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, eventJsonLd } from '@/lib/seo/structured-data'
import { formatCurrency, formatDateTime, isoDate } from '@/lib/utils'

export const revalidate = 300

export async function generateStaticParams() {
  const events = await getEventSlugs().catch(() => [])
  return LOCALES.flatMap((locale) => events.map((event) => ({ locale, slug: event.slug })))
}

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) return {}

  const event = await getEventBySlug(slug)
  if (!event) return {}

  return buildMetadata({
    title: event.metaTitle || t(event.title, raw),
    description: event.metaDescription || t(event.summary, raw),
    path: `/events/${event.slug}`,
    locale: raw,
    image: event.cover?.url,
    noindex: event.noindex,
    availableLocales: translatedLocales(event.title, event.summary),
  })
}

export default async function EventPage({ params }: Props) {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  const event = await getEventBySlug(slug)
  if (!event) notFound()

  const governorate = governorateByKey(event.governorate)
  const isPast = event.startAt < new Date()
  const registrationOpen = event.registrationOpen && !isPast
  const seatsLeft =
    event.capacity != null ? Math.max(0, event.capacity - event._count.registrations) : null

  const venue = event.venueName ? t(event.venueName, locale) : null
  const address = event.address ? t(event.address, locale) : null

  return (
    <>
      <PageHero
        eyebrow={labelFor(EVENT_KIND_OPTIONS, event.kind)}
        title={t(event.title, locale)}
        lead={t(event.summary, locale)}
        locale={locale}
        image={event.cover}
        breadcrumbs={[
          { name: dict.events.title, path: '/events' },
          { name: t(event.title, locale) },
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <Badge tone={isPast ? 'neutral' : 'success'}>
            {isPast ? dict.events.past : dict.events.upcoming}
          </Badge>
          <Badge>{event.isOnline ? dict.events.online : dict.events.inPerson}</Badge>
          {event.price ? (
            <Badge>{formatCurrency(event.price, event.currency, locale)}</Badge>
          ) : (
            <Badge>{dict.events.free}</Badge>
          )}
        </div>
      </PageHero>

      <JsonLd
        data={[
          eventJsonLd({
            name: t(event.title, locale),
            description: t(event.summary, locale),
            path: `/events/${event.slug}`,
            locale,
            startAt: event.startAt,
            endAt: event.endAt,
            isOnline: event.isOnline,
            onlineUrl: event.onlineUrl,
            venueName: venue ?? undefined,
            address: address ?? undefined,
            latitude: event.latitude,
            longitude: event.longitude,
            image: event.cover?.url,
            price: event.price,
            currency: event.currency,
            registrationUrl: event.registrationUrl,
            capacity: event.capacity,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.events.title, path: '/events' },
              { name: t(event.title, locale), path: `/events/${event.slug}` },
            ],
            locale,
          ),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        <div className="grid gap-16 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
          <div>
            <RichText html={t(event.body, locale)} />
          </div>

          <aside className="space-y-8">
            <div className="rounded-3xl border border-line bg-surface-sunken p-8">
              <dl className="space-y-6">
                <div className="flex gap-4">
                  <Icon name="calendar" size={20} className="mt-0.5 shrink-0 text-cedar-700 dark:text-cedar-300" />
                  <div>
                    <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                      {dict.events.startsAt}
                    </dt>
                    <dd className="mt-1 text-content">
                      <time dateTime={isoDate(event.startAt)}>
                        {formatDateTime(event.startAt, locale)}
                      </time>
                    </dd>
                  </div>
                </div>

                {event.endAt ? (
                  <div className="flex gap-4">
                    <Icon name="clock" size={20} className="mt-0.5 shrink-0 text-cedar-700 dark:text-cedar-300" />
                    <div>
                      <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                        {dict.events.endsAt}
                      </dt>
                      <dd className="mt-1 text-content">
                        <time dateTime={isoDate(event.endAt)}>
                          {formatDateTime(event.endAt, locale)}
                        </time>
                      </dd>
                    </div>
                  </div>
                ) : null}

                <div className="flex gap-4">
                  <Icon
                    name={event.isOnline ? 'globe' : 'pin'}
                    size={20}
                    className="mt-0.5 shrink-0 text-cedar-700 dark:text-cedar-300"
                  />
                  <div>
                    <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                      {dict.events.venue}
                    </dt>
                    <dd className="mt-1 whitespace-pre-line text-content">
                      {event.isOnline
                        ? dict.events.online
                        : [venue, address, governorate ? t(governorate.name, locale) : null]
                            .filter(Boolean)
                            .join('\n')}
                    </dd>
                  </div>
                </div>

                {seatsLeft !== null ? (
                  <div className="flex gap-4">
                    <Icon name="users" size={20} className="mt-0.5 shrink-0 text-cedar-700 dark:text-cedar-300" />
                    <div>
                      <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                        {dict.events.capacity}
                      </dt>
                      <dd className="mt-1 text-content">
                        {seatsLeft} {dict.events.placesLeft}
                      </dd>
                    </div>
                  </div>
                ) : null}
              </dl>
            </div>

            {registrationOpen ? (
              event.registrationUrl ? (
                <a
                  href={event.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-accent w-full"
                >
                  {dict.events.registerCta}
                  <Icon name="external" size={16} />
                </a>
              ) : (
                <div className="rounded-3xl border border-line p-8">
                  <h2 className="mb-6 font-display text-xl text-content">{dict.events.registerCta}</h2>
                  <EventRegistrationForm eventId={event.id} locale={locale} />
                </div>
              )
            ) : (
              <p className="rounded-3xl border border-dashed border-line p-8 text-center text-content-subtle">
                {dict.events.registrationClosed}
              </p>
            )}
          </aside>
        </div>
      </section>
    </>
  )
}
