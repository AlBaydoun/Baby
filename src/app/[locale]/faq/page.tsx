import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Icon } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd, SmartLink } from '@/components/ui/primitives'
import { getFaqs } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, faqJsonLd } from '@/lib/seo/structured-data'
import { stripHtml } from '@/lib/utils'

export const revalidate = 900

const TOPIC_LABELS: Record<string, Record<Locale, string>> = {
  GENERAL: { en: 'General', ar: 'عام', fr: 'Général' },
  DONATIONS: { en: 'Donations', ar: 'التبرعات', fr: 'Dons' },
  VOLUNTEERING: { en: 'Volunteering', ar: 'التطوع', fr: 'Bénévolat' },
  PROGRAMS: { en: 'Programmes', ar: 'البرامج', fr: 'Programmes' },
  GOVERNANCE: { en: 'Governance', ar: 'الحوكمة', fr: 'Gouvernance' },
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const dict = getDictionary(raw)

  return buildMetadata({
    title: dict.faq.title,
    description: dict.faq.lead,
    path: '/faq',
    locale: raw,
  })
}

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const faqs = await getFaqs()

  const topics = Object.keys(TOPIC_LABELS)
    .map((topic) => ({
      key: topic,
      label: TOPIC_LABELS[topic][locale],
      items: faqs.filter((faq) => faq.topic === topic),
    }))
    .filter((group) => group.items.length > 0)

  return (
    <>
      <PageHero
        eyebrow={dict.nav.faq}
        title={dict.faq.title}
        lead={dict.faq.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.faq.title }]}
      />

      <JsonLd
        data={[
          faqJsonLd(
            faqs.map((faq) => ({
              question: t(faq.question, locale),
              answer: stripHtml(t(faq.answer, locale)),
            })),
          ),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.faq.title, path: '/faq' },
            ],
            locale,
          ),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        {topics.length === 0 ? (
          <EmptyState icon="helpCircle" title={dict.common.noResults} />
        ) : (
          <div className="mx-auto max-w-3xl space-y-14">
            {topics.map((group) => (
              <div key={group.key}>
                <h2 className="font-display text-title text-content">{group.label}</h2>

                {/* Native <details> so answers are expandable with no JavaScript
                    and remain findable by in-page search in most browsers. */}
                <div className="mt-6 divide-y divide-line border-y border-line">
                  {group.items.map((faq) => (
                    <details key={faq.id} className="group py-5">
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-6 marker:content-none">
                        <span className="font-medium text-content">{t(faq.question, locale)}</span>
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line text-content-subtle transition-transform group-open:rotate-45">
                          <Icon name="plus" size={14} />
                        </span>
                      </summary>
                      <div
                        className="rich-text mt-4 max-w-none text-content-muted"
                        dangerouslySetInnerHTML={{ __html: t(faq.answer, locale) }}
                      />
                    </details>
                  ))}
                </div>
              </div>
            ))}

            <div className="rounded-3xl bg-cedar-950 p-10 text-center text-sand-100">
              <h2 className="font-display text-2xl text-sand-50">{dict.faq.stillHaveQuestions}</h2>
              <SmartLink to="/contact" locale={locale} className="btn-accent mt-6">
                {dict.faq.contactUs}
              </SmartLink>
            </div>
          </div>
        )}
      </section>
    </>
  )
}
