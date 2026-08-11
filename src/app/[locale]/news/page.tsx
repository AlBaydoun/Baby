import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PostCard } from '@/components/cards'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd, Pagination, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { POST_KIND_OPTIONS } from '@/lib/constants'
import { getCategories, getPosts } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, collectionPageJsonLd, itemListJsonLd } from '@/lib/seo/structured-data'
import { cn, parsePageParam } from '@/lib/utils'

export const revalidate = 180

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const dict = getDictionary(raw)

  return buildMetadata({
    title: dict.news.title,
    description: dict.news.lead,
    path: '/news',
    locale: raw,
  })
}

export default async function NewsPage({ params, searchParams }: Props) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const query = await searchParams

  const single = (key: string) => {
    const value = query[key]
    return Array.isArray(value) ? value[0] : value
  }

  const kind = single('kind')
  const category = single('category')
  const page = parsePageParam(query.page)

  const [result, categories] = await Promise.all([
    getPosts({ kind, category, page, perPage: 9 }),
    getCategories('POST'),
  ])

  // The lead story only makes sense on an unfiltered first page — promoting an
  // article above a filtered list would misrepresent what the filter returned.
  const showFeature = page === 1 && !kind && !category && result.items.length > 0
  const [feature, ...rest] = showFeature ? result.items : []
  const grid = showFeature ? rest : result.items

  const chipHref = (key: string, value?: string) => {
    const next = new URLSearchParams()
    if (key !== 'kind' && kind) next.set('kind', kind)
    if (key !== 'category' && category) next.set('category', category)
    if (value) next.set(key, value)
    const suffix = next.toString()
    return `/news${suffix ? `?${suffix}` : ''}`
  }

  return (
    <>
      <PageHero
        eyebrow={dict.nav.media}
        title={dict.news.title}
        lead={dict.news.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.news.title }]}
      />

      <JsonLd
        data={[
          collectionPageJsonLd({
            name: dict.news.title,
            description: dict.news.lead,
            path: '/news',
            locale,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.news.title, path: '/news' },
            ],
            locale,
          ),
          itemListJsonLd({
            name: dict.news.title,
            path: '/news',
            locale,
            items: result.items.map((post) => ({
              name: t(post.title, locale),
              path: `/news/${post.slug}`,
            })),
          }),
        ]}
      />

      <section className="container-page py-16 lg:py-24">
        <div className="flex flex-col gap-6 border-b border-line pb-8 lg:flex-row lg:items-center lg:justify-between">
          <ul className="flex flex-wrap gap-2">
            <Chip href={chipHref('kind')} active={!kind} locale={locale}>
              {dict.common.all}
            </Chip>
            {POST_KIND_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                href={chipHref('kind', option.value)}
                active={kind === option.value}
                locale={locale}
              >
                {option.label}
              </Chip>
            ))}
          </ul>

          {categories.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {categories.map((entry) => (
                <Chip
                  key={entry.id}
                  href={chipHref('category', entry.slug)}
                  active={category === entry.slug}
                  locale={locale}
                >
                  {t(entry.name, locale)}
                </Chip>
              ))}
            </ul>
          ) : null}
        </div>

        {result.items.length === 0 ? (
          <div className="mt-12">
            <EmptyState
              icon="newspaper"
              title={dict.news.noPosts}
              message={dict.common.noResultsHint}
            />
          </div>
        ) : (
          <>
            {feature ? (
              <Reveal className="mt-12">
                <PostCard
                  featured
                  locale={locale}
                  post={{
                    slug: feature.slug,
                    kind: feature.kind,
                    title: t(feature.title, locale),
                    excerpt: t(feature.excerpt, locale),
                    publishedAt: feature.publishedAt,
                    readingMinutes: feature.readingMinutes,
                    cover: feature.cover,
                    category: feature.category
                      ? {
                          slug: feature.category.slug,
                          name: t(feature.category.name, locale),
                          color: feature.category.color,
                        }
                      : null,
                  }}
                />
              </Reveal>
            ) : null}

            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {grid.map((post, index) => (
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
              basePath="/news"
              locale={locale}
              query={{ kind, category }}
            />
          </>
        )}
      </section>
    </>
  )
}

function Chip({
  href,
  active,
  locale,
  children,
}: {
  href: string
  active: boolean
  locale: Locale
  children: React.ReactNode
}) {
  return (
    <li>
      <SmartLink
        to={href}
        locale={locale}
        className={cn(
          'inline-block rounded-full border px-4 py-2 text-sm font-medium transition-colors',
          active
            ? 'border-cedar-700 bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
            : 'border-line text-content-muted hover:border-line-strong hover:text-content',
        )}
      >
        {children}
      </SmartLink>
    </li>
  )
}
