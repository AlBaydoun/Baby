import { createHash, randomBytes } from 'node:crypto'

import { prisma } from '@/lib/db'
import { newsletterSchema } from '@/lib/forms/schemas'
import { enforceRateLimit, looksAutomated, RATE_LIMITS } from '@/lib/http/rate-limit'
import { getClientIp, isSameOrigin, readJson } from '@/lib/http/request'
import { created, fail, fieldErrors, handleRouteError, ok } from '@/lib/http/response'
import { sendMail } from '@/lib/mail'
import { siteUrl } from '@/lib/utils'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Newsletter sign-up with double opt-in.
 *
 * A subscription starts as PENDING and only becomes ACTIVE when the address
 * owner clicks the emailed link. That protects people from being signed up by
 * someone else, and keeps the list clean enough that mailbox providers keep
 * delivering to it.
 */
export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return fail('FORBIDDEN', 'Cross-origin submissions are not accepted.')

    await enforceRateLimit(request, RATE_LIMITS.newsletter)

    const parsed = newsletterSchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Please check the email address.', {
        fields: fieldErrors(parsed.error),
      })
    }

    const input = parsed.data
    if (looksAutomated(input)) return created({ subscribed: true })

    const existing = await prisma.subscriber.findUnique({ where: { email: input.email } })

    if (existing?.status === 'ACTIVE') {
      return ok({ subscribed: true, alreadySubscribed: true })
    }

    const token = randomBytes(24).toString('base64url')
    const tokenHash = createHash('sha256').update(token).digest('hex')

    await prisma.subscriber.upsert({
      where: { email: input.email },
      create: {
        email: input.email,
        name: input.name || null,
        locale: input.locale,
        source: input.source,
        status: 'PENDING',
        tokenHash,
        ip: getClientIp(request),
      },
      update: {
        name: input.name || existing?.name || null,
        locale: input.locale,
        status: 'PENDING',
        tokenHash,
        unsubscribedAt: null,
      },
    })

    const confirmUrl = `${siteUrl()}/api/newsletter/confirm?token=${token}`

    await sendMail({
      to: input.email,
      subject: "Confirm your subscription — Human's Duty Association",
      text: [
        `Hello${input.name ? ` ${input.name}` : ''},`,
        '',
        'Please confirm you want to receive our monthly field notes by opening this link:',
        confirmUrl,
        '',
        'If you did not request this, ignore this message — nothing will be sent.',
        '',
        "Human's Duty Association",
      ].join('\n'),
    })

    return created({ subscribed: true, pendingConfirmation: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
