import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PostCard } from '@/components/cards'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd, Pagination } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getPosts } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, collectionPageJsonLd } from '@/lib/seo/structured-data'
import { parsePageParam } from '@/lib/utils'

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
    title: dict.nav.stories,
    description: dict.home.storiesLead,
    path: '/stories',
    locale: raw,
  })
}

/** Impact stories — the same model as the newsroom, filtered to first-person accounts. */
export default async function StoriesPage({ params, searchParams }: Props) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const query = await searchParams

  const result = await getPosts({ kind: 'STORY', page: parsePageParam(query.page), perPage: 9 })

  return (
    <>
      <PageHero
        eyebrow={dict.home.storiesEyebrow}
        title={dict.nav.stories}
        lead={dict.home.storiesLead}
        locale={locale}
        breadcrumbs={[{ name: dict.nav.stories }]}
      />

      <JsonLd
        data={[
          collectionPageJsonLd({
            name: dict.nav.stories,
            description: dict.home.storiesLead,
            path: '/stories',
            locale,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.nav.stories, path: '/stories' },
            ],
            locale,
          ),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        {result.items.length === 0 ? (
          <EmptyState icon="quote" title={dict.news.noPosts} />
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {result.items.map((post, index) => (
                <Reveal key={post.id} delay={(index % 3) * 90}>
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

            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              basePath="/stories"
              locale={locale}
            />
          </>
        )}
      </section>
    </>
  )
}
