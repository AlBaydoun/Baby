import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { JobCard } from '@/components/cards'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getOpenJobs } from '@/lib/content/queries'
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
    title: dict.careers.title,
    description: dict.careers.lead,
    path: '/get-involved/careers',
    locale: raw,
  })
}

export default async function CareersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const jobs = await getOpenJobs()

  return (
    <>
      <PageHero
        eyebrow={dict.nav.getInvolved}
        title={dict.careers.title}
        lead={dict.careers.lead}
        locale={locale}
        breadcrumbs={[
          { name: dict.getInvolved.title, path: '/get-involved' },
          { name: dict.careers.title },
        ]}
      />

      <JsonLd
        data={[
          collectionPageJsonLd({
            name: dict.careers.title,
            description: dict.careers.lead,
            path: '/get-involved/careers',
            locale,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.getInvolved.title, path: '/get-involved' },
              { name: dict.careers.title, path: '/get-involved/careers' },
            ],
            locale,
          ),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        <h2 className="font-display text-title text-content">{dict.careers.openPositions}</h2>

        {jobs.length === 0 ? (
          <div className="mt-8">
            <EmptyState icon="briefcase" title={dict.careers.noPositions} />
          </div>
        ) : (
          <div className="mt-10 space-y-4">
            {jobs.map((job, index) => (
              <Reveal key={job.id} delay={index * 70}>
                <JobCard
                  locale={locale}
                  job={{
                    slug: job.slug,
                    title: t(job.title, locale),
                    department: job.department,
                    employment: job.employment,
                    workMode: job.workMode,
                    location: t(job.location, locale),
                    deadline: job.deadline,
                  }}
                />
              </Reveal>
            ))}
          </div>
        )}

        <p className="mt-14 max-w-3xl rounded-3xl border border-line bg-surface-sunken p-8 text-sm leading-relaxed text-content-muted">
          {dict.careers.equalOpportunity}
        </p>
      </section>
    </>
  )
}
