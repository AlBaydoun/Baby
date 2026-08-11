import { prisma } from '@/lib/db'
import { donationSchema } from '@/lib/forms/schemas'
import { enforceRateLimit, looksAutomated, RATE_LIMITS } from '@/lib/http/rate-limit'
import { getClientIp, isSameOrigin, readJson } from '@/lib/http/request'
import { created, fail, fieldErrors, handleRouteError } from '@/lib/http/response'
import { contactInbox, sendMail } from '@/lib/mail'
import { donationReference } from '@/lib/admin/write-helpers'
import { formatCurrency } from '@/lib/utils'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * `POST /api/donate` — records a donation.
 *
 * The site ships in "offline pledge" mode: the pledge is stored with a
 * reference the donor quotes on their bank transfer, and finance marks it
 * received in the admin. `DONATION_PROVIDER` is the hook for a real gateway —
 * the record is created identically either way, so switching one on does not
 * change the reporting or the admin screens.
 */
export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return fail('FORBIDDEN', 'Cross-origin submissions are not accepted.')

    await enforceRateLimit(request, RATE_LIMITS.donation)

    const parsed = donationSchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Please check the highlighted fields.', {
        fields: fieldErrors(parsed.error),
      })
    }

    const input = parsed.data
    if (looksAutomated(input)) return created({ received: true, reference: donationReference() })

    // A receipt cannot be issued without somewhere to send it.
    if (input.wantsReceipt && !input.email) {
      return fail('VALIDATION_ERROR', 'We need an email address to send your receipt.', {
        fields: { email: ['Required when you ask for a receipt'] },
      })
    }

    // Guard against a designation pointing at a programme that is gone or hidden.
    let programId: string | null = null
    if (input.programId) {
      const program = await prisma.program.findFirst({
        where: { id: input.programId, status: 'PUBLISHED' },
        select: { id: true },
      })
      programId = program?.id ?? null
    }

    const reference = donationReference()

    const donation = await prisma.donation.create({
      data: {
        reference,
        donorName: input.isAnonymous ? null : input.donorName || null,
        email: input.email || null,
        phone: input.phone || null,
        country: input.country || null,
        isAnonymous: input.isAnonymous,
        amount: input.amount,
        currency: input.currency,
        frequency: input.frequency,
        method: input.method,
        programId,
        designation: input.designation || null,
        message: input.message || null,
        wantsReceipt: input.wantsReceipt,
        status: 'PLEDGED',
        locale: input.locale,
        ip: getClientIp(request),
      },
    })

    if (input.email) {
      await sendMail({
        to: input.email,
        subject: `Thank you — your donation reference is ${reference}`,
        text: [
          `Dear ${input.donorName || 'friend'},`,
          '',
          `Thank you for pledging ${formatCurrency(input.amount, input.currency)}${
            input.frequency !== 'ONE_TIME' ? ` (${input.frequency.toLowerCase()})` : ''
          }.`,
          '',
          `Your reference is ${reference}. Please quote it on your transfer so we can match it to your gift.`,
          '',
          "Human's Duty Association",
        ].join('\n'),
      })
    }

    await sendMail({
      to: contactInbox(),
      subject: `New donation pledge ${reference} — ${formatCurrency(input.amount, input.currency)}`,
      text: `Reference: ${reference}\nAmount: ${input.amount} ${input.currency}\nMethod: ${input.method}\nFrequency: ${input.frequency}\nDonor: ${
        input.isAnonymous ? '(anonymous)' : input.donorName || 'n/a'
      }\nOpen in admin: /admin/donations/${donation.id}`,
    })

    return created({
      received: true,
      reference,
      id: donation.id,
      provider: process.env.DONATION_PROVIDER || 'offline',
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
