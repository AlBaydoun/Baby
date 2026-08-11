import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { DonationForm } from '@/components/forms/donation-form'
import { Icon } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { JsonLd } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getPrograms } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, donateActionJsonLd } from '@/lib/seo/structured-data'
import { getSettings, readSetting } from '@/lib/settings'
import { formatCurrency } from '@/lib/utils'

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
    title: dict.donate.title,
    description: dict.donate.lead,
    path: '/donate',
    locale: raw,
  })
}

type Allocation = { label: Record<string, string> | string; value: number }
type ImpactStatement = { amount: number; text: Record<string, string> | string }

export default async function DonatePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  const [settings, programs] = await Promise.all([getSettings(), getPrograms()])

  const suggested = readSetting<number[]>(settings, 'donation.suggestedAmounts', [25, 50, 100, 250])
  const statements = readSetting<ImpactStatement[]>(settings, 'donation.impactStatements', [])
  const allocation = readSetting<Allocation[]>(settings, 'donation.programAllocation', [])
  const bankDetails = t(readSetting(settings, 'donation.bankDetails'), locale)

  return (
    <>
      <PageHero
        eyebrow={dict.nav.getInvolved}
        title={dict.donate.title}
        lead={dict.donate.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.donate.title }]}
      />

      <JsonLd
        data={[
          donateActionJsonLd(locale, settings),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.donate.title, path: '/donate' },
            ],
            locale,
          ),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        <div className="grid gap-16 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
          {/* Form */}
          <div className="rounded-3xl border border-line bg-surface-raised p-8 lg:p-12">
            <DonationForm
              locale={locale}
              suggestedAmounts={suggested}
              impacts={statements.map((entry) => ({
                amount: entry.amount,
                text: t(entry.text, locale),
              }))}
              programs={programs.map((program) => ({
                id: program.id,
                title: t(program.title, locale),
              }))}
            />
          </div>

          {/* Context */}
          <aside className="space-y-8">
            {statements.length > 0 ? (
              <div className="rounded-3xl border border-line bg-surface-sunken p-8">
                <h2 className="font-display text-xl text-content">{dict.donate.impactTitle}</h2>
                <ul className="mt-6 space-y-5">
                  {statements.map((statement, index) => (
                    <Reveal key={statement.amount} delay={index * 60} as="li">
                      <div className="flex gap-4">
                        <span className="w-20 shrink-0 font-display text-lg tabular-nums text-ember-600 dark:text-ember-400">
                          {formatCurrency(statement.amount, 'USD', locale)}
                        </span>
                        <span className="text-sm leading-relaxed text-content-muted">
                          {t(statement.text, locale)}
                        </span>
                      </div>
                    </Reveal>
                  ))}
                </ul>
              </div>
            ) : null}

            {allocation.length > 0 ? (
              <div className="rounded-3xl border border-line p-8">
                <h2 className="font-display text-xl text-content">
                  {dict.donate.transparencyTitle}
                </h2>
                <p className="mt-2 text-sm text-content-subtle">{dict.donate.transparencyLead}</p>
                <div className="mt-6 space-y-4">
                  {allocation.map((entry, index) => (
                    <div key={index}>
                      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                        <span className="text-content-muted">{t(entry.label, locale)}</span>
                        <span className="font-semibold tabular-nums text-content">{entry.value}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-surface-sunken">
                        <div
                          className={
                            index === 0 ? 'h-full rounded-full bg-cedar-700' : 'h-full rounded-full bg-ember-400'
                          }
                          style={{ width: `${Math.min(100, entry.value)}%` }}
                          role="presentation"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {bankDetails ? (
              <div className="rounded-3xl border border-line p-8">
                <h2 className="flex items-center gap-2 font-display text-xl text-content">
                  <Icon name="shield" size={19} className="text-cedar-700 dark:text-cedar-300" />
                  {dict.donate.bankTitle}
                </h2>
                <p className="mt-2 text-sm text-content-subtle">{dict.donate.bankLead}</p>
                <pre className="mt-5 whitespace-pre-wrap rounded-2xl bg-surface-sunken p-5 font-mono text-sm leading-relaxed text-content" dir="ltr">
                  {bankDetails}
                </pre>
              </div>
            ) : null}
          </aside>
        </div>
      </section>
    </>
  )
}
