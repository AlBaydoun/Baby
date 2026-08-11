import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageHero } from '@/components/sections/page-hero'
import { Badge, EmptyState, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { searchContent } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { privateMetadata } from '@/lib/seo/metadata'
import { formatDate, formatNumber, truncate } from '@/lib/utils'

// Results depend entirely on the query string, so there is nothing to cache.
export const dynamic = 'force-dynamic'

const KIND_LABELS: Record<string, Record<Locale, string>> = {
  post: { en: 'News', ar: 'خبر', fr: 'Actualité' },
  program: { en: 'Programme', ar: 'برنامج', fr: 'Programme' },
  project: { en: 'Project', ar: 'مشروع', fr: 'Projet' },
  event: { en: 'Event', ar: 'فعالية', fr: 'Événement' },
  page: { en: 'Page', ar: 'صفحة', fr: 'Page' },
  resource: { en: 'Publication', ar: 'منشور', fr: 'Publication' },
  job: { en: 'Vacancy', ar: 'وظيفة', fr: 'Poste' },
  album: { en: 'Gallery', ar: 'ألبوم', fr: 'Galerie' },
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  // Search-result pages are thin, near-duplicate content; keeping them out of
  // the index protects the pages that should actually rank.
  return privateMetadata(getDictionary(raw).search.title)
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const query = await searchParams

  const rawTerm = Array.isArray(query.q) ? query.q[0] : query.q
  const term = (rawTerm ?? '').trim().slice(0, 120)
  const results = term.length >= 2 ? await searchContent(term, locale, 50) : []

  return (
    <>
      <PageHero
        eyebrow={dict.nav.search}
        title={term ? `${dict.search.resultsFor} “${term}”` : dict.search.title}
        lead={term ? undefined : dict.search.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.search.title }]}
      >
        <form action="" method="get" className="flex max-w-xl gap-3">
          <label htmlFor="q" className="sr-only">
            {dict.search.placeholder}
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={term}
            placeholder={dict.search.placeholder}
            className="field-input"
          />
          <button type="submit" className="btn-primary shrink-0">
            {dict.nav.search}
          </button>
        </form>
      </PageHero>

      <section className="container-page py-16 lg:py-24">
        {term.length < 2 ? (
          <EmptyState icon="search" title={dict.search.typeToSearch} />
        ) : results.length === 0 ? (
          <EmptyState
            icon="search"
            title={dict.search.noResults}
            message={dict.search.noResultsHint}
          />
        ) : (
          <>
            <p className="text-sm text-content-subtle">
              {formatNumber(results.length, locale)} {dict.common.results}
            </p>

            <ul className="mt-8 divide-y divide-line border-y border-line">
              {results.map((result, index) => (
                <Reveal key={`${result.kind}-${result.id}`} delay={Math.min(index, 8) * 40} as="li">
                  <SmartLink
                    to={result.path}
                    locale={locale}
                    className="group flex flex-col gap-2 py-6 transition-colors hover:bg-surface-sunken sm:flex-row sm:items-baseline sm:gap-6"
                  >
                    <Badge className="w-fit shrink-0 sm:w-28">
                      {KIND_LABELS[result.kind]?.[locale] ?? result.kind}
                    </Badge>

                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg text-content group-hover:text-cedar-800 dark:group-hover:text-cedar-200">
                        {result.title}
                      </span>
                      {result.excerpt ? (
                        <span className="mt-1 block text-sm leading-relaxed text-content-muted">
                          {truncate(result.excerpt, 180)}
                        </span>
                      ) : null}
                    </span>

                    {result.date ? (
                      <span className="shrink-0 text-sm text-content-subtle">
                        {formatDate(result.date, locale, { year: 'numeric', month: 'short' })}
                      </span>
                    ) : null}
                  </SmartLink>
                </Reveal>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  )
}
