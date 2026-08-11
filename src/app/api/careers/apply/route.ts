import { prisma } from '@/lib/db'
import { jobApplicationSchema } from '@/lib/forms/schemas'
import { enforceRateLimit, looksAutomated, RATE_LIMITS } from '@/lib/http/rate-limit'
import { getClientIp, isSameOrigin, readJson } from '@/lib/http/request'
import { created, fail, fieldErrors, handleRouteError } from '@/lib/http/response'
import { t } from '@/lib/i18n/localized'
import { contactInbox, sendMail } from '@/lib/mail'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * `POST /api/careers/apply` — job application.
 *
 * CVs are referenced by URL rather than uploaded through this endpoint:
 * accepting arbitrary documents from anonymous visitors onto the same disk that
 * serves the public site is a risk that a link to a hosted file avoids. HR can
 * attach a file to the record from the admin once the applicant is screened.
 */
export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return fail('FORBIDDEN', 'Cross-origin submissions are not accepted.')

    await enforceRateLimit(request, RATE_LIMITS.jobApplication)

    const parsed = jobApplicationSchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Please check the highlighted fields.', {
        fields: fieldErrors(parsed.error),
      })
    }

    const input = parsed.data
    if (looksAutomated(input)) return created({ received: true })

    const job = await prisma.job.findFirst({ where: { id: input.jobId, status: 'PUBLISHED' } })
    if (!job) return fail('NOT_FOUND', 'That vacancy is no longer open.')
    if (job.deadline && job.deadline < new Date()) {
      return fail('CONFLICT', 'The deadline for this vacancy has passed.')
    }

    const duplicate = await prisma.jobApplication.findFirst({
      where: { jobId: job.id, email: input.email },
    })
    if (duplicate) {
      return fail('CONFLICT', 'You have already applied for this position.')
    }

    const application = await prisma.jobApplication.create({
      data: {
        jobId: job.id,
        name: input.name,
        email: input.email,
        phone: input.phone || null,
        coverLetter: input.coverLetter,
        portfolioUrl: input.portfolioUrl || null,
        cvUrl: input.cvUrl || null,
        ip: getClientIp(request),
      },
    })

    await sendMail({
      to: contactInbox(),
      replyTo: input.email,
      subject: `Application: ${t(job.title, 'en')} — ${input.name}`,
      text: [
        `${input.name} <${input.email}>`,
        input.phone ? `Phone: ${input.phone}` : null,
        input.cvUrl ? `CV: ${input.cvUrl}` : null,
        input.portfolioUrl ? `Portfolio: ${input.portfolioUrl}` : null,
        '',
        input.coverLetter,
        '',
        `Open in admin: /admin/applications/${application.id}`,
      ]
        .filter(Boolean)
        .join('\n'),
    })

    return created({ received: true, id: application.id })
  } catch (error) {
    return handleRouteError(error)
  }
}
