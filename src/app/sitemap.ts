import type { MetadataRoute } from 'next'

import {
  getAlbumSlugs,
  getEventSlugs,
  getJobSlugs,
  getPageSlugs,
  getPostSlugs,
  getProgramSlugs,
  getProjectSlugs,
} from '@/lib/content/queries'
import { LOCALES, LOCALE_META, DEFAULT_LOCALE } from '@/lib/i18n/config'
import { absoluteUrl } from '@/lib/utils'

export const revalidate = 3600

type Entry = {
  path: string
  lastModified?: Date
  changeFrequency?: MetadataRoute.Sitemap[number]['changeFrequency']
  priority?: number
}

/**
 * Multilingual sitemap.
 *
 * Every URL is emitted once per locale, and each entry carries `alternates` for
 * the other two. That is what tells a search engine the three URLs are the same
 * page in different languages rather than three competing pages — without it,
 * translated sites routinely cannibalise their own rankings.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths: Entry[] = [
    { path: '/', changeFrequency: 'daily', priority: 1 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/about/story', changeFrequency: 'yearly', priority: 0.6 },
    { path: '/about/team', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/about/governance', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/about/partners', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/programs', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/projects', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/impact', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/reports', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/news', changeFrequency: 'daily', priority: 0.9 },
    { path: '/stories', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/events', changeFrequency: 'daily', priority: 0.8 },
    { path: '/gallery', changeFrequency: 'weekly', priority: 0.6 },
    { path: '/gallery/before-after', changeFrequency: 'weekly', priority: 0.7 },
    { path: '/gallery/videos', changeFrequency: 'weekly', priority: 0.7 },
    { path: '/get-involved', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/get-involved/volunteer', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/get-involved/careers', changeFrequency: 'daily', priority: 0.8 },
    { path: '/get-involved/partner', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/donate', changeFrequency: 'monthly', priority: 1 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/faq', changeFrequency: 'monthly', priority: 0.6 },
  ]

  // A failure in any one query must not empty the whole sitemap.
  const [posts, programs, projects, events, albums, jobs, pages] = await Promise.all([
    getPostSlugs().catch(() => []),
    getProgramSlugs().catch(() => []),
    getProjectSlugs().catch(() => []),
    getEventSlugs().catch(() => []),
    getAlbumSlugs().catch(() => []),
    getJobSlugs().catch(() => []),
    getPageSlugs().catch(() => []),
  ])

  const dynamicPaths: Entry[] = [
    ...posts.map((post) => ({
      path: `/news/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...programs.map((program) => ({
      path: `/programs/${program.slug}`,
      lastModified: program.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.85,
    })),
    ...projects.map((project) => ({
      path: `/projects/${project.slug}`,
      lastModified: project.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    })),
    ...events.map((event) => ({
      path: `/events/${event.slug}`,
      lastModified: event.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...albums.map((album) => ({
      path: `/gallery/${album.slug}`,
      lastModified: album.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    ...jobs.map((job) => ({
      path: `/get-involved/careers/${job.slug}`,
      lastModified: job.updatedAt,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
    ...pages.map((page) => ({
      path: `/${page.slug}`,
      lastModified: page.updatedAt,
      changeFrequency: (page.changefreq ??
        'monthly') as MetadataRoute.Sitemap[number]['changeFrequency'],
      priority: page.priority ?? 0.5,
    })),
  ]

  const all = [...staticPaths, ...dynamicPaths]

  return all.flatMap((entry) =>
    LOCALES.map((locale) => ({
      url: absoluteUrl(entry.path, locale),
      lastModified: entry.lastModified ?? new Date(),
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      alternates: {
        languages: {
          ...Object.fromEntries(
            LOCALES.map((alternate) => [
              LOCALE_META[alternate].tag,
              absoluteUrl(entry.path, alternate),
            ]),
          ),
          'x-default': absoluteUrl(entry.path, DEFAULT_LOCALE),
        },
      },
    })),
  )
}
