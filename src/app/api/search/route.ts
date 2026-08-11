import { prisma } from '@/lib/db'
import { searchContent } from '@/lib/content/queries'
import { enforceRateLimit, RATE_LIMITS } from '@/lib/http/rate-limit'
import { handleRouteError, ok } from '@/lib/http/response'
import { resolveLocale } from '@/lib/i18n/config'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * `GET /api/search?q=…&locale=…` — powers the header's instant search.
 *
 * Queries are logged (term only, no identifiers) so editors can see what people
 * look for and fail to find; that list drives what gets written next.
 */
export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, RATE_LIMITS.search)

    const url = new URL(request.url)
    const term = (url.searchParams.get('q') ?? '').trim().slice(0, 120)
    const locale = resolveLocale(url.searchParams.get('locale'))
    const limit = Math.min(Math.max(1, Number(url.searchParams.get('limit')) || 10), 40)

    if (term.length < 2) return ok([], { total: 0, term })

    const results = await searchContent(term, locale, limit)

    void prisma.searchQuery
      .create({ data: { term: term.toLowerCase(), locale, results: results.length } })
      .catch(() => undefined)

    return ok(results, { total: results.length, term })
  } catch (error) {
    return handleRouteError(error)
  }
}
