import { z } from 'zod'

import { audit } from '@/lib/audit'
import { checkPasswordStrength, hashPassword, verifyPassword } from '@/lib/auth/password'
import { requireUser, revokeAllSessions, verifyCsrf } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import { isSameOrigin, readJson } from '@/lib/http/request'
import { fail, handleRouteError, ok } from '@/lib/http/response'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(10).max(200),
})

/** Changes the signed-in user's own password. */
export async function POST(request: Request) {
  try {
    const user = await requireUser()

    if (!isSameOrigin(request) || !(await verifyCsrf(request))) {
      return fail('FORBIDDEN', 'Your session token is missing or stale. Reload and try again.')
    }

    const parsed = schema.safeParse(await readJson(request))
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Enter your current password and a new one of at least 10 characters.')
    }

    const record = await prisma.user.findUnique({ where: { id: user.id } })
    if (!record) return fail('NOT_FOUND', 'Account not found.')

    if (!(await verifyPassword(parsed.data.currentPassword, record.passwordHash))) {
      return fail('UNAUTHORIZED', 'Your current password is not correct.')
    }

    const strength = checkPasswordStrength(parsed.data.newPassword)
    if (!strength.ok) {
      return fail('VALIDATION_ERROR', 'That password is not strong enough.', {
        fields: { newPassword: strength.problems },
      })
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(parsed.data.newPassword),
        mustChangePassword: false,
      },
    })

    // Every other session belonged to the old password. If the change was
    // prompted by a suspected compromise, leaving them alive defeats the point.
    const revoked = await revokeAllSessions(user.id)

    await audit({
      action: 'PASSWORD_CHANGE',
      entity: 'User',
      entityId: user.id,
      summary: `${user.name} changed their password (${revoked} other session(s) ended)`,
      actor: user,
      request,
    })

    return ok({ changed: true, otherSessionsEnded: revoked })
  } catch (error) {
    return handleRouteError(error)
  }
}
