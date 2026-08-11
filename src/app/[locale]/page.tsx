import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { EventCard, PostCard, ProgramCard, ProjectCard, TestimonialCard } from '@/components/cards'
import { Icon } from '@/components/icons'
import { CoverageMap } from '@/components/sections/coverage-map'
import { PartnerMarquee } from '@/components/sections/partner-marquee'
import { StatTiles, toMetricProps } from '@/components/sections/stat-tiles'
import { ArrowLink, SectionHeader, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { SmartImage } from '@/components/ui/smart-image'
import { getHomepageData, getProjectsByGovernorate } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { getSettings, readSetting } from '@/lib/settings'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}

  const settings = await getSettings()

  return buildMetadata({
    title: t(readSetting(settings, 'site.tagline'), raw),
    description: t(readSetting(settings, 'site.description'), raw),
    path: '/',
    locale: raw,
  })
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  const [data, coverage, settings] = await Promise.all([
    getHomepageData(),
    getProjectsByGovernorate(),
    getSettings(),
  ])

  const heroImage = data.projects[0]?.cover ?? data.programs[0]?.cover ?? null

  return (
    <>
      {/* ============================================================ Hero */}
      <section className="glow-cedar relative overflow-hidden">
        <div className="grain absolute inset-0" aria-hidden />

        <div className="container-page relative pb-20 pt-16 lg:pb-28 lg:pt-24">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div>
              <Reveal>
                <p className="eyebrow">{dict.home.heroEyebrow}</p>
              </Reveal>

              <Reveal delay={80}>
                <h1 className="mt-6 font-display text-hero text-content">
                  {dict.home.heroTitle}{' '}
                  <span className="text-gradient">{dict.home.heroTitleAccent}</span>
                </h1>
              </Reveal>

              <Reveal delay={160}>
                <p className="mt-8 max-w-xl text-lg leading-relaxed text-content-muted md:text-xl">
                  {dict.home.heroLead}
                </p>
              </Reveal>

              <Reveal delay={240}>
                <div className="mt-10 flex flex-wrap items-center gap-4">
                  <SmartLink to="/donate" locale={locale} className="btn-accent text-base">
                    <Icon name="heart" size={18} />
                    {dict.home.heroPrimaryCta}
                  </SmartLink>
                  <SmartLink to="/projects" locale={locale} className="btn-outline text-base">
                    {dict.home.heroSecondaryCta}
                    <Icon name="arrowRight" size={17} className="rtl:rotate-180" />
                  </SmartLink>
                </div>
              </Reveal>

              <Reveal delay={320}>
                <p className="mt-10 flex items-center gap-3 text-sm text-content-subtle">
                  <span className="h-px w-10 bg-line-strong" aria-hidden />
                  {t(readSetting(settings, 'site.tagline'), locale)}
                </p>
              </Reveal>
            </div>

            <Reveal delay={200} className="relative">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] bg-surface-sunken shadow-lift">
                <SmartImage
                  media={heroImage}
                  locale={locale}
                  alt=""
                  priority
                  sizes="(max-width: 1024px) 100vw, 45vw"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-cedar-950/50 via-transparent to-transparent"
                  aria-hidden
                />
              </div>

              {/* Floating figure — the single number the hero should leave you with. */}
              {data.metrics[0] ? (
                <div className="absolute -bottom-6 start-6 rounded-3xl border border-line bg-surface-raised/95 p-6 shadow-lift backdrop-blur end-auto sm:start-auto sm:end-6">
                  <p className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                    {t(data.metrics[0].label, locale)}
                  </p>
                  <p className="mt-2 font-display text-4xl leading-none text-content">
                    {data.metrics[0].prefix ?? ''}
                    {new Intl.NumberFormat(locale === 'ar' ? 'ar-LB-u-nu-latn' : locale).format(
                      data.metrics[0].value,
                    )}
                    {data.metrics[0].suffix ?? ''}
                  </p>
                </div>
              ) : null}
            </Reveal>
          </div>
        </div>
      </section>

      {/* ========================================================== Metrics */}
      {data.metrics.length > 0 ? (
        <section className="container-page py-16 lg:py-20">
          <StatTiles metrics={toMetricProps(data.metrics, locale)} locale={locale} />
        </section>
      ) : null}

      {/* ========================================================== Mission */}
      <section className="border-y border-line bg-surface-sunken py-24 lg:py-32">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            <Reveal>
              <p className="eyebrow">{dict.home.missionEyebrow}</p>
              <h2 className="mt-5 font-display text-headline text-content">
                {dict.home.missionTitle}
              </h2>
            </Reveal>

            <Reveal delay={120}>
              <p className="text-xl leading-relaxed text-content-muted md:text-2xl md:leading-relaxed">
                {dict.home.missionBody}
              </p>
              <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
                <ArrowLink to="/about" locale={locale}>
                  {dict.nav.whoWeAre}
                </ArrowLink>
                <ArrowLink to="/about/governance" locale={locale}>
                  {dict.nav.governance}
                </ArrowLink>
                <ArrowLink to="/impact" locale={locale}>
                  {dict.nav.impact}
                </ArrowLink>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ========================================================= Programmes */}
      {data.programs.length > 0 ? (
        <section className="container-page py-24 lg:py-32">
          <SectionHeader
            eyebrow={dict.home.programsEyebrow}
            title={dict.home.programsTitle}
            lead={dict.home.programsLead}
            action={
              <SmartLink to="/programs" locale={locale} className="btn-outline">
                {dict.nav.allPrograms}
                <Icon name="arrowRight" size={16} className="rtl:rotate-180" />
              </SmartLink>
            }
          />

          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.programs.map((program, index) => (
              <Reveal key={program.id} delay={(index % 3) * 100}>
                <ProgramCard
                  locale={locale}
                  index={index}
                  program={{
                    slug: program.slug,
                    title: t(program.title, locale),
                    tagline: t(program.tagline, locale),
                    summary: t(program.summary, locale),
                    icon: program.icon,
                    color: program.color,
                    cover: program.cover,
                    projectCount: program._count.projects,
                  }}
                />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      {/* =========================================================== Projects */}
      {data.projects.length > 0 ? (
        <section className="border-y border-line bg-surface-sunken py-24 lg:py-32">
          <div className="container-page">
            <SectionHeader
              eyebrow={dict.home.projectsEyebrow}
              title={dict.home.projectsTitle}
              lead={dict.home.projectsLead}
              action={
                <SmartLink to="/projects" locale={locale} className="btn-outline">
                  {dict.common.seeAllProjects}
                  <Icon name="arrowRight" size={16} className="rtl:rotate-180" />
                </SmartLink>
              }
            />

            <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.projects.map((project, index) => (
                <Reveal key={project.id} delay={index * 100}>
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
                      program: project.program
                        ? { title: t(project.program.title, locale) }
                        : null,
                    }}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* =========================================================== Coverage */}
      <section className="container-page py-24 lg:py-32">
        <CoverageMap coverage={coverage} locale={locale} />
      </section>

      {/* ============================================================ Stories */}
      {data.stories.length > 0 ? (
        <section className="relative overflow-hidden bg-cedar-950 py-24 text-sand-100 lg:py-32">
          <div className="grain absolute inset-0" aria-hidden />

          <div className="container-page relative">
            <div className="max-w-2xl">
              <p className="text-2xs font-semibold uppercase tracking-[0.18em] text-ember-300">
                {dict.home.storiesEyebrow}
              </p>
              <h2 className="mt-5 font-display text-headline text-sand-50">
                {dict.home.storiesTitle}
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-sand-300">{dict.home.storiesLead}</p>
            </div>

            <div className="mt-14 grid gap-8 lg:grid-cols-2">
              {data.stories.map((story, index) => (
                <Reveal key={story.id} delay={index * 120}>
                  <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
                    <div className="relative aspect-[16/9] overflow-hidden">
                      <SmartImage
                        media={story.cover}
                        locale={locale}
                        alt=""
                        className="opacity-90 transition-transform duration-700 group-hover:scale-[1.04]"
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-8">
                      <h3 className="font-display text-2xl leading-tight text-sand-50">
                        <SmartLink
                          to={`/news/${story.slug}`}
                          locale={locale}
                          className="after:absolute after:inset-0"
                        >
                          {t(story.title, locale)}
                        </SmartLink>
                      </h3>
                      <p className="mt-4 flex-1 leading-relaxed text-sand-300">
                        {t(story.excerpt, locale)}
                      </p>
                      <p className="mt-6 flex items-center gap-2 text-sm font-semibold text-ember-300">
                        {dict.common.readFullStory}
                        <Icon name="arrowRight" size={15} className="rtl:rotate-180" />
                      </p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ======================================================= Testimonials */}
      {data.testimonials.length > 0 ? (
        <section className="container-page py-24 lg:py-32">
          <SectionHeader
            eyebrow={dict.home.testimonialsEyebrow}
            title={dict.home.testimonialsTitle}
            align="center"
          />
          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {data.testimonials.map((testimonial, index) => (
              <Reveal key={testimonial.id} delay={(index % 4) * 90}>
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

      {/* ========================================================= News/Events */}
      {data.posts.length > 0 || data.events.length > 0 ? (
        <section className="border-y border-line bg-surface-sunken py-24 lg:py-32">
          <div className="container-page grid gap-16 lg:grid-cols-[1.6fr_1fr] lg:gap-20">
            {data.posts.length > 0 ? (
              <div>
                <SectionHeader
                  eyebrow={dict.home.newsEyebrow}
                  title={dict.home.newsTitle}
                  action={
                    <ArrowLink to="/news" locale={locale}>
                      {dict.common.seeAllNews}
                    </ArrowLink>
                  }
                />
                <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {data.posts.map((post, index) => (
                    <Reveal key={post.id} delay={index * 100}>
                      <PostCard
                        locale={locale}
                        post={{
                          slug: post.slug,
                          kind: post.kind,
                          title: t(post.title, locale),
                          excerpt: t(post.excerpt, locale),
                          publishedAt: post.publishedAt,
                          readingMinutes: post.readingMinutes,
                          cover: post.cover,
                          category: post.category
                            ? {
                                slug: post.category.slug,
                                name: t(post.category.name, locale),
                                color: post.category.color,
                              }
                            : null,
                        }}
                      />
                    </Reveal>
                  ))}
                </div>
              </div>
            ) : null}

            {data.events.length > 0 ? (
              <div>
                <SectionHeader eyebrow={dict.home.eventsEyebrow} title={dict.home.eventsTitle} />
                <div className="mt-10 space-y-4">
                  {data.events.map((event, index) => (
                    <Reveal key={event.id} delay={index * 90}>
                      <EventCard
                        compact
                        locale={locale}
                        event={{
                          slug: event.slug,
                          title: t(event.title, locale),
                          summary: t(event.summary, locale),
                          startAt: event.startAt,
                          isOnline: event.isOnline,
                          venueName: event.venueName ? t(event.venueName, locale) : null,
                          cover: event.cover,
                        }}
                      />
                    </Reveal>
                  ))}
                </div>
                <div className="mt-8">
                  <ArrowLink to="/events" locale={locale}>
                    {dict.common.seeAllEvents}
                  </ArrowLink>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* ========================================================== Partners */}
      {data.partners.length > 0 ? (
        <section className="container-page py-20">
          <p className="mb-10 text-center text-2xs font-semibold uppercase tracking-[0.18em] text-content-subtle">
            {dict.home.partnersTitle}
          </p>
          <PartnerMarquee
            locale={locale}
            partners={data.partners.map((partner) => ({
              id: partner.id,
              name: partner.name,
              url: partner.url,
              logo: partner.logo,
            }))}
          />
        </section>
      ) : null}

      {/* ====================================================== Get involved */}
      <section className="container-page pb-8 pt-16 lg:pb-16">
        <SectionHeader
          eyebrow={dict.home.involvedEyebrow}
          title={dict.home.involvedTitle}
          lead={dict.home.involvedLead}
          align="center"
        />

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {(
            [
              {
                icon: 'gift',
                title: dict.home.donateCardTitle,
                body: dict.home.donateCardBody,
                path: '/donate',
                accent: true,
              },
              {
                icon: 'heart',
                title: dict.home.volunteerCardTitle,
                body: dict.home.volunteerCardBody,
                path: '/get-involved/volunteer',
                accent: false,
              },
              {
                icon: 'handshake',
                title: dict.home.partnerCardTitle,
                body: dict.home.partnerCardBody,
                path: '/get-involved/partner',
                accent: false,
              },
            ] as const
          ).map((card, index) => (
            <Reveal key={card.path} delay={index * 110}>
              <SmartLink
                to={card.path}
                locale={locale}
                className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border p-8 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lift ${
                  card.accent
                    ? 'border-transparent bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                    : 'border-line bg-surface-raised'
                }`}
              >
                <span
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                    card.accent ? 'bg-white/10 text-sand-50 dark:bg-black/10' : 'bg-surface-sunken text-cedar-800 dark:text-cedar-200'
                  }`}
                >
                  <Icon name={card.icon} size={26} />
                </span>

                <h3 className="mt-8 font-display text-2xl">{card.title}</h3>
                <p className={`mt-3 flex-1 leading-relaxed ${card.accent ? 'opacity-85' : 'text-content-muted'}`}>
                  {card.body}
                </p>

                <span className="mt-8 flex items-center gap-2 text-sm font-semibold">
                  {dict.common.learnMore}
                  <Icon
                    name="arrowRight"
                    size={15}
                    className="transition-transform duration-200 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                  />
                </span>
              </SmartLink>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  )
}
