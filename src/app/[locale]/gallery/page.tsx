import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { AlbumCard } from '@/components/cards'
import { Icon, type IconName } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getAlbums, getBeforeAfters, getVideos } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, collectionPageJsonLd } from '@/lib/seo/structured-data'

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
    title: dict.gallery.title,
    description: dict.gallery.lead,
    path: '/gallery',
    locale: raw,
  })
}

export default async function GalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const [albums, videos, comparisons] = await Promise.all([
    getAlbums(),
    getVideos(),
    getBeforeAfters(),
  ])

  // Two entry points shown above the albums, each only when it has something
  // behind it — an empty section is worse than no section.
  type Collection = { icon: IconName; title: string; lead: string; count: number; path: string }

  const collections: Collection[] = (
    [
      {
        icon: 'image',
        title: dict.media.beforeAfterTitle,
        lead: dict.media.beforeAfterLead,
        count: comparisons.length,
        path: '/gallery/before-after',
      },
      {
        icon: 'eye',
        title: dict.media.videosTitle,
        lead: dict.media.videosLead,
        count: videos.length,
        path: '/gallery/videos',
      },
    ] satisfies Collection[]
  ).filter((entry) => entry.count > 0)

  return (
    <>
      <PageHero
        eyebrow={dict.nav.media}
        title={dict.gallery.title}
        lead={dict.gallery.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.gallery.title }]}
      />

      <JsonLd
        data={[
          collectionPageJsonLd({
            name: dict.gallery.title,
            description: dict.gallery.lead,
            path: '/gallery',
            locale,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.gallery.title, path: '/gallery' },
            ],
            locale,
          ),
        ]}
      />

      {collections.length > 0 ? (
        <section className="container-page pt-16 lg:pt-24">
          <div className="grid gap-6 md:grid-cols-2">
            {collections.map((entry, index) => (
              <Reveal key={entry.path} delay={index * 90}>
                <SmartLink
                  to={entry.path}
                  locale={locale}
                  className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface-raised p-8 transition-all duration-300 hover:-translate-y-1 hover:border-line-strong hover:shadow-lift"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cedar-50 text-cedar-800 dark:bg-cedar-900/50 dark:text-cedar-200">
                    <Icon name={entry.icon} size={26} />
                  </span>

                  <h2 className="mt-8 font-display text-2xl text-content">{entry.title}</h2>
                  <p className="mt-3 flex-1 leading-relaxed text-content-muted">{entry.lead}</p>

                  <span className="mt-8 flex items-center gap-2 text-sm font-semibold text-cedar-800 dark:text-cedar-200">
                    {entry.count} · {dict.common.viewAll}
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
      ) : null}

      <section className="container-page py-16 lg:py-24">
        {albums.length === 0 ? (
          <EmptyState icon="image" title={dict.gallery.noAlbums} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {albums.map((album, index) => (
              <Reveal key={album.id} delay={(index % 3) * 90}>
                <AlbumCard
                  locale={locale}
                  album={{
                    slug: album.slug,
                    title: t(album.title, locale),
                    description: album.description ? t(album.description, locale) : null,
                    takenOn: album.takenOn,
                    imageCount: album._count.images,
                    cover: album.cover,
                  }}
                />
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
