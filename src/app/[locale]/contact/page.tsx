import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContactForm } from '@/components/forms/contact-form'
import { Icon } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { JsonLd } from '@/components/ui/primitives'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'
import { getSettings, readSetting } from '@/lib/settings'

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
    title: dict.contact.title,
    description: dict.contact.lead,
    path: '/contact',
    locale: raw,
  })
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const settings = await getSettings()

  const email = readSetting<string>(settings, 'contact.email', '')
  const pressEmail = readSetting<string>(settings, 'contact.pressEmail', '')
  const phone = readSetting<string>(settings, 'contact.phone', '')
  const whatsapp = readSetting<string>(settings, 'contact.whatsapp', '')
  const emergency = readSetting<string>(settings, 'contact.emergencyPhone', '')
  const address = t(readSetting(settings, 'contact.address'), locale)
  const hours = t(readSetting(settings, 'contact.hours'), locale)
  const latitude = readSetting<number>(settings, 'contact.mapLatitude', 33.1206)
  const longitude = readSetting<number>(settings, 'contact.mapLongitude', 35.4306)

  // OpenStreetMap rather than a commercial provider: no API key, no tracking
  // cookie, and the embed host is already on the CSP allow-list.
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${longitude - 0.01}%2C${
    latitude - 0.006
  }%2C${longitude + 0.01}%2C${latitude + 0.006}&layer=mapnik&marker=${latitude}%2C${longitude}`

  return (
    <>
      <PageHero
        eyebrow={dict.nav.contact}
        title={dict.contact.title}
        lead={dict.contact.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.contact.title }]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.contact.title, path: '/contact' },
          ],
          locale,
        )}
      />

      <section className="container-page py-16 lg:py-24">
        <div className="grid gap-16 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
          <div className="rounded-3xl border border-line bg-surface-raised p-8 lg:p-12">
            <h2 className="font-display text-title text-content">{dict.contact.formTitle}</h2>
            <div className="mt-8">
              <ContactForm locale={locale} />
            </div>
          </div>

          <aside className="space-y-8">
            <div className="rounded-3xl border border-line bg-surface-sunken p-8">
              <h2 className="font-display text-xl text-content">{dict.contact.officesTitle}</h2>

              <dl className="mt-6 space-y-6 text-sm">
                <div className="flex gap-4">
                  <Icon name="pin" size={19} className="mt-0.5 shrink-0 text-cedar-700 dark:text-cedar-300" />
                  <div>
                    <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                      {dict.contact.headOffice}
                    </dt>
                    <dd className="mt-1.5 whitespace-pre-line leading-relaxed text-content">
                      {address}
                    </dd>
                  </div>
                </div>

                {phone ? (
                  <div className="flex gap-4">
                    <Icon name="phone" size={19} className="mt-0.5 shrink-0 text-cedar-700 dark:text-cedar-300" />
                    <div>
                      <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                        {dict.forms.phone}
                      </dt>
                      <dd className="mt-1.5 space-y-1">
                        <a href={`tel:${phone.replace(/\s/g, '')}`} className="block text-content hover:text-cedar-700" dir="ltr">
                          {phone}
                        </a>
                        {whatsapp ? (
                          <a
                            href={`https://wa.me/${whatsapp.replace(/[^\d]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-content-muted hover:text-cedar-700"
                            dir="ltr"
                          >
                            {whatsapp} · WhatsApp
                          </a>
                        ) : null}
                      </dd>
                    </div>
                  </div>
                ) : null}

                <div className="flex gap-4">
                  <Icon name="mail" size={19} className="mt-0.5 shrink-0 text-cedar-700 dark:text-cedar-300" />
                  <div>
                    <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                      {dict.forms.email}
                    </dt>
                    <dd className="mt-1.5 space-y-1">
                      <a href={`mailto:${email}`} className="block text-content hover:text-cedar-700">
                        {email}
                      </a>
                      {pressEmail ? (
                        <a
                          href={`mailto:${pressEmail}`}
                          className="block text-content-muted hover:text-cedar-700"
                        >
                          {pressEmail} · {dict.news.pressContact}
                        </a>
                      ) : null}
                    </dd>
                  </div>
                </div>

                {hours ? (
                  <div className="flex gap-4">
                    <Icon name="clock" size={19} className="mt-0.5 shrink-0 text-cedar-700 dark:text-cedar-300" />
                    <div>
                      <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                        {dict.contact.hoursTitle}
                      </dt>
                      <dd className="mt-1.5 whitespace-pre-line leading-relaxed text-content">
                        {hours}
                      </dd>
                    </div>
                  </div>
                ) : null}
              </dl>
            </div>

            {emergency ? (
              <div className="rounded-3xl border-2 border-ember-300 bg-ember-50 p-8 dark:border-ember-800 dark:bg-ember-900/20">
                <h2 className="flex items-center gap-2 font-display text-xl text-content">
                  <Icon name="alert" size={20} className="text-ember-600" />
                  {dict.contact.emergencyTitle}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-content-muted">
                  {dict.contact.emergencyLead}
                </p>
                <a
                  href={`tel:${emergency.replace(/\s/g, '')}`}
                  className="btn-accent mt-6 w-full"
                  dir="ltr"
                >
                  <Icon name="phone" size={16} />
                  {emergency}
                </a>
              </div>
            ) : null}
          </aside>
        </div>
      </section>

      {/* Map */}
      <section className="border-t border-line">
        <h2 className="sr-only">{dict.contact.mapTitle}</h2>
        <iframe
          src={mapSrc}
          title={dict.contact.mapTitle}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-[420px] w-full border-0 grayscale-[35%] dark:opacity-80 dark:invert-[0.9] dark:hue-rotate-180"
        />
      </section>
    </>
  )
}
