import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { GalleryLightbox } from '@/components/gallery-lightbox'
import { PageHero } from '@/components/sections/page-hero'
import { JsonLd } from '@/components/ui/primitives'
import { getAlbumBySlug, getAlbumSlugs } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, LOCALES, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'
import { formatDate } from '@/lib/utils'

export const revalidate = 600

export async function generateStaticParams() {
  const albums = await getAlbumSlugs().catch(() => [])
  return LOCALES.flatMap((locale) => albums.map((album) => ({ locale, slug: album.slug })))
}

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) return {}

  const album = await getAlbumBySlug(slug)
  if (!album) return {}

  return buildMetadata({
    title: album.metaTitle || t(album.title, raw),
    description: album.metaDescription || t(album.description, raw),
    path: `/gallery/${album.slug}`,
    locale: raw,
    image: album.cover?.url,
  })
}

export default async function AlbumPage({ params }: Props) {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  const album = await getAlbumBySlug(slug)
  if (!album) notFound()

  const images = album.images.map((entry) => ({
    id: entry.id,
    url: entry.media.url,
    alt: t(entry.media.alt, locale) || t(album.title, locale),
    caption: t(entry.caption ?? entry.media.caption, locale) || undefined,
    width: entry.media.width,
    height: entry.media.height,
    blurDataUrl: entry.media.blurDataUrl,
  }))

  const meta = [
    album.takenOn ? `${dict.gallery.takenOn} ${formatDate(album.takenOn, locale)}` : null,
    album.location ? t(album.location, locale) : null,
    `${images.length} ${dict.gallery.photos}`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <PageHero
        eyebrow={dict.gallery.title}
        title={t(album.title, locale)}
        lead={album.description ? t(album.description, locale) : undefined}
        locale={locale}
        breadcrumbs={[
          { name: dict.gallery.title, path: '/gallery' },
          { name: t(album.title, locale) },
        ]}
      >
        <p className="text-sm text-content-subtle">{meta}</p>
      </PageHero>

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.gallery.title, path: '/gallery' },
            { name: t(album.title, locale), path: `/gallery/${album.slug}` },
          ],
          locale,
        )}
      />

      <section className="container-page py-16 lg:py-24">
        {images.length > 0 ? (
          <GalleryLightbox images={images} locale={locale} />
        ) : (
          <p className="text-content-subtle">{dict.gallery.noAlbums}</p>
        )}
      </section>
    </>
  )
}
