import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Icon } from '@/components/icons'
import { BeforeAfterSlider } from '@/components/before-after'
import { PageHero } from '@/components/sections/page-hero'
import { VideoPlayer } from '@/components/video-player'
import { Reveal } from '@/components/ui/reveal'
import { Badge, JsonLd, RichText, SmartLink } from '@/components/ui/primitives'
import { governorateByKey, labelFor, PROJECT_PHASE_OPTIONS, SDGS } from '@/lib/constants'
import {
  getBeforeAftersForProject,
  getProjectBySlug,
  getProjectSlugs,
  getVideosForProject,
} from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, LOCALES, type Locale } from '@/lib/i18n/config'
import { parseList, t, translatedLocales } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'
import { youtubeId } from '@/lib/media/youtube'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'

export const revalidate = 600

export async function generateStaticParams() {
  const projects = await getProjectSlugs().catch(() => [])
  return LOCALES.flatMap((locale) => projects.map((project) => ({ locale, slug: project.slug })))
}

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) return {}

  const project = await getProjectBySlug(slug)
  if (!project) return {}

  return buildMetadata({
    title: project.metaTitle || t(project.title, raw),
    description: project.metaDescription || t(project.summary, raw),
    path: `/projects/${project.slug}`,
    locale: raw,
    image: project.cover?.url,
    noindex: project.noindex,
    availableLocales: translatedLocales(project.title, project.summary),
  })
}

type Outcome = { label: Record<string, string> | string; value: string }

