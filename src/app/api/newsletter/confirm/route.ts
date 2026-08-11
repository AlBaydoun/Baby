import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'

import { prisma } from '@/lib/db'
import { handleRouteError } from '@/lib/http/response'
import { DEFAULT_LOCALE } from '@/lib/i18n/config'
import { href, siteUrl } from '@/lib/utils'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * `GET /api/newsletter/confirm?token=…` — completes a double opt-in.
 *
 * Reached from an email client, so it redirects to a human-readable page rather
 * than returning JSON. The token is single-use: it is cleared once redeemed.
 */
export async function GET(request: Request) {
  try {
    const token = new URL(request.url).searchParams.get('token')
    const destination = (status: string) =>
      NextResponse.redirect(
        `${siteUrl()}${href('/newsletter', DEFAULT_LOCALE)}?status=${status}`,
        { status: 303 },
      )

    if (!token) return destination('invalid')

    const tokenHash = createHash('sha256').update(token).digest('hex')
    const subscriber = await prisma.subscriber.findUnique({ where: { tokenHash } })

    if (!subscriber) return destination('invalid')
    if (subscriber.status === 'ACTIVE') return destination('already')

    await prisma.subscriber.update({
      where: { id: subscriber.id },
      data: { status: 'ACTIVE', confirmedAt: new Date(), tokenHash: null },
    })

    return destination('confirmed')
  } catch (error) {
    return handleRouteError(error)
  }
}
