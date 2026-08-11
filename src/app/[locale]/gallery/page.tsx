import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { AlbumCard } from '@/components/cards'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getAlbums } from '@/lib/content/queries'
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
  const albums = await getAlbums()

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
