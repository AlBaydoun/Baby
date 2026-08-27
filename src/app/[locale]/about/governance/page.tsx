import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ResourceCard } from '@/components/cards'
import { Icon } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { JsonLd, SectionHeader, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getResources, getTeamMembers } from '@/lib/content/queries'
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
    title: dict.about.governanceTitle,
    description: dict.about.governanceLead,
    path: '/about/governance',
    locale: raw,
  })
}

type Allocation = { label: Record<string, string> | string; value: number }

export default async function GovernancePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  const [settings, policies, financials, team] = await Promise.all([
    getSettings(),
    getResources('POLICY'),
    getResources('FINANCIAL'),
    getTeamMembers(),
  ])

  const board = team.filter((member) => member.isBoard || member.department === 'BOARD')
  const allocation = readSetting<Allocation[]>(settings, 'donation.programAllocation', [])

  // A blank setting is dropped rather than shown as an empty row: an
  // accountability panel that lists "Registration number —" reads as evasion,
  // where leaving the row out simply says nothing.
  const facts = [
    { label: dict.about.registrationLabel, value: readSetting<string>(settings, 'org.registrationNumber', '') },
    { label: dict.about.auditLabel, value: readSetting<string>(settings, 'org.auditor', '') },
    { label: dict.about.foundedLabel, value: String(readSetting<number>(settings, 'org.founded', 2011)) },
    { label: 'Legal form', value: t(readSetting(settings, 'org.legalForm'), locale) },
  ].filter((fact) => fact.value.trim().length > 0)

  // The safeguarding line is optional; the association's main number answers
  // complaints when no separate line is staffed.
  const complaintsPhone =
    readSetting<string>(settings, 'contact.emergencyPhone', '') ||
    readSetting<string>(settings, 'contact.phone', '')

  return (
    <>
      <PageHero
        eyebrow={dict.nav.about}
        title={dict.about.governanceTitle}
        lead={dict.about.governanceLead}
        locale={locale}
        breadcrumbs={[
          { name: dict.about.title, path: '/about' },
          { name: dict.about.governanceTitle },
        ]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.about.title, path: '/about' },
            { name: dict.about.governanceTitle, path: '/about/governance' },
          ],
          locale,
        )}
      />

      {/* Legal facts */}
      <section className="container-page py-16 lg:py-24">
        <dl className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="border-t-2 border-cedar-800 pt-5 dark:border-cedar-400">
              <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                {fact.label}
              </dt>
              <dd className="mt-2 leading-snug text-content" dir="auto">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Expenditure */}
      {allocation.length > 0 ? (
        <section className="border-y border-line bg-surface-sunken py-20 lg:py-28">
          <div className="container-page">
            <SectionHeader
              eyebrow={dict.donate.transparencyTitle}
              title={dict.impact.financeTitle}
              lead={dict.impact.financeLead}
            />

            <div className="mt-14 space-y-6">
              {allocation.map((entry, index) => (
                <Reveal key={index} delay={index * 90}>
                  <div>
                    <div className="mb-2 flex items-baseline justify-between gap-4">
                      <span className="font-medium text-content">{t(entry.label, locale)}</span>
                      <span className="font-display text-2xl tabular-nums text-content">
                        {entry.value}%
                      </span>
                    </div>
                    {/* A plain proportional bar: three numbers do not need a
                        charting library, and a bar is readable at any width. */}
                    <div className="h-3 overflow-hidden rounded-full bg-surface-raised">
                      <div
                        className={index === 0 ? 'h-full rounded-full bg-cedar-700' : 'h-full rounded-full bg-ember-400'}
                        style={{ width: `${Math.min(100, entry.value)}%` }}
                        role="presentation"
                      />
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Board */}
      {board.length > 0 ? (
        <section className="container-page py-20 lg:py-28">
          <SectionHeader title={dict.about.boardTitle} />
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {board.map((member, index) => (
              <Reveal key={member.id} delay={(index % 3) * 80} as="li">
                <div className="rounded-2xl border border-line p-6">
                  <p className="font-display text-lg text-content">{t(member.name, locale)}</p>
                  <p className="mt-1 text-sm text-ember-600 dark:text-ember-400">
                    {t(member.role, locale)}
                  </p>
                </div>
              </Reveal>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Policies & audits */}
      {policies.length > 0 || financials.length > 0 ? (
        <section className="border-t border-line bg-surface-sunken py-20 lg:py-28">
          <div className="container-page">
            <SectionHeader
              title={dict.impact.reportsTitle}
              lead={dict.impact.reportsLead}
              action={
                <SmartLink to="/reports" locale={locale} className="btn-outline btn-sm">
                  {dict.nav.reports}
                </SmartLink>
              }
            />

            <div className="mt-12 grid gap-5 lg:grid-cols-2">
              {[...policies, ...financials].map((resource, index) => (
                <Reveal key={resource.id} delay={(index % 2) * 80}>
                  <ResourceCard
                    locale={locale}
                    resource={{
                      slug: resource.slug,
                      title: t(resource.title, locale),
                      description: resource.description ? t(resource.description, locale) : null,
                      kind: resource.kind,
                      year: resource.year,
                      downloads: resource.downloads,
                      file: resource.file,
                      externalUrl: resource.externalUrl,
                      cover: resource.cover,
                    }}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Complaints */}
      <section className="container-page py-20 lg:py-28">
        <div className="flex flex-col gap-6 rounded-3xl border-2 border-ember-200 bg-ember-50 p-8 dark:border-ember-900 dark:bg-ember-900/20 sm:flex-row sm:items-center lg:p-12">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ember-500 text-white">
            <Icon name="alert" size={26} />
          </span>
          <div className="flex-1">
            <h2 className="font-display text-2xl text-content">{dict.contact.emergencyTitle}</h2>
            <p className="mt-2 leading-relaxed text-content-muted">{dict.contact.emergencyLead}</p>
          </div>
          {complaintsPhone ? (
            <a
              href={`tel:${complaintsPhone.replace(/\s/g, '')}`}
              className="btn-primary shrink-0"
              dir="ltr"
            >
              <Icon name="phone" size={16} />
              {complaintsPhone}
            </a>
          ) : null}
        </div>
      </section>
    </>
  )
}
