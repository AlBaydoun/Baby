import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Icon } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { VideoPlayer } from '@/components/video-player'
import { EmptyState, JsonLd, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getVideos } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { youtubeId, videoObjectJsonLd } from '@/lib/media/youtube'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, collectionPageJsonLd } from '@/lib/seo/structured-data'
import { formatDate, stripHtml, truncate } from '@/lib/utils'

export const revalidate = 600

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const dict = getDictionary(raw)

  return buildMetadata({
    title: dict.media.videosTitle,
    description: dict.media.videosLead,
    path: '/gallery/videos',
    locale: raw,
  })
}

export default async function VideosPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  // A row whose URL cannot be parsed is dropped rather than rendered as an
  // empty player — the admin accepts any YouTube URL shape, but a typo is
  // still possible.
  const videos = (await getVideos())
    .map((video) => ({ ...video, ytId: youtubeId(video.youtubeUrl) }))
    .filter((video): video is typeof video & { ytId: string } => Boolean(video.ytId))

  const [lead, ...rest] = videos

  return (
    <>
      <PageHero
        eyebrow={dict.gallery.title}
        title={dict.media.videosTitle}
        lead={dict.media.videosLead}
        locale={locale}
        breadcrumbs={[
          { name: dict.gallery.title, path: '/gallery' },
          { name: dict.media.videosTitle },
        ]}
      />

      <JsonLd
        data={[
          collectionPageJsonLd({
            name: dict.media.videosTitle,
            description: dict.media.videosLead,
            path: '/gallery/videos',
            locale,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.gallery.title, path: '/gallery' },
              { name: dict.media.videosTitle, path: '/gallery/videos' },
            ],
            locale,
          ),
          ...videos.slice(0, 12).map((video) =>
            videoObjectJsonLd({
              name: t(video.title, locale),
              description: truncate(stripHtml(t(video.description, locale)), 300) || t(video.title, locale),
              id: video.ytId,
              uploadDate: video.recordedOn ?? video.createdAt,
              thumbnailUrl: video.poster?.url,
            }),
          ),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        {videos.length === 0 ? (
          <EmptyState icon="eye" title={dict.media.noVideos} />
        ) : (
          <div className="space-y-16">
            {/* The first video runs full width — a wall of equal thumbnails
                gives a visitor no idea where to start. */}
            {lead ? (
              <Reveal>
                <article className="mx-auto max-w-4xl">
                  <VideoPlayer
                    youtubeId={lead.ytId}
                    title={t(lead.title, locale)}
                    posterUrl={lead.poster?.url}
                    posterBlur={lead.poster?.blurDataUrl}
                    locale={locale}
                  />
                  <VideoMeta video={lead} locale={locale} large />
                </article>
              </Reveal>
            ) : null}

            {rest.length > 0 ? (
              <div className="grid gap-10 md:grid-cols-2">
                {rest.map((video, index) => (
                  <Reveal key={video.id} delay={(index % 2) * 90}>
                    <article>
                      <VideoPlayer
                        youtubeId={video.ytId}
                        title={t(video.title, locale)}
                        posterUrl={video.poster?.url}
                        posterBlur={video.poster?.blurDataUrl}
                        locale={locale}
                      />
                      <VideoMeta video={video} locale={locale} />
                    </article>
                  </Reveal>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </section>
    </>
  )
}

type VideoRow = Awaited<ReturnType<typeof getVideos>>[number]

function VideoMeta({
  video,
  locale,
  large = false,
}: {
  video: VideoRow
  locale: Locale
  large?: boolean
}) {
  const dict = getDictionary(locale)

  const facts = [
    video.recordedOn
      ? `${dict.media.recorded} ${formatDate(video.recordedOn, locale, { year: 'numeric', month: 'long' })}`
      : null,
    video.location ? t(video.location, locale) : null,
    video.durationLabel,
  ].filter(Boolean)

  return (
    <div className="mt-5">
      <h2
        className={
          large
            ? 'font-display text-2xl leading-tight text-content md:text-3xl'
            : 'font-display text-xl leading-tight text-content'
        }
      >
        {t(video.title, locale)}
      </h2>

      {facts.length > 0 ? (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-content-subtle">
          {facts.map((fact, index) => (
            <span key={index} className="flex items-center gap-1.5">
              {index > 0 ? <span aria-hidden>·</span> : null}
              {fact}
            </span>
          ))}
        </p>
      ) : null}

      {video.description ? (
        <p className="mt-3 leading-relaxed text-content-muted">{t(video.description, locale)}</p>
      ) : null}

      {video.project ? (
        <SmartLink
          to={`/projects/${video.project.slug}`}
          locale={locale}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-cedar-800 hover:text-ember-600 dark:text-cedar-200"
        >
          {t(video.project.title, locale)}
          <Icon name="arrowRight" size={14} className="rtl:rotate-180" />
        </SmartLink>
      ) : null}
    </div>
  )
}
