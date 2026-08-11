import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ProjectCard, TestimonialCard } from '@/components/cards'
import { Icon, PROGRAM_ICONS } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { JsonLd, RichText, SectionHeader, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { SDGS } from '@/lib/constants'
import { getProgramBySlug, getProgramSlugs } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, LOCALES, type Locale } from '@/lib/i18n/config'
import { parseList, t, translatedLocales } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'
import { formatNumber } from '@/lib/utils'

export const revalidate = 600

/** Pre-renders every programme in every language at build time. */
export async function generateStaticParams() {
  const programs = await getProgramSlugs().catch(() => [])
  return LOCALES.flatMap((locale) => programs.map((program) => ({ locale, slug: program.slug })))
}

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) return {}

  const program = await getProgramBySlug(slug)
  if (!program) return {}

  return buildMetadata({
    title: program.metaTitle || t(program.title, raw),
    description: program.metaDescription || t(program.summary, raw),
    path: `/programs/${program.slug}`,
    locale: raw,
    image: program.cover?.url,
    imageAlt: t(program.title, raw),
    noindex: program.noindex,
    availableLocales: translatedLocales(program.title, program.summary),
  })
}

type Highlight = { label: Record<string, string> | string; value: string; unit?: string }

export default async function ProgramPage({ params }: Props) {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const program = await getProgramBySlug(slug)
  if (!program) notFound()

  const highlights = parseList<Highlight>(program.highlights)
  const sdgs = parseList<number>(program.sdgs)
  const iconName = PROGRAM_ICONS[program.icon] ?? 'hands'

  const totalBeneficiaries = program.projects.reduce(
    (sum, project) => sum + project.beneficiaries,
    0,
  )

  return (
    <>
      <PageHero
        eyebrow={dict.nav.programs}
        title={t(program.title, locale)}
        lead={t(program.tagline, locale)}
        locale={locale}
        image={program.cover}
        breadcrumbs={[
          { name: dict.programs.title, path: '/programs' },
          { name: t(program.title, locale) },
        ]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.programs.title, path: '/programs' },
            { name: t(program.title, locale), path: `/programs/${program.slug}` },
          ],
          locale,
        )}
      />

      <section className="container-page py-20 lg:py-28">
        <div className="grid gap-16 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
          <div>
            <div
              className="mb-10 flex h-16 w-16 items-center justify-center rounded-2xl text-white"
              style={{ backgroundColor: program.color }}
            >
              <Icon name={iconName} size={30} />
            </div>

            <p className="font-display text-2xl leading-relaxed text-content md:text-3xl">
              {t(program.summary, locale)}
            </p>

            <div className="mt-12">
              <RichText html={t(program.body, locale)} />
            </div>
          </div>

          <aside className="space-y-8">
            {highlights.length > 0 ? (
              <div className="rounded-3xl border border-line bg-surface-sunken p-8">
                <h2 className="mb-6 text-2xs font-semibold uppercase tracking-[0.14em] text-content-subtle">
                  {dict.programs.highlights}
                </h2>
                <dl className="space-y-6">
                  {highlights.map((highlight, index) => (
                    <div key={index}>
                      <dt className="text-sm text-content-muted">{t(highlight.label, locale)}</dt>
                      <dd className="mt-1 font-display text-3xl text-content">
                        {highlight.value}
                        {highlight.unit ? (
                          <span className="ms-2 text-base font-normal text-content-subtle">
                            {highlight.unit}
                          </span>
                        ) : null}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}

            <div className="rounded-3xl border border-line p-8">
              <dl className="space-y-5">
                <div>
                  <dt className="text-sm text-content-muted">{dict.nav.projects}</dt>
                  <dd className="mt-1 font-display text-2xl text-content">
                    {formatNumber(program.projects.length, locale)}
                  </dd>
                </div>
                {totalBeneficiaries > 0 ? (
                  <div>
                    <dt className="text-sm text-content-muted">{dict.projects.beneficiaries}</dt>
                    <dd className="mt-1 font-display text-2xl text-content">
                      {formatNumber(totalBeneficiaries, locale)}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <SmartLink to="/donate" locale={locale} className="btn-accent mt-8 w-full">
                <Icon name="heart" size={16} />
                {dict.programs.supportProgram}
              </SmartLink>
            </div>

            {sdgs.length > 0 ? (
              <div className="rounded-3xl border border-line p-8">
                <h2 className="mb-5 text-2xs font-semibold uppercase tracking-[0.14em] text-content-subtle">
                  Sustainable Development Goals
                </h2>
                <ul className="space-y-3">
                  {sdgs.map((number) => {
                    const goal = SDGS[number]
                    if (!goal) return null
                    return (
                      <li key={number} className="flex items-center gap-3">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
                          style={{ backgroundColor: goal.color }}
                        >
                          {number}
                        </span>
                        <span className="text-sm text-content-muted">{goal.label}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ) : null}
          </aside>
        </div>
      </section>

      {program.projects.length > 0 ? (
        <section className="border-t border-line bg-surface-sunken py-20 lg:py-28">
          <div className="container-page">
            <SectionHeader
              title={dict.programs.projectsIn}
              action={
                <SmartLink to="/projects" locale={locale} className="btn-outline btn-sm">
                  {dict.common.seeAllProjects}
                </SmartLink>
              }
            />
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {program.projects.map((project, index) => (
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
                      program: null,
                    }}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {program.testimonials.length > 0 ? (
        <section className="container-page py-20 lg:py-28">
          <SectionHeader title={dict.home.testimonialsTitle} align="center" />
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {program.testimonials.map((testimonial, index) => (
              <Reveal key={testimonial.id} delay={(index % 3) * 90}>
                <TestimonialCard
                  locale={locale}
                  testimonial={{
                    quote: t(testimonial.quote, locale),
                    authorName: testimonial.authorName,
                    authorRole: testimonial.authorRole ? t(testimonial.authorRole, locale) : null,
                    photo: testimonial.photo,
                  }}
                />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}
    </>
  )
}
