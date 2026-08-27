import { Icon, PROGRAM_ICONS } from '@/components/icons'
import { SmartImage, type MediaLike } from '@/components/ui/smart-image'
import { Badge, SmartLink } from '@/components/ui/primitives'
import { governorateByKey, labelFor, POST_KIND_OPTIONS, PROJECT_PHASE_OPTIONS } from '@/lib/constants'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { cn, formatDate, formatNumber, isoDate, truncate } from '@/lib/utils'

/**
 * Listing cards.
 *
 * Server components throughout — none of them holds state, so none needs to
 * ship JavaScript. The hover treatment is a CSS-only image scale plus a lift,
 * which keeps a grid of thirty cards free of per-card event handlers.
 */

// --- Article ---------------------------------------------------------------

type PostLike = {
  slug: string
  kind: string
  title: string
  excerpt: string
  publishedAt: Date | null
  readingMinutes: number
  cover?: MediaLike
  category?: { slug: string; name: string; color: string | null } | null
  author?: { name: string } | null
}

export function PostCard({
  post,
  locale,
  featured = false,
}: {
  post: PostLike
  locale: Locale
  featured?: boolean
}) {
  const dict = getDictionary(locale)

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface-raised transition-all duration-500 ease-entrance hover:-translate-y-1 hover:shadow-lift',
        featured && 'md:flex-row',
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden bg-surface-sunken',
          featured ? 'aspect-[16/10] md:aspect-auto md:w-1/2' : 'aspect-[16/10]',
        )}
      >
        <SmartImage
          media={post.cover}
          locale={locale}
          alt=""
          className="transition-transform duration-700 ease-entrance group-hover:scale-[1.04]"
          sizes={featured ? '(max-width: 768px) 100vw, 50vw' : '(max-width: 768px) 100vw, 33vw'}
        />
        {post.category ? (
          <span className="absolute start-4 top-4 rounded-full bg-surface/90 px-3 py-1.5 text-2xs font-semibold uppercase tracking-wider text-content backdrop-blur">
            {post.category.name}
          </span>
        ) : null}
      </div>

      <div className={cn('flex flex-1 flex-col p-6', featured && 'md:justify-center md:p-10')}>
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs font-medium uppercase tracking-wider text-content-subtle">
          <span>{labelFor(POST_KIND_OPTIONS, post.kind)}</span>
          {post.publishedAt ? (
            <>
              <span aria-hidden>·</span>
              <time dateTime={isoDate(post.publishedAt)}>{formatDate(post.publishedAt, locale)}</time>
            </>
          ) : null}
          <span aria-hidden>·</span>
          <span>
            {post.readingMinutes} {dict.common.minuteRead}
          </span>
        </div>

        <h3
          className={cn(
            'font-display leading-tight text-content',
            featured ? 'text-3xl md:text-4xl' : 'text-xl',
          )}
        >
          <SmartLink to={`/news/${post.slug}`} locale={locale} className="after:absolute after:inset-0">
            {post.title}
          </SmartLink>
        </h3>

        <p className={cn('mt-3 leading-relaxed text-content-muted', featured ? 'text-lg' : 'text-sm')}>
          {truncate(post.excerpt, featured ? 220 : 140)}
        </p>

        <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-cedar-800 dark:text-cedar-200">
          {dict.common.readMore}
          <Icon
            name="arrowRight"
            size={15}
            className="transition-transform duration-200 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
          />
        </div>
      </div>
    </article>
  )
}

// --- Programme -------------------------------------------------------------

