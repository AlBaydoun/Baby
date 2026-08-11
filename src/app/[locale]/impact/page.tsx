import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageHero } from '@/components/sections/page-hero'
import { StatTiles, toMetricProps } from '@/components/sections/stat-tiles'
import { JsonLd, SectionHeader, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import {
  getImpactMetrics,
  getPrograms,
  getProjectsByGovernorate,
} from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'
import { getSettings, readSetting } from '@/lib/settings'
import { formatNumber } from '@/lib/utils'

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
    title: dict.impact.title,
    description: dict.impact.lead,
    path: '/impact',
    locale: raw,
  })
}

type Allocation = { label: Record<string, string> | string; value: number }

export default async function ImpactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  const [headline, byProgram, finance, programs, coverage, settings] = await Promise.all([
    getImpactMetrics('HEADLINE'),
    getImpactMetrics('PROGRAM'),
    getImpactMetrics('FINANCE'),
    getPrograms(),
    getProjectsByGovernorate(),
    getSettings(),
  ])

  const allocation = readSetting<Allocation[]>(settings, 'donation.programAllocation', [])
  const totalBeneficiaries = coverage.reduce((sum, row) => sum + row.beneficiaries, 0)
  const totalProjects = coverage.reduce((sum, row) => sum + row.projects, 0)

  return (
    <>
      <PageHero
        eyebrow={dict.nav.impact}
        title={dict.impact.title}
        lead={dict.impact.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.impact.title }]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.impact.title, path: '/impact' },
          ],
          locale,
        )}
      />

      {headline.length > 0 ? (
        <section className="container-page py-16 lg:py-24">
          <SectionHeader title={dict.impact.headlineTitle} />
          <div className="mt-10">
            <StatTiles metrics={toMetricProps(headline, locale)} locale={locale} />
          </div>
        </section>
      ) : null}

      {/* Reach summary */}
      <section className="border-y border-line bg-surface-sunken py-16 lg:py-24">
        <div className="container-page grid gap-10 sm:grid-cols-3">
          {[
            { label: dict.nav.programs, value: formatNumber(programs.length, locale) },
            { label: dict.nav.projects, value: formatNumber(totalProjects, locale) },
            { label: dict.projects.beneficiaries, value: formatNumber(totalBeneficiaries, locale) },
          ].map((entry, index) => (
            <Reveal key={entry.label} delay={index * 90}>
              <p className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                {entry.label}
              </p>
              <p className="mt-3 font-display text-5xl text-content">{entry.value}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {byProgram.length > 0 ? (
        <section className="container-page py-16 lg:py-24">
          <SectionHeader title={dict.impact.byProgramTitle} />
          <div className="mt-10">
            <StatTiles metrics={toMetricProps(byProgram, locale)} locale={locale} columns={3} />
          </div>
        </section>
      ) : null}

      {/* Finance */}
      {allocation.length > 0 || finance.length > 0 ? (
        <section className="border-t border-line bg-cedar-950 py-20 text-sand-100 lg:py-28">
          <div className="container-page">
            <div className="max-w-2xl">
              <p className="text-2xs font-semibold uppercase tracking-[0.18em] text-ember-300">
                {dict.donate.transparencyTitle}
              </p>
              <h2 className="mt-5 font-display text-headline text-sand-50">
                {dict.impact.financeTitle}
              </h2>
              <p className="mt-5 leading-relaxed text-sand-300">{dict.impact.financeLead}</p>
            </div>

            {allocation.length > 0 ? (
              <div className="mt-14 space-y-6">
                {allocation.map((entry, index) => (
                  <Reveal key={index} delay={index * 90}>
                    <div className="mb-2 flex items-baseline justify-between gap-4">
                      <span className="font-medium text-sand-100">{t(entry.label, locale)}</span>
                      <span className="font-display text-2xl tabular-nums text-sand-50">
                        {entry.value}%
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={index === 0 ? 'h-full rounded-full bg-cedar-400' : 'h-full rounded-full bg-ember-400'}
                        style={{ width: `${Math.min(100, entry.value)}%` }}
                        role="presentation"
                      />
                    </div>
                  </Reveal>
                ))}
              </div>
            ) : null}

            {finance.length > 0 ? (
              <div className="mt-14">
                <StatTiles metrics={toMetricProps(finance, locale)} locale={locale} tone="dark" columns={3} />
              </div>
            ) : null}

            <div className="mt-14 flex flex-wrap gap-4">
              <SmartLink to="/reports" locale={locale} className="btn-accent">
                {dict.impact.reportsTitle}
              </SmartLink>
              <SmartLink
                to="/about/governance"
                locale={locale}
                className="btn inline-flex border border-white/20 text-sand-100 hover:bg-white/10"
              >
                {dict.about.governanceTitle}
              </SmartLink>
            </div>
          </div>
        </section>
      ) : null}

      {/* Methodology */}
      <section className="container-page py-20 lg:py-28">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-title text-content">{dict.impact.methodologyTitle}</h2>
          <div className="rich-text mt-6">
            <p>
              {locale === 'ar'
                ? 'تُجمع الأرقام على هذه الصفحة من نظام الرصد والتقييم لدينا: تسجّل الفرق الميدانية كل توزيع وكل جلسة وكل إحالة على استمارات موحّدة، وتُدقَّق العيّنات شهرياً من قبل فريق مستقل عن تنفيذ البرنامج.'
                : locale === 'fr'
                  ? "Les chiffres de cette page proviennent de notre système de suivi-évaluation : les équipes de terrain enregistrent chaque distribution, séance et orientation sur des formulaires standardisés, et des échantillons sont vérifiés chaque mois par une équipe indépendante de la mise en œuvre."
                  : 'The figures on this page come from our monitoring and evaluation system: field teams record every distribution, session and referral on standardised forms, and samples are verified monthly by a team independent of programme delivery.'}
            </p>
            <p>
              {locale === 'ar'
                ? 'نحصي الأفراد لا الخدمات: العائلة التي تتلقى حصة غذائية وعلاجاً طبياً تُحصى مرة واحدة. الأرقام المالية مأخوذة من الحسابات المدققة، لا من الميزانيات المخططة.'
                : locale === 'fr'
                  ? "Nous comptons des personnes, pas des services : une famille recevant à la fois un colis alimentaire et des soins n'est comptée qu'une fois. Les données financières proviennent des comptes audités, non des budgets prévisionnels."
                  : 'We count people, not services: a family receiving both a food parcel and medical care is counted once. Financial figures are taken from audited accounts, not planned budgets.'}
            </p>
            <p>
              {locale === 'ar'
                ? 'حين نخطئ، نصحّح الرقم علناً ونشير إلى التصحيح في التقرير السنوي التالي.'
                : locale === 'fr'
                  ? 'En cas d’erreur, nous corrigeons publiquement le chiffre et signalons la correction dans le rapport annuel suivant.'
                  : 'When we get a figure wrong, we correct it publicly and note the correction in the following annual report.'}
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
