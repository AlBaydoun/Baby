import { prisma } from '@/lib/db'
import { volunteerSchema } from '@/lib/forms/schemas'
import { enforceRateLimit, looksAutomated, RATE_LIMITS } from '@/lib/http/rate-limit'
import { getClientIp, isSameOrigin, readJson } from '@/lib/http/request'
import { created, fail, fieldErrors, handleRouteError } from '@/lib/http/response'
import { serializeList } from '@/lib/i18n/localized'
import { contactInbox, sendMail } from '@/lib/mail'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** `POST /api/volunteer` — volunteer application. */
export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return fail('FORBIDDEN', 'Cross-origin submissions are not accepted.')

    await enforceRateLimit(request, RATE_LIMITS.volunteer)

    const parsed = volunteerSchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Please check the highlighted fields.', {
        fields: fieldErrors(parsed.error),
      })
    }

    const input = parsed.data
    if (looksAutomated(input)) return created({ received: true })

    // A repeat application from the same address updates the existing record
    // rather than creating a duplicate for coordinators to reconcile.
    const existing = await prisma.volunteerApplication.findFirst({
      where: { email: input.email, status: { in: ['NEW', 'REVIEWING', 'INTERVIEW'] } },
      orderBy: { createdAt: 'desc' },
    })

    const data = {
      name: input.name,
      email: input.email,
      phone: input.phone,
      dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
      governorate: input.governorate || null,
      city: input.city || null,
      occupation: input.occupation || null,
      interests: serializeList(input.interests),
      availability: serializeList(input.availability),
      skills: serializeList(input.skills),
      languages: serializeList(input.languages),
      motivation: input.motivation,
      hasExperience: input.hasExperience,
      experienceNote: input.experienceNote || null,
      consentGiven: input.consentGiven,
      ip: getClientIp(request),
    }

    const application = existing
      ? await prisma.volunteerApplication.update({ where: { id: existing.id }, data })
      : await prisma.volunteerApplication.create({ data })

    await sendMail({
      to: contactInbox(),
      replyTo: input.email,
      subject: `Volunteer application — ${input.name}`,
      text: [
        `${input.name} <${input.email}>`,
        `Phone: ${input.phone}`,
        input.governorate ? `Governorate: ${input.governorate}` : null,
        `Interests: ${input.interests.join(', ')}`,
        '',
        input.motivation,
        '',
        `Open in admin: /admin/volunteers/${application.id}`,
      ]
        .filter(Boolean)
        .join('\n'),
    })

    return created({ received: true, id: application.id })
  } catch (error) {
    return handleRouteError(error)
  }
}
