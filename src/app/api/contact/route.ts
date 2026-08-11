import { prisma } from '@/lib/db'
import { contactSchema } from '@/lib/forms/schemas'
import { enforceRateLimit, looksAutomated, RATE_LIMITS } from '@/lib/http/rate-limit'
import { getClientIp, getUserAgent, isSameOrigin, readJson } from '@/lib/http/request'
import { created, fail, fieldErrors, handleRouteError } from '@/lib/http/response'
import { contactInbox, sendMail } from '@/lib/mail'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** `POST /api/contact` — public contact form. */
export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return fail('FORBIDDEN', 'Cross-origin submissions are not accepted.')

    await enforceRateLimit(request, RATE_LIMITS.contact)

    const body = await readJson<Record<string, unknown>>(request)
    if (!body) return fail('BAD_REQUEST', 'Send a JSON body.')

    const parsed = contactSchema.safeParse(body)
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Please check the highlighted fields.', {
        fields: fieldErrors(parsed.error),
      })
    }

    const input = parsed.data

    // Bots get a success response. Telling them they were caught only teaches
    // whoever wrote them which signal to fix.
    if (looksAutomated(input)) {
      return created({ received: true })
    }

    const message = await prisma.contactMessage.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone || null,
        organization: input.organization || null,
        subject: input.subject,
        message: input.message,
        topic: input.topic,
        locale: input.locale,
        ip: getClientIp(request),
        userAgent: getUserAgent(request),
      },
    })

    await sendMail({
      to: contactInbox(),
      replyTo: input.email,
      subject: `[${input.topic}] ${input.subject}`,
      text: [
        `From: ${input.name} <${input.email}>`,
        input.phone ? `Phone: ${input.phone}` : null,
        input.organization ? `Organisation: ${input.organization}` : null,
        `Topic: ${input.topic}`,
        '',
        input.message,
        '',
        `Open in admin: /admin/messages/${message.id}`,
      ]
        .filter(Boolean)
        .join('\n'),
    })

    return created({ received: true, id: message.id })
  } catch (error) {
    return handleRouteError(error)
  }
}