export function ProgramCard({
  program,
  locale,
  index = 0,
}: {
  program: {
    slug: string
    title: string
    tagline: string
    summary: string
    icon: string
    color: string
    cover?: MediaLike
    projectCount?: number
  }
  locale: Locale
  index?: number
}) {
  const dict = getDictionary(locale)
  const iconName = PROGRAM_ICONS[program.icon] ?? 'hands'

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface-raised transition-all duration-500 ease-entrance hover:-translate-y-1.5 hover:border-line-strong hover:shadow-lift">
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-sunken">
        <SmartImage
          media={program.cover}
          locale={locale}
          alt=""
          className="transition-transform duration-700 ease-entrance group-hover:scale-[1.05]"
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
        />
        <div
          className="absolute inset-0 opacity-70 mix-blend-multiply transition-opacity duration-500 group-hover:opacity-50"
          style={{ background: `linear-gradient(160deg, ${program.color}E6, transparent 65%)` }}
          aria-hidden
        />
        <span className="absolute bottom-4 start-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface/90 text-cedar-900 backdrop-blur dark:text-cedar-100">
          <Icon name={iconName} size={24} />
        </span>
        <span className="absolute end-4 top-4 font-display text-4xl text-white/25">
          {String(index + 1).padStart(2, '0')}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-2xl leading-tight text-content">
          <SmartLink
            to={`/programs/${program.slug}`}
            locale={locale}
            className="after:absolute after:inset-0"
          >
            {program.title}
          </SmartLink>
        </h3>
        <p className="mt-1.5 text-sm font-medium text-ember-600 dark:text-ember-400">
          {program.tagline}
        </p>
        <p className="mt-4 flex-1 text-sm leading-relaxed text-content-muted">
          {truncate(program.summary, 160)}
        </p>

        <div className="mt-6 flex items-center justify-between border-t border-line pt-5">
          {typeof program.projectCount === 'number' ? (
            <span className="text-sm text-content-subtle">
              {formatNumber(program.projectCount, locale)} {dict.nav.projects.toLowerCase()}
            </span>
          ) : (
            <span />
          )}
          <span className="flex items-center gap-2 text-sm font-semibold text-cedar-800 dark:text-cedar-200">
            {dict.common.viewProgram}
            <Icon
              name="arrowRight"
              size={15}
              className="transition-transform duration-200 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
            />
          </span>
        </div>
      </div>
    </article>
  )
}

// --- Project ---------------------------------------------------------------

