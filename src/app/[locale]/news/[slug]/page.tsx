import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PostCard } from '@/components/cards'
import { Icon } from '@/components/icons'
import { ShareButtons } from '@/components/share-buttons'
import { Badge, Breadcrumbs, JsonLd, RichText, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { SmartImage } from '@/components/ui/smart-image'
import { labelFor, POST_KIND_OPTIONS } from '@/lib/constants'
import { getPostBySlug, getPostSlugs, getRelatedPosts } from '@/lib/content/queries'
import { prisma } from '@/lib/db'
import { getDictionary } from '@/lib/i18n'
import { isLocale, LOCALES, type Locale } from '@/lib/i18n/config'
import { t, translatedLocales } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { articleJsonLd, breadcrumbJsonLd } from '@/lib/seo/structured-data'
import { absoluteUrl, formatDate, isoDate, stripHtml } from '@/lib/utils'

export const revalidate = 300

export async function generateStaticParams() {
  const posts = await getPostSlugs().catch(() => [])
  // Only the most recent articles are pre-rendered; older ones are built on
  // first request and then cached, which keeps build time flat as the archive
  // grows.
  return LOCALES.flatMap((locale) =>
    posts.slice(0, 40).map((post) => ({ locale, slug: post.slug })),
  )
}

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) return {}

  const post = await getPostBySlug(slug)
  if (!post) return {}

  return buildMetadata({
    title: t(post.metaTitle, raw) || t(post.title, raw),
    description: t(post.metaDescription, raw) || t(post.excerpt, raw),
    path: `/news/${post.slug}`,
    locale: raw,
    image: post.cover?.url,
    imageAlt: t(post.title, raw),
    type: 'article',
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
    authors: post.author ? [post.author.name] : undefined,
    section: post.category ? t(post.category.name, raw) : undefined,
    tags: post.tags.map((entry) => t(entry.tag.name, raw)),
    noindex: post.noindex,
    canonicalOverride: post.canonicalUrl,
    availableLocales: translatedLocales(post.title, post.excerpt, post.body),
  })
}

