import { prisma } from '@/lib/db'
import { eventRegistrationSchema } from '@/lib/forms/schemas'
import { enforceRateLimit, looksAutomated, RATE_LIMITS } from '@/lib/http/rate-limit'
import { getClientIp, isSameOrigin, readJson } from '@/lib/http/request'
import { created, fail, fieldErrors, handleRouteError } from '@/lib/http/response'
import { revalidateContent } from '@/lib/content/revalidate'
import { CACHE_TAGS } from '@/lib/content/queries'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** `POST /api/events/register` — reserve a place at an event. */
export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return fail('FORBIDDEN', 'Cross-origin submissions are not accepted.')

    await enforceRateLimit(request, RATE_LIMITS.eventRegistration)

    const parsed = eventRegistrationSchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Please check the highlighted fields.', {
        fields: fieldErrors(parsed.error),
      })
    }

    const input = parsed.data
    if (looksAutomated(input)) return created({ registered: true })

    const event = await prisma.event.findFirst({
      where: { id: input.eventId, status: 'PUBLISHED' },
      include: { _count: { select: { registrations: true } } },
    })

    if (!event) return fail('NOT_FOUND', 'That event is not open for registration.')
    if (!event.registrationOpen) return fail('CONFLICT', 'Registration for this event has closed.')
    if (event.startAt < new Date()) return fail('CONFLICT', 'That event has already taken place.')

    // Over capacity goes to the waiting list rather than being refused: an
    // event's real attendance is always lower than its registrations.
    const seatsTaken = await prisma.eventRegistration.aggregate({
      where: { eventId: event.id, status: { in: ['NEW', 'CONFIRMED'] } },
      _sum: { attendees: true },
    })
    const taken = seatsTaken._sum.attendees ?? 0
    const overCapacity = event.capacity != null && taken + input.attendees > event.capacity

    const registration = await prisma.eventRegistration.upsert({
      where: { eventId_email: { eventId: event.id, email: input.email } },
      create: {
        eventId: event.id,
        name: input.name,
        email: input.email,
        phone: input.phone || null,
        organization: input.organization || null,
        attendees: input.attendees,
        notes: input.notes || null,
        status: overCapacity ? 'WAITLIST' : 'NEW',
        ip: getClientIp(request),
      },
      update: {
        name: input.name,
        phone: input.phone || null,
        organization: input.organization || null,
        attendees: input.attendees,
        notes: input.notes || null,
      },
    })

    revalidateContent([CACHE_TAGS.events])

    return created({
      registered: true,
      waitlisted: registration.status === 'WAITLIST',
      id: registration.id,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
