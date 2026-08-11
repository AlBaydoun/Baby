import { z } from 'zod'

import { audit } from '@/lib/audit'
import { fakeVerify, verifyPassword } from '@/lib/auth/password'
import { createSession, pruneExpiredSessions } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import { enforceRateLimit, RATE_LIMITS } from '@/lib/http/rate-limit'
import { getClientIp, getUserAgent, isSameOrigin, readJson } from '@/lib/http/request'
import { fail, handleRouteError, ok } from '@/lib/http/response'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const loginSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(200),
})

/** Consecutive failures before the account is temporarily locked. */
const LOCK_THRESHOLD = 6
const LOCK_MINUTES = 15

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) {
      return fail('FORBIDDEN', 'Cross-origin sign-in is not permitted.')
    }

    // Limited by IP first, so an attacker cannot spread attempts across accounts.
    await enforceRateLimit(request, RATE_LIMITS.login)

    const body = await readJson(request)
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Enter your email address and password.')
    }

    const email = parsed.data.email.toLowerCase().trim()
    const ip = getClientIp(request)
    const userAgent = getUserAgent(request)

    // …and again per account, which is what actually stops credential stuffing
    // against one known address from a rotating IP pool.
    await enforceRateLimit(request, RATE_LIMITS.login, email)

    const user = await prisma.user.findUnique({ where: { email } })

    await prisma.loginAttempt.create({
      data: { email, ip, userAgent, success: false },
    })

    if (!user) {
      // Equalise timing so a missing account is indistinguishable from a wrong
      // password, and return the same message for both.
      await fakeVerify()
      return fail('UNAUTHORIZED', 'Those credentials did not match an account.')
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000)
      return fail('FORBIDDEN', `This account is locked for another ${minutes} minute(s).`)
    }

    if (!user.isActive) {
      return fail('FORBIDDEN', 'This account has been deactivated.')
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash)

    if (!valid) {
      const failures = user.failedAttempts + 1
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedAttempts: failures,
          lockedUntil:
            failures >= LOCK_THRESHOLD
              ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000)
              : user.lockedUntil,
        },
      })

      await audit({
        action: 'LOGIN_FAILED',
        entity: 'User',
        entityId: user.id,
        summary: `Failed sign-in for ${email} (attempt ${failures})`,
        request,
      })

      return fail('UNAUTHORIZED', 'Those credentials did not match an account.')
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          failedAttempts: 0,
          lockedUntil: null,
          lastLoginAt: new Date(),
          lastLoginIp: ip,
        },
      }),
      prisma.loginAttempt.create({ data: { email, ip, userAgent, success: true } }),
    ])

    const session = await createSession(user.id, { ip, userAgent })

    await audit({
      action: 'LOGIN',
      entity: 'User',
      entityId: user.id,
      summary: `${user.name} signed in`,
      actor: { id: user.id, name: user.name, email: user.email },
      request,
    })

    // Housekeeping on a low-frequency endpoint rather than a scheduled job.
    void pruneExpiredSessions()

    return ok({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
      csrfToken: session.csrfToken,
      expiresAt: session.expiresAt,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