export default async function PostPage({ params }: Props) {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  const post = await getPostBySlug(slug)
  if (!post) notFound()

  const related = await getRelatedPosts(post.id, post.categoryId, 3)

  // View counting is fire-and-forget: it must not delay the response, and a
  // lost increment matters far less than a slow article.
  void prisma.post
    .update({ where: { id: post.id }, data: { views: { increment: 1 } } })
    .catch(() => undefined)

  const body = t(post.body, locale)
  const byline = post.bylineOverride || post.author?.name
  const url = absoluteUrl(`/news/${post.slug}`, locale)

  return (
    <>
      <JsonLd
        data={[
          articleJsonLd({
            headline: t(post.title, locale),
            description: t(post.excerpt, locale),
            path: `/news/${post.slug}`,
            locale,
            image: post.cover?.url,
            publishedAt: post.publishedAt,
            updatedAt: post.updatedAt,
            authorName: byline,
            section: post.category ? t(post.category.name, locale) : null,
            keywords: post.tags.map((entry) => t(entry.tag.name, locale)),
            wordCount: stripHtml(body).split(/\s+/).filter(Boolean).length,
            isPressRelease: post.kind === 'PRESS' || post.kind === 'NEWS',
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.news.title, path: '/news' },
              { name: t(post.title, locale), path: `/news/${post.slug}` },
            ],
            locale,
          ),
        ]}
      />

      <article>
        {/* Header */}
        <header className="border-b border-line">
          <div className="container-page py-12 lg:py-16">
            <Breadcrumbs
              items={[
                { name: dict.common.home, path: '/' },
                { name: dict.news.title, path: '/news' },
                { name: t(post.title, locale) },
              ]}
              locale={locale}
              className="mb-8"
            />

            <div className="max-w-4xl">
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone="accent">{labelFor(POST_KIND_OPTIONS, post.kind)}</Badge>
                {post.category ? (
                  <SmartLink to={`/news?category=${post.category.slug}`} locale={locale}>
                    <Badge>{t(post.category.name, locale)}</Badge>
                  </SmartLink>
                ) : null}
              </div>

              <h1 className="mt-6 font-display text-display text-content">{t(post.title, locale)}</h1>

              <p className="mt-6 text-xl leading-relaxed text-content-muted">
                {t(post.excerpt, locale)}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-content-subtle">
                {byline ? (
                  <span className="flex items-center gap-2">
                    <Icon name="user" size={15} />
                    {byline}
                  </span>
                ) : null}
                {post.publishedAt ? (
                  <time dateTime={isoDate(post.publishedAt)} className="flex items-center gap-2">
                    <Icon name="calendar" size={15} />
                    {formatDate(post.publishedAt, locale)}
                  </time>
                ) : null}
                <span className="flex items-center gap-2">
                  <Icon name="clock" size={15} />
                  {post.readingMinutes} {dict.common.minuteRead}
                </span>
                {post.location ? (
                  <span className="flex items-center gap-2">
                    <Icon name="pin" size={15} />
                    {post.location}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        {/* Cover */}
        {post.cover ? (
          <div className="container-page py-10">
            <figure className="relative aspect-[21/9] overflow-hidden rounded-3xl bg-surface-sunken">
              <SmartImage media={post.cover} locale={locale} priority sizes="100vw" />
            </figure>
            {t(post.cover.caption, locale) ? (
              <figcaption className="mt-3 text-sm text-content-subtle">
                {t(post.cover.caption, locale)}
                {post.cover.credit ? ` — ${post.cover.credit}` : ''}
              </figcaption>
            ) : null}
          </div>
        ) : null}

        {/* Body */}
        <div className="container-page pb-16 pt-6 lg:pb-24">
          <div className="mx-auto max-w-[70ch]">
            <RichText html={body} />

            {post.tags.length > 0 ? (
              <ul className="mt-12 flex flex-wrap gap-2 border-t border-line pt-8">
                {post.tags.map((entry) => (
                  <li key={entry.tagId}>
                    <SmartLink to={`/news?tag=${entry.tag.slug}`} locale={locale}>
                      <Badge>#{t(entry.tag.name, locale)}</Badge>
                    </SmartLink>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-10 border-t border-line pt-8">
              <ShareButtons url={url} title={t(post.title, locale)} locale={locale} />
            </div>

            {post.author?.bio ? (
              <div className="mt-12 flex gap-5 rounded-3xl border border-line bg-surface-sunken p-8">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-surface-raised">
                  <SmartImage media={post.author.avatar} locale={locale} alt="" sizes="64px" />
                </div>
                <div>
                  <p className="font-display text-lg text-content">{post.author.name}</p>
                  {post.author.jobTitle ? (
                    <p className="text-sm text-ember-600 dark:text-ember-400">
                      {t(post.author.jobTitle, locale)}
                    </p>
                  ) : null}
                  <p className="mt-3 text-sm leading-relaxed text-content-muted">
                    {t(post.author.bio, locale)}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </article>

      {/* Related */}
      {related.length > 0 ? (
        <section className="border-t border-line bg-surface-sunken py-20 lg:py-28">
          <div className="container-page">
            <h2 className="font-display text-title text-content">{dict.news.relatedPosts}</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.map((entry, index) => (
                <Reveal key={entry.id} delay={index * 90}>
                  <PostCard
                    locale={locale}
                    post={{
                      slug: entry.slug,
                      kind: entry.kind,
                      title: t(entry.title, locale),
                      excerpt: t(entry.excerpt, locale),
                      publishedAt: entry.publishedAt,
                      readingMinutes: entry.readingMinutes,
                      cover: entry.cover,
                      category: entry.category
                        ? {
                            slug: entry.category.slug,
                            name: t(entry.category.name, locale),
                            color: entry.category.color,
                          }
                        : null,
                    }}
                  />
                </Reveal>
              ))}
            </div>

            <div className="mt-12">
              <SmartLink to="/news" locale={locale} className="btn-outline">
                <Icon name="arrowLeft" size={16} className="rtl:rotate-180" />
                {dict.news.backToNews}
              </SmartLink>
            </div>
          </div>
        </section>
      ) : null}
    </>
  )
}
