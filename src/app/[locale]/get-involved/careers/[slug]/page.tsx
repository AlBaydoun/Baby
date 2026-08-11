import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { JobApplicationForm } from '@/components/forms/job-application-form'
import { Icon } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { Badge, JsonLd, RichText } from '@/components/ui/primitives'
import {
  EMPLOYMENT_TYPE_OPTIONS,
  labelFor,
  WORK_MODE_OPTIONS,
  type EmploymentType,
} from '@/lib/constants'
import { getJobBySlug, getJobSlugs } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, LOCALES, type Locale } from '@/lib/i18n/config'
import { t, translatedLocales } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, jobPostingJsonLd } from '@/lib/seo/structured-data'
import { getSettings } from '@/lib/settings'
import { formatCurrency, formatDate, stripHtml } from '@/lib/utils'

export const revalidate = 300

export async function generateStaticParams() {
  const jobs = await getJobSlugs().catch(() => [])
  return LOCALES.flatMap((locale) => jobs.map((job) => ({ locale, slug: job.slug })))
}

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) return {}

  const job = await getJobBySlug(slug)
  if (!job) return {}

  return buildMetadata({
    title: job.metaTitle || t(job.title, raw),
    description: job.metaDescription || stripHtml(t(job.description, raw)).slice(0, 200),
    path: `/get-involved/careers/${job.slug}`,
    locale: raw,
    availableLocales: translatedLocales(job.title, job.description),
  })
}

export default async function JobPage({ params }: Props) {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  const [job, settings] = await Promise.all([getJobBySlug(slug), getSettings()])
  if (!job) notFound()

  const expired = job.deadline ? job.deadline < new Date() : false

  const sections = [
    { title: dict.careers.responsibilities, html: job.responsibilities },
    { title: dict.careers.requirements, html: job.requirements },
    { title: dict.careers.benefits, html: job.benefits },
  ].filter((section) => section.html && stripHtml(t(section.html, locale)).length > 0)

  return (
    <>
      <PageHero
        eyebrow={job.department}
        title={t(job.title, locale)}
        lead={t(job.location, locale)}
        locale={locale}
        breadcrumbs={[
          { name: dict.careers.title, path: '/get-involved/careers' },
          { name: t(job.title, locale) },
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <Badge tone="accent">
            {labelFor(EMPLOYMENT_TYPE_OPTIONS, job.employment)}
          </Badge>
          <Badge>{labelFor(WORK_MODE_OPTIONS, job.workMode)}</Badge>
          {job.deadline ? (
            <Badge tone={expired ? 'danger' : 'warning'}>
              {dict.careers.deadline}: {formatDate(job.deadline, locale)}
            </Badge>
          ) : null}
        </div>
      </PageHero>

      <JsonLd
        data={[
          jobPostingJsonLd({
            title: t(job.title, locale),
            description: stripHtml(t(job.description, locale)),
            path: `/get-involved/careers/${job.slug}`,
            locale,
            department: job.department,
            employment: job.employment as EmploymentType,
            workMode: job.workMode,
            location: t(job.location, locale),
            postedAt: job.createdAt,
            deadline: job.deadline,
            salaryMin: job.salaryMin,
            salaryMax: job.salaryMax,
            currency: job.currency,
            salaryPeriod: job.salaryPeriod,
            settings,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.careers.title, path: '/get-involved/careers' },
              { name: t(job.title, locale), path: `/get-involved/careers/${job.slug}` },
            ],
            locale,
          ),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        <div className="grid gap-16 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
          <div>
            <RichText html={t(job.description, locale)} />

            {sections.map((section) => (
              <div key={section.title} className="mt-12">
                <h2 className="font-display text-2xl text-content">{section.title}</h2>
                <div className="mt-4">
                  <RichText html={t(section.html, locale)} />
                </div>
              </div>
            ))}
          </div>

          <aside className="space-y-8">
            <div className="rounded-3xl border border-line bg-surface-sunken p-8">
              <dl className="space-y-5 text-sm">
                <div>
                  <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                    {dict.careers.department}
                  </dt>
                  <dd className="mt-1 text-content">{job.department}</dd>
                </div>
                <div>
                  <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                    {dict.common.location}
                  </dt>
                  <dd className="mt-1 text-content">{t(job.location, locale)}</dd>
                </div>
                {job.salaryMin || job.salaryMax ? (
                  <div>
                    <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                      {dict.careers.salary}
                    </dt>
                    <dd className="mt-1 text-content" dir="ltr">
                      {[
                        job.salaryMin ? formatCurrency(job.salaryMin, job.currency, locale) : null,
                        job.salaryMax ? formatCurrency(job.salaryMax, job.currency, locale) : null,
                      ]
                        .filter(Boolean)
                        .join(' – ')}
                    </dd>
                  </div>
                ) : null}
                {job.startDate ? (
                  <div>
                    <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                      {dict.common.date}
                    </dt>
                    <dd className="mt-1 text-content">{formatDate(job.startDate, locale)}</dd>
                  </div>
                ) : null}
              </dl>
            </div>

            <div id="apply" className="rounded-3xl border border-line p-8">
              <h2 className="font-display text-xl text-content">{dict.careers.applyTitle}</h2>

              {expired ? (
                <p className="mt-4 flex items-start gap-2 text-sm text-content-muted">
                  <Icon name="alert" size={17} className="mt-0.5 shrink-0 text-ember-500" />
                  {dict.events.registrationClosed}
                </p>
              ) : (
                <div className="mt-6">
                  <JobApplicationForm jobId={job.id} locale={locale} />
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>
    </>
  )
}
