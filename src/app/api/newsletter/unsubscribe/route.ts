import { NextResponse } from 'next/server'
import { z } from 'zod'

import { prisma } from '@/lib/db'
import { enforceRateLimit, RATE_LIMITS } from '@/lib/http/rate-limit'
import { handleRouteError, ok } from '@/lib/http/response'
import { DEFAULT_LOCALE } from '@/lib/i18n/config'
import { href, siteUrl } from '@/lib/utils'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const schema = z.object({ email: z.string().email() })

/**
 * One-click unsubscribe.
 *
 * Exposed as GET so it can be linked directly from an email footer, which is
 * what mailbox providers expect. Unsubscribing is deliberately not
 * authenticated — requiring a login to stop receiving mail is hostile, and the
 * worst an abuser can do is remove an address that can re-subscribe freely.
 */
export async function GET(request: Request) {
  try {
    const email = new URL(request.url).searchParams.get('email')
    const parsed = schema.safeParse({ email })

    const destination = (status: string) =>
      NextResponse.redirect(`${siteUrl()}${href('/newsletter', DEFAULT_LOCALE)}?status=${status}`, {
        status: 303,
      })

    if (!parsed.success) return destination('invalid')

    await prisma.subscriber
      .updateMany({
        where: { email: parsed.data.email.toLowerCase() },
        data: { status: 'UNSUBSCRIBED', unsubscribedAt: new Date(), tokenHash: null },
      })
      .catch(() => undefined)

    return destination('unsubscribed')
  } catch (error) {
    return handleRouteError(error)
  }
}

/** Same action for clients that prefer a POST (RFC 8058 one-click). */
export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, RATE_LIMITS.newsletter)

    const form = await request.formData().catch(() => null)
    const email = form?.get('email') ?? new URL(request.url).searchParams.get('email')
    const parsed = schema.safeParse({ email })

    if (parsed.success) {
      await prisma.subscriber
        .updateMany({
          where: { email: parsed.data.email.toLowerCase() },
          data: { status: 'UNSUBSCRIBED', unsubscribedAt: new Date(), tokenHash: null },
        })
        .catch(() => undefined)
    }

    // Always reports success: confirming whether an address is on the list
    // would turn this endpoint into a subscriber-enumeration tool.
    return ok({ unsubscribed: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
