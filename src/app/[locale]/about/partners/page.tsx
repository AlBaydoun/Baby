import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { SmartImage } from '@/components/ui/smart-image'
import { PARTNER_KIND_OPTIONS } from '@/lib/constants'
import { getPartners } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'
import { truncate } from '@/lib/utils'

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
    title: dict.about.partnersTitle,
    description: dict.about.partnersLead,
    path: '/about/partners',
    locale: raw,
  })
}

export default async function PartnersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const partners = await getPartners()

  const groups = PARTNER_KIND_OPTIONS.map((kind) => ({
    key: kind.value,
    label: kind.label,
    partners: partners.filter((partner) => partner.kind === kind.value),
  })).filter((group) => group.partners.length > 0)

  return (
    <>
      <PageHero
        eyebrow={dict.nav.about}
        title={dict.about.partnersTitle}
        lead={dict.about.partnersLead}
        locale={locale}
        breadcrumbs={[
          { name: dict.about.title, path: '/about' },
          { name: dict.about.partnersTitle },
        ]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.about.title, path: '/about' },
            { name: dict.about.partnersTitle, path: '/about/partners' },
          ],
          locale,
        )}
      />

      <section className="container-page space-y-16 py-16 lg:space-y-24 lg:py-24">
        {groups.length === 0 ? (
          <EmptyState icon="handshake" title={dict.common.noResults} />
        ) : (
          groups.map((group) => (
            <div key={group.key}>
              <h2 className="font-display text-title text-content">{group.label}</h2>

              <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.partners.map((partner, index) => (
                  <Reveal key={partner.id} delay={(index % 3) * 70} as="li">
                    <div className="flex h-full flex-col rounded-3xl border border-line bg-surface-raised p-6 transition-all hover:border-line-strong hover:shadow-soft">
                      <div className="relative h-12 w-32">
                        {partner.logo ? (
                          <SmartImage
                            media={partner.logo}
                            locale={locale}
                            alt={partner.name}
                            sizes="128px"
                            fallbackIcon={false}
                            className="!object-contain !object-left rtl:!object-right"
                          />
                        ) : (
                          <span className="font-display text-xl text-content">{partner.name}</span>
                        )}
                      </div>

                      {partner.logo ? (
                        <p className="mt-5 font-semibold text-content">{partner.name}</p>
                      ) : null}

                      {partner.description ? (
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-content-muted">
                          {truncate(t(partner.description, locale), 160)}
                        </p>
                      ) : null}

                      {partner.url ? (
                        <a
                          href={partner.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-cedar-800 hover:text-ember-600 dark:text-cedar-200"
                        >
                          {new URL(partner.url).hostname.replace(/^www\./, '')}
                          <span aria-hidden>↗</span>
                        </a>
                      ) : null}
                    </div>
                  </Reveal>
                ))}
              </ul>
            </div>
          ))
        )}

        <div className="rounded-3xl bg-cedar-950 p-10 text-center text-sand-100 lg:p-16">
          <h2 className="font-display text-3xl text-sand-50 md:text-4xl">
            {dict.getInvolved.partnerTitle}
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-sand-300">
            {dict.home.partnerCardBody}
          </p>
          <SmartLink to="/get-involved/partner" locale={locale} className="btn-accent mt-8">
            {dict.nav.partnerWithUs}
          </SmartLink>
        </div>
      </section>
    </>
  )
}