export function ProjectCard({
  project,
  locale,
}: {
  project: {
    slug: string
    title: string
    summary: string
    phase: string
    governorate: string | null
    beneficiaries: number
    startDate: Date | null
    cover?: MediaLike
    program?: { title: string } | null
  }
  locale: Locale
}) {
  const dict = getDictionary(locale)
  const governorate = governorateByKey(project.governorate)

  const phaseTone =
    project.phase === 'ONGOING'
      ? 'success'
      : project.phase === 'PLANNED'
        ? 'info'
        : project.phase === 'SUSPENDED'
          ? 'warning'
          : 'neutral'

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface-raised transition-all duration-500 ease-entrance hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[3/2] overflow-hidden bg-surface-sunken">
        <SmartImage
          media={project.cover}
          locale={locale}
          alt=""
          className="transition-transform duration-700 ease-entrance group-hover:scale-[1.04]"
          sizes="(max-width: 768px) 100vw, 33vw"
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-cedar-950/70 to-transparent" aria-hidden />
        <Badge tone={phaseTone} className="absolute start-4 top-4 bg-surface/90 backdrop-blur">
          {labelFor(PROJECT_PHASE_OPTIONS, project.phase)}
        </Badge>
        {governorate ? (
          <span className="absolute bottom-4 start-4 flex items-center gap-1.5 text-sm font-medium text-white">
            <Icon name="pin" size={15} />
            {t(governorate.name, locale)}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-6">
        {project.program ? (
          <p className="mb-2 text-2xs font-semibold uppercase tracking-wider text-ember-600 dark:text-ember-400">
            {project.program.title}
          </p>
        ) : null}

        <h3 className="font-display text-xl leading-tight text-content">
          <SmartLink
            to={`/projects/${project.slug}`}
            locale={locale}
            className="after:absolute after:inset-0"
          >
            {project.title}
          </SmartLink>
        </h3>

        <p className="mt-3 flex-1 text-sm leading-relaxed text-content-muted">
          {truncate(project.summary, 140)}
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm">
          {/* Zero means the count has not been made, so the pair is dropped
              rather than shown as a project that reached nobody. */}
          {project.beneficiaries > 0 ? (
            <div>
              <dt className="text-2xs uppercase tracking-wider text-content-subtle">
                {dict.projects.beneficiaries}
              </dt>
              <dd className="mt-1 font-display text-lg tabular-nums text-content">
                {formatNumber(project.beneficiaries, locale)}
              </dd>
            </div>
          ) : null}
          {project.startDate ? (
            <div>
              <dt className="text-2xs uppercase tracking-wider text-content-subtle">
                {dict.projects.timeline}
              </dt>
              <dd className="mt-1 font-display text-lg text-content">
                {formatDate(project.startDate, locale, { year: 'numeric' })}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
    </article>
  )
}

// --- Event -----------------------------------------------------------------

export function EventCard({
  event,
  locale,
  compact = false,
}: {
  event: {
    slug: string
    title: string
    summary: string
    startAt: Date
    isOnline: boolean
    venueName: string | null
    cover?: MediaLike
  }
  locale: Locale
  compact?: boolean
}) {
  const dict = getDictionary(locale)
  const day = formatDate(event.startAt, locale, { day: 'numeric' })
  const month = formatDate(event.startAt, locale, { month: 'short' })

  if (compact) {
    return (
      <article className="group relative flex items-start gap-5 rounded-2xl border border-line bg-surface-raised p-5 transition-all hover:border-line-strong hover:shadow-soft">
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950">
          <span className="font-display text-2xl leading-none">{day}</span>
          <span className="mt-1 text-2xs uppercase tracking-wider">{month}</span>
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-lg leading-tight text-content">
            <SmartLink
              to={`/events/${event.slug}`}
              locale={locale}
              className="after:absolute after:inset-0"
            >
              {event.title}
            </SmartLink>
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-content-subtle">
            <Icon name={event.isOnline ? 'globe' : 'pin'} size={14} />
            {event.isOnline ? dict.events.online : (event.venueName ?? dict.events.inPerson)}
          </p>
        </div>
      </article>
    )
  }

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface-raised transition-all duration-500 ease-entrance hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-sunken">
        <SmartImage
          media={event.cover}
          locale={locale}
          alt=""
          className="transition-transform duration-700 group-hover:scale-[1.04]"
          sizes="(max-width: 768px) 100vw, 33vw"
        />
        <div className="absolute end-4 top-4 flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-surface/95 text-content backdrop-blur">
          <span className="font-display text-2xl leading-none">{day}</span>
          <span className="mt-0.5 text-2xs uppercase tracking-wider text-content-subtle">{month}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <p className="mb-2 flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-ember-600 dark:text-ember-400">
          <Icon name={event.isOnline ? 'globe' : 'pin'} size={13} />
          {event.isOnline ? dict.events.online : (event.venueName ?? dict.events.inPerson)}
        </p>

        <h3 className="font-display text-xl leading-tight text-content">
          <SmartLink
            to={`/events/${event.slug}`}
            locale={locale}
            className="after:absolute after:inset-0"
          >
            {event.title}
          </SmartLink>
        </h3>

        <p className="mt-3 flex-1 text-sm leading-relaxed text-content-muted">
          {truncate(event.summary, 130)}
        </p>

        <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-cedar-800 dark:text-cedar-200">
          {dict.events.register}
          <Icon name="arrowRight" size={15} className="rtl:rotate-180" />
        </p>
      </div>
    </article>
  )
}

// --- Team ------------------------------------------------------------------

export function TeamCard({
  member,
  locale,
}: {
  member: {
    slug: string
    name: string
    role: string
    bio: string | null
    email: string | null
    linkedin: string | null
    photo?: MediaLike
  }
  locale: Locale
}) {
  return (
    <article className="group text-center">
      <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-3xl bg-surface-sunken">
        <SmartImage
          media={member.photo}
          locale={locale}
          alt={member.name}
          className="transition-transform duration-700 ease-entrance group-hover:scale-[1.04]"
          sizes="(max-width: 640px) 50vw, 25vw"
        />
      </div>

      <h3 className="mt-5 font-display text-lg text-content">{member.name}</h3>
      <p className="mt-1 text-sm text-ember-600 dark:text-ember-400">{member.role}</p>

      {member.bio ? (
        <p className="mt-3 text-sm leading-relaxed text-content-muted">{truncate(member.bio, 130)}</p>
      ) : null}

      {member.email || member.linkedin ? (
        <div className="mt-4 flex items-center justify-center gap-2">
          {member.email ? (
            <a
              href={`mailto:${member.email}`}
              aria-label={`Email ${member.name}`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-content-muted transition-colors hover:border-cedar-600 hover:text-cedar-700"
            >
              <Icon name="mail" size={15} />
            </a>
          ) : null}
          {member.linkedin ? (
            <a
              href={member.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${member.name} on LinkedIn`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-content-muted transition-colors hover:border-cedar-600 hover:text-cedar-700"
            >
              <Icon name="link" size={15} />
            </a>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

// --- Testimonial -----------------------------------------------------------

export function TestimonialCard({
  testimonial,
  locale,
}: {
  testimonial: {
    quote: string
    authorName: string
    authorRole: string | null
    photo?: MediaLike
  }
  locale: Locale
}) {
  return (
    <figure className="flex h-full flex-col rounded-3xl border border-line bg-surface-raised p-8">
      <Icon name="quote" size={28} className="text-ember-400" />
      <blockquote className="mt-5 flex-1 font-display text-xl leading-relaxed text-content">
        {testimonial.quote}
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-4 border-t border-line pt-6">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-surface-sunken">
          <SmartImage media={testimonial.photo} locale={locale} alt="" sizes="48px" />
        </div>
        <div>
          <p className="font-semibold text-content">{testimonial.authorName}</p>
          {testimonial.authorRole ? (
            <p className="text-sm text-content-subtle">{testimonial.authorRole}</p>
          ) : null}
        </div>
      </figcaption>
    </figure>
  )
}

// --- Publication -----------------------------------------------------------

export function ResourceCard({
  resource,
  locale,
}: {
  resource: {
    slug: string
    title: string
    description: string | null
    kind: string
    year: number | null
    downloads: number
    file?: { url: string } | null
    externalUrl: string | null
    cover?: MediaLike
  }
  locale: Locale
}) {
  const dict = getDictionary(locale)
  const url = resource.externalUrl ?? resource.file?.url

  return (
    <article
      id={resource.slug}
      className="group flex gap-5 rounded-3xl border border-line bg-surface-raised p-5 transition-all hover:border-line-strong hover:shadow-soft"
    >
      <div className="relative aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-xl bg-surface-sunken">
        <SmartImage media={resource.cover} locale={locale} alt="" sizes="96px" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2 text-2xs font-semibold uppercase tracking-wider text-content-subtle">
          <span>{resource.kind.replace(/_/g, ' ')}</span>
          {resource.year ? (
            <>
              <span aria-hidden>·</span>
              <span>{resource.year}</span>
            </>
          ) : null}
        </div>

        <h3 className="mt-2 font-display text-lg leading-tight text-content">{resource.title}</h3>

        {resource.description ? (
          <p className="mt-2 flex-1 text-sm leading-relaxed text-content-muted">
            {truncate(resource.description, 120)}
          </p>
        ) : null}

        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="mt-4 inline-flex w-fit items-center gap-2 text-sm font-semibold text-cedar-800 transition-colors hover:text-ember-600 dark:text-cedar-200"
          >
            <Icon name="download" size={15} />
            {dict.common.download}
          </a>
        ) : null}
      </div>
    </article>
  )
}

// --- Vacancy ---------------------------------------------------------------

export function JobCard({
  job,
  locale,
}: {
  job: {
    slug: string
    title: string
    department: string
    employment: string
    workMode: string
    location: string
    deadline: Date | null
  }
  locale: Locale
}) {
  const dict = getDictionary(locale)

  return (
    <article className="group relative flex flex-col gap-4 rounded-3xl border border-line bg-surface-raised p-6 transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h3 className="font-display text-xl leading-tight text-content">
          <SmartLink
            to={`/get-involved/careers/${job.slug}`}
            locale={locale}
            className="after:absolute after:inset-0"
          >
            {job.title}
          </SmartLink>
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-content-muted">
          <span className="flex items-center gap-1.5">
            <Icon name="briefcase" size={14} />
            {job.department}
          </span>
          <span className="flex items-center gap-1.5">
            <Icon name="pin" size={14} />
            {job.location}
          </span>
          <span className="flex items-center gap-1.5">
            <Icon name="clock" size={14} />
            {job.employment.replace(/_/g, ' ').toLowerCase()}
          </span>
          {job.deadline ? (
            <span className="flex items-center gap-1.5">
              <Icon name="calendar" size={14} />
              {dict.careers.deadline}: {formatDate(job.deadline, locale)}
            </span>
          ) : null}
        </div>
      </div>

      <span className="btn-outline btn-sm shrink-0 self-start sm:self-auto">
        {dict.careers.applyNow}
        <Icon name="arrowRight" size={14} className="rtl:rotate-180" />
      </span>
    </article>
  )
}

// --- Album -----------------------------------------------------------------

export function AlbumCard({
  album,
  locale,
}: {
  album: {
    slug: string
    title: string
    description: string | null
    takenOn: Date | null
    imageCount: number
    cover?: MediaLike
  }
  locale: Locale
}) {
  const dict = getDictionary(locale)

  return (
    <article className="group relative overflow-hidden rounded-3xl bg-cedar-950">
      <div className="relative aspect-[4/3] overflow-hidden">
        <SmartImage
          media={album.cover}
          locale={locale}
          alt=""
          className="opacity-90 transition-all duration-700 ease-entrance group-hover:scale-[1.05] group-hover:opacity-100"
          sizes="(max-width: 768px) 100vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-cedar-950 via-cedar-950/30 to-transparent" aria-hidden />
      </div>

      <div className="absolute inset-x-0 bottom-0 p-6">
        <p className="text-2xs font-semibold uppercase tracking-wider text-ember-300">
          {album.imageCount} {dict.gallery.photos}
        </p>
        <h3 className="mt-2 font-display text-2xl leading-tight text-sand-50">
          <SmartLink
            to={`/gallery/${album.slug}`}
            locale={locale}
            className="after:absolute after:inset-0"
          >
            {album.title}
          </SmartLink>
        </h3>
        {album.takenOn ? (
          <p className="mt-1.5 text-sm text-sand-300">{formatDate(album.takenOn, locale)}</p>
        ) : null}
      </div>
    </article>
  )
}
