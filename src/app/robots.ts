import type { MetadataRoute } from 'next'

import { siteUrl } from '@/lib/utils'

/**
 * robots.txt
 *
 * Staging and preview deployments set `NEXT_PUBLIC_ALLOW_INDEXING=false`, which
 * blocks every crawler outright. Without that switch a preview URL eventually
 * gets indexed and competes with production for the same queries.
 */
export default function robots(): MetadataRoute.Robots {
  const indexingAllowed = process.env.NEXT_PUBLIC_ALLOW_INDEXING !== 'false'

  if (!indexingAllowed) {
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
    }
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/api/',
          // Search-result pages are thin and near-duplicate; crawling them wastes
          // budget that should go to programmes and projects.
          '/*/search',
          '/*?q=',
        ],
      },
      // Well-behaved crawlers get a small delay; the site is on modest hosting
      // and a fast full crawl is indistinguishable from a load spike.
      { userAgent: 'AhrefsBot', crawlDelay: 10 },
      { userAgent: 'SemrushBot', crawlDelay: 10 },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  }
}
