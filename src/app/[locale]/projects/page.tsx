import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ProjectCard } from '@/components/cards'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd, Pagination, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { GOVERNORATES, PROJECT_PHASE_OPTIONS } from '@/lib/constants'
import { getPrograms, getProjects } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, collectionPageJsonLd } from '@/lib/seo/structured-data'
import { cn, formatNumber, parsePageParam } from '@/lib/utils'

export const revalidate = 300

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const dict = getDictionary(raw)

  return buildMetadata({
    title: dict.projects.title,
    description: dict.projects.lead,
    path: '/projects',
    locale: raw,
  })
}

export default async function ProjectsPage({ params, searchParams }: Props) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const query = await searchParams

  const single = (key: string) => {
    const value = query[key]
    return Array.isArray(value) ? value[0] : value
  }

  const filters = {
    program: single('program'),
    governorate: single('governorate'),
    phase: single('phase'),
    page: parsePageParam(query.page),
  }

  const [result, programs] = await Promise.all([getProjects(filters), getPrograms()])

  const activeFilters = [filters.program, filters.governorate, filters.phase].filter(Boolean).length

  /** Builds a href that toggles one filter while preserving the others. */
  const filterHref = (key: string, value: string | undefined) => {
    const next = new URLSearchParams()
    for (const [entryKey, entryValue] of Object.entries({
      program: filters.program,
      governorate: filters.governorate,
      phase: filters.phase,
    })) {
      if (entryValue && entryKey !== key) next.set(entryKey, entryValue)
    }
    if (value) next.set(key, value)
    const suffix = next.toString()
    return `/projects${suffix ? `?${suffix}` : ''}`
  }

  return (
    <>
      <PageHero
        eyebrow={dict.nav.programs}
        title={dict.projects.title}
        lead={dict.projects.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.projects.title }]}
      />

      <JsonLd
        data={[
          collectionPageJsonLd({
            name: dict.projects.title,
            description: dict.projects.lead,
            path: '/projects',
            locale,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.projects.title, path: '/projects' },
            ],
            locale,
          ),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        {/* Filters. Plain links rather than a JavaScript control: each
            combination gets a real, shareable, crawlable URL. */}
        <div className="space-y-5 rounded-3xl border border-line bg-surface-sunken p-6 lg:p-8">
          <FilterRow
            label={dict.projects.filterByProgram}
            active={filters.program}
            allLabel={dict.common.all}
            allHref={filterHref('program', undefined)}
            locale={locale}
            options={programs.map((program) => ({
              value: program.slug,
              label: t(program.title, locale),
              href: filterHref('program', program.slug),
            }))}
          />

          <FilterRow
            label={dict.projects.filterByGovernorate}
            active={filters.governorate}
            allLabel={dict.common.all}
            allHref={filterHref('governorate', undefined)}
            locale={locale}
            options={GOVERNORATES.map((governorate) => ({
              value: governorate.key,
              label: t(governorate.name, locale),
              href: filterHref('governorate', governorate.key),
            }))}
          />

          <FilterRow
            label={dict.projects.filterByPhase}
            active={filters.phase}
            allLabel={dict.common.all}
            allHref={filterHref('phase', undefined)}
            locale={locale}
            options={PROJECT_PHASE_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label,
              href: filterHref('phase', option.value),
            }))}
          />

          {activeFilters > 0 ? (
            <div className="border-t border-line pt-5">
              <SmartLink to="/projects" locale={locale} className="btn-ghost btn-sm">
                {dict.common.clearFilters}
              </SmartLink>
            </div>
          ) : null}
        </div>

        <p className="mt-8 text-sm text-content-subtle">
          {dict.common.showing} {formatNumber(result.items.length, locale)} {dict.common.of}{' '}
          {formatNumber(result.total, locale)} {dict.common.results}
        </p>

        {result.items.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon="pin"
              title={dict.projects.noProjects}
              message={dict.common.noResultsHint}
              action={
                <SmartLink to="/projects" locale={locale} className="btn-outline btn-sm">
                  {dict.common.clearFilters}
                </SmartLink>
              }
            />
          </div>
        ) : (
          <>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {result.items.map((project, index) => (
                <Reveal key={project.id} delay={(index % 3) * 90}>
                  <ProjectCard
                    locale={locale}
                    project={{
                      slug: project.slug,
                      title: t(project.title, locale),
                      summary: t(project.summary, locale),
                      phase: project.phase,
                      governorate: project.governorate,
                      beneficiaries: project.beneficiaries,
                      startDate: project.startDate,
                      cover: project.cover,
                      program: project.program ? { title: t(project.program.title, locale) } : null,
                    }}
                  />
                </Reveal>
              ))}
            </div>

            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              basePath="/projects"
              locale={locale}
              query={{
                program: filters.program,
                governorate: filters.governorate,
                phase: filters.phase,
              }}
            />
          </>
        )}
      </section>
    </>
  )
}

function FilterRow({
  label,
  options,
  active,
  allLabel,
  allHref,
  locale,
}: {
  label: string
  options: Array<{ value: string; label: string; href: string }>
  active?: string
  allLabel: string
  allHref: string
  locale: Locale
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:gap-6">
      <p className="w-32 shrink-0 text-2xs font-semibold uppercase tracking-widest text-content-subtle">
        {label}
      </p>
      <ul className="flex flex-wrap gap-2">
        <li>
          <SmartLink
            to={allHref}
            locale={locale}
            className={cn(
              'inline-block rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
              !active
                ? 'border-cedar-700 bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                : 'border-line text-content-muted hover:border-line-strong hover:text-content',
            )}
          >
            {allLabel}
          </SmartLink>
        </li>
        {options.map((option) => (
          <li key={option.value}>
            <SmartLink
              to={option.href}
              locale={locale}
              className={cn(
                'inline-block rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                active === option.value
                  ? 'border-cedar-700 bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                  : 'border-line text-content-muted hover:border-line-strong hover:text-content',
              )}
            >
              {option.label}
            </SmartLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