export default async function ProjectPage({ params }: Props) {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const project = await getProjectBySlug(slug)
  if (!project) notFound()

  const [videos, comparisons] = await Promise.all([
    getVideosForProject(project.id),
    getBeforeAftersForProject(project.id),
  ])

  const outcomes = parseList<Outcome>(project.outcomes)
  const donors = parseList<string>(project.donorNames)
  const sdgs = parseList<number>(project.sdgs)
  const governorate = governorateByKey(project.governorate)

  const facts = [
    // A beneficiary count of zero means "not counted", not "reached nobody" —
    // so the fact is left out rather than published as 0.
    project.beneficiaries > 0
      ? {
          label: dict.projects.beneficiaries,
          value: formatNumber(project.beneficiaries, locale),
          icon: 'users' as const,
        }
      : null,
    project.budget
      ? {
          label: dict.projects.budget,
          value: formatCurrency(project.budget, project.currency, locale),
          icon: 'gift' as const,
        }
      : null,
    {
      label: dict.projects.timeline,
      value: [
        project.startDate ? formatDate(project.startDate, locale, { year: 'numeric', month: 'short' }) : null,
        project.endDate
          ? formatDate(project.endDate, locale, { year: 'numeric', month: 'short' })
          : dict.projects.present,
      ]
        .filter(Boolean)
        .join(' → '),
      icon: 'calendar' as const,
    },
    governorate
      ? {
          label: dict.forms.governorate,
          value: [t(governorate.name, locale), project.district].filter(Boolean).join(' · '),
          icon: 'pin' as const,
        }
      : null,
  ].filter((fact): fact is { label: string; value: string; icon: 'users' | 'gift' | 'calendar' | 'pin' } =>
    Boolean(fact),
  )

  return (
    <>
      <PageHero
        eyebrow={project.program ? t(project.program.title, locale) : dict.nav.projects}
        title={t(project.title, locale)}
        lead={t(project.summary, locale)}
        locale={locale}
        image={project.cover}
        breadcrumbs={[
          { name: dict.projects.title, path: '/projects' },
          { name: t(project.title, locale) },
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <Badge
            tone={
              project.phase === 'ONGOING' ? 'success' : project.phase === 'PLANNED' ? 'info' : 'neutral'
            }
          >
            {labelFor(PROJECT_PHASE_OPTIONS, project.phase)}
          </Badge>
          {project.program ? (
            <SmartLink to={`/programs/${project.program.slug}`} locale={locale}>
              <Badge>{t(project.program.title, locale)}</Badge>
            </SmartLink>
          ) : null}
        </div>
      </PageHero>

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.projects.title, path: '/projects' },
            { name: t(project.title, locale), path: `/projects/${project.slug}` },
          ],
          locale,
        )}
      />

      {/* Key facts */}
      <section className="border-b border-line bg-surface-sunken">
        <div className="container-page">
          <dl className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:divide-line">
            {facts.map((fact) => (
              <div key={fact.label} className="flex items-start gap-4 py-8 lg:px-8 lg:first:ps-0 lg:last:pe-0">
                <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-raised text-cedar-700 dark:text-cedar-300">
                  <Icon name={fact.icon} size={19} />
                </span>
                <div>
                  <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                    {fact.label}
                  </dt>
                  <dd className="mt-1.5 font-display text-xl text-content">{fact.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container-page py-20 lg:py-28">
        <div className="grid gap-16 lg:grid-cols-[1.6fr_1fr] lg:gap-20">
          <div>
            <RichText html={t(project.body, locale)} />
          </div>

          <aside className="space-y-8">
            {outcomes.length > 0 ? (
              <div className="rounded-3xl border border-line bg-surface-sunken p-8">
                <h2 className="mb-6 text-2xs font-semibold uppercase tracking-[0.14em] text-content-subtle">
                  {dict.projects.outcomes}
                </h2>
                <dl className="space-y-6">
                  {outcomes.map((outcome, index) => (
                    <div key={index}>
                      <dt className="text-sm text-content-muted">{t(outcome.label, locale)}</dt>
                      <dd className="mt-1 font-display text-2xl text-content">{outcome.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}

            {donors.length > 0 ? (
              <div className="rounded-3xl border border-line p-8">
                <h2 className="mb-4 text-2xs font-semibold uppercase tracking-[0.14em] text-content-subtle">
                  {dict.projects.donors}
                </h2>
                <ul className="space-y-2 text-content-muted">
                  {donors.map((donor) => (
                    <li key={donor} className="flex items-start gap-2">
                      <Icon name="check" size={16} className="mt-1 shrink-0 text-cedar-600" />
                      {donor}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {sdgs.length > 0 ? (
              <div className="rounded-3xl border border-line p-8">
                <h2 className="mb-5 text-2xs font-semibold uppercase tracking-[0.14em] text-content-subtle">
                  Sustainable Development Goals
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {sdgs.map((number) => {
                    const goal = SDGS[number]
                    if (!goal) return null
                    return (
                      <li
                        key={number}
                        title={goal.label}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold text-white"
                        style={{ backgroundColor: goal.color }}
                      >
                        {number}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ) : null}

            <div className="rounded-3xl bg-cedar-900 p-8 text-sand-100 dark:bg-cedar-800">
              <p className="font-display text-xl">{dict.programs.supportProgram}</p>
              <SmartLink to="/donate" locale={locale} className="btn-accent mt-6 w-full">
                <Icon name="heart" size={16} />
                {dict.nav.donate}
              </SmartLink>
            </div>
          </aside>
        </div>
      </section>

      {/* Before / after — placed before video because a still comparison reads
          in a second, where a video asks for a commitment of minutes. */}
      {comparisons.length > 0 ? (
        <section className="border-t border-line bg-surface-sunken py-20 lg:py-28">
          <div className="container-page">
            <h2 className="font-display text-title text-content">{dict.media.beforeAfterTitle}</h2>

            <div className="mt-10 space-y-16">
              {comparisons.map((entry) => {
                if (!entry.before || !entry.after) return null
                return (
                  <Reveal key={entry.id}>
                    <article className="mx-auto max-w-4xl">
                      <h3 className="mb-5 font-display text-xl text-content">
                        {t(entry.title, locale)}
                      </h3>
                      <BeforeAfterSlider
                        locale={locale}
                        beforeLabel={
                          entry.beforeLabel ? t(entry.beforeLabel, locale) : dict.media.before
                        }
                        afterLabel={
                          entry.afterLabel ? t(entry.afterLabel, locale) : dict.media.after
                        }
                        before={{
                          url: entry.before.url,
                          alt: t(entry.before.alt, locale) || t(entry.title, locale),
                          blurDataUrl: entry.before.blurDataUrl,
                        }}
                        after={{
                          url: entry.after.url,
                          alt: t(entry.after.alt, locale) || t(entry.title, locale),
                          blurDataUrl: entry.after.blurDataUrl,
                        }}
                      />
                      {entry.description ? (
                        <p className="mt-5 leading-relaxed text-content-muted">
                          {t(entry.description, locale)}
                        </p>
                      ) : null}
                    </article>
                  </Reveal>
                )
              })}
            </div>
          </div>
        </section>
      ) : null}

      {videos.length > 0 ? (
        <section className="container-page py-20 lg:py-28">
          <h2 className="font-display text-title text-content">{dict.media.videosTitle}</h2>

          <div className="mt-10 grid gap-10 md:grid-cols-2">
            {videos.map((video, index) => {
              const id = youtubeId(video.youtubeUrl)
              if (!id) return null
              return (
                <Reveal key={video.id} delay={(index % 2) * 90}>
                  <article>
                    <VideoPlayer
                      youtubeId={id}
                      title={t(video.title, locale)}
                      posterUrl={video.poster?.url}
                      posterBlur={video.poster?.blurDataUrl}
                      locale={locale}
                    />
                    <h3 className="mt-4 font-display text-lg text-content">
                      {t(video.title, locale)}
                    </h3>
                    {video.description ? (
                      <p className="mt-2 text-sm leading-relaxed text-content-muted">
                        {t(video.description, locale)}
                      </p>
                    ) : null}
                  </article>
                </Reveal>
              )
            })}
          </div>
        </section>
      ) : null}
    </>
  )
}
