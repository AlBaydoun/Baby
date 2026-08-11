import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Icon, type IconName } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { JsonLd, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getOpenJobs } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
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
    title: dict.getInvolved.title,
    description: dict.getInvolved.lead,
    path: '/get-involved',
    locale: raw,
  })
}

export default async function GetInvolvedPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const jobs = await getOpenJobs()

  const routes: Array<{
    icon: IconName
    title: string
    body: string
    path: string
    cta: string
    note?: string
  }> = [
    {
      icon: 'gift',
      title: dict.getInvolved.donateTitle,
      body: dict.home.donateCardBody,
      path: '/donate',
      cta: dict.nav.donate,
    },
    {
      icon: 'heart',
      title: dict.getInvolved.volunteerTitle,
      body: dict.home.volunteerCardBody,
      path: '/get-involved/volunteer',
      cta: dict.nav.volunteer,
    },
    {
      icon: 'briefcase',
      title: dict.getInvolved.careersTitle,
      body: dict.careers.lead,
      path: '/get-involved/careers',
      cta: dict.careers.openPositions,
      note: jobs.length > 0 ? `${jobs.length}` : undefined,
    },
    {
      icon: 'handshake',
      title: dict.getInvolved.partnerTitle,
      body: dict.home.partnerCardBody,
      path: '/get-involved/partner',
      cta: dict.nav.partnerWithUs,
    },
  ]

  return (
    <>
      <PageHero
        eyebrow={dict.nav.getInvolved}
        title={dict.getInvolved.title}
        lead={dict.getInvolved.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.getInvolved.title }]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.getInvolved.title, path: '/get-involved' },
          ],
          locale,
        )}
      />

      <section className="container-page py-16 lg:py-24">
        <div className="grid gap-6 md:grid-cols-2">
          {routes.map((route, index) => (
            <Reveal key={route.path} delay={(index % 2) * 100}>
              <SmartLink
                to={route.path}
                locale={locale}
                className="group relative flex h-full flex-col rounded-3xl border border-line bg-surface-raised p-8 transition-all duration-300 hover:-translate-y-1 hover:border-line-strong hover:shadow-lift lg:p-10"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cedar-50 text-cedar-800 dark:bg-cedar-900/50 dark:text-cedar-200">
                    <Icon name={route.icon} size={26} />
                  </span>
                  {route.note ? (
                    <span className="rounded-full bg-ember-500 px-3 py-1 text-2xs font-bold text-white">
                      {route.note}
                    </span>
                  ) : null}
                </div>

                <h2 className="mt-8 font-display text-2xl text-content">{route.title}</h2>
                <p className="mt-3 flex-1 leading-relaxed text-content-muted">{route.body}</p>

                <span className="mt-8 flex items-center gap-2 text-sm font-semibold text-cedar-800 dark:text-cedar-200">
                  {route.cta}
                  <Icon
                    name="arrowRight"
                    size={15}
                    className="transition-transform duration-200 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                  />
                </span>
              </SmartLink>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  )
}
