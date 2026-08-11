import { getLatestPosts } from '@/lib/content/queries'
import { DEFAULT_LOCALE, LOCALES, resolveLocale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { getSettings, readSetting } from '@/lib/settings'
import { absoluteUrl, siteUrl, stripHtml, truncate } from '@/lib/utils'

export const revalidate = 1800

/** Escapes text for inclusion in an XML node. */
function xml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * `GET /rss.xml?locale=ar` — newsroom feed.
 *
 * One feed per language, selected by query string. Full-text `content:encoded`
 * is included alongside the summary so readers that support it show the whole
 * article without a round trip to the site.
 */
export async function GET(request: Request) {
  const locale = resolveLocale(new URL(request.url).searchParams.get('locale') ?? DEFAULT_LOCALE)

  const [posts, settings] = await Promise.all([getLatestPosts(30), getSettings()])

  const siteName = t(readSetting(settings, 'site.name'), locale)
  const description = t(readSetting(settings, 'site.description'), locale)
  const email = readSetting<string>(settings, 'contact.email', '')
  const self = `${siteUrl()}/rss.xml?locale=${locale}`

  const items = posts
    .map((post) => {
      const link = absoluteUrl(`/news/${post.slug}`, locale)
      const body = t(post.body, locale)

      return `    <item>
      <title>${xml(t(post.title, locale))}</title>
      <link>${xml(link)}</link>
      <guid isPermaLink="true">${xml(link)}</guid>
      <pubDate>${new Date(post.publishedAt ?? post.createdAt).toUTCString()}</pubDate>
      <description>${xml(truncate(stripHtml(t(post.excerpt, locale)), 400))}</description>
      <content:encoded><![CDATA[${body}]]></content:encoded>
      ${post.category ? `<category>${xml(t(post.category.name, locale))}</category>` : ''}
      ${post.author ? `<dc:creator>${xml(post.author.name)}</dc:creator>` : ''}
      ${post.cover ? `<enclosure url="${xml(`${siteUrl()}${post.cover.url}`)}" type="${xml(post.cover.mimeType)}" length="${post.cover.size}" />` : ''}
    </item>`
    })
    .join('\n')

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
     xmlns:atom="http://www.w3.org/2005/Atom"
     xmlns:content="http://purl.org/rss/1.0/modules/content/"
     xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${xml(siteName)}</title>
    <link>${xml(absoluteUrl('/news', locale))}</link>
    <description>${xml(description)}</description>
    <language>${locale}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${xml(self)}" rel="self" type="application/rss+xml" />
    ${email ? `<managingEditor>${xml(email)} (${xml(siteName)})</managingEditor>` : ''}
    <generator>Human's Duty Association</generator>
${LOCALES.filter((entry) => entry !== locale)
  .map(
    (entry) =>
      `    <atom:link rel="alternate" hreflang="${entry}" href="${xml(`${siteUrl()}/rss.xml?locale=${entry}`)}" />`,
  )
  .join('\n')}
${items}
  </channel>
</rss>`

  return new Response(feed, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800, stale-while-revalidate=3600',
    },
  })
}
