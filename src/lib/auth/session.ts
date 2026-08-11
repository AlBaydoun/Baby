import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { cache } from 'react'

import { prisma } from '@/lib/db'
import type { Role } from '@/lib/constants'
import type { Actor } from './rbac'

export const SESSION_COOKIE = 'hda_session'
export const CSRF_COOKIE = 'hda_csrf'
export const CSRF_HEADER = 'x-csrf-token'

const DEFAULT_TTL_SECONDS = 60 * 60 * 8

function ttlSeconds(): number {
  const raw = Number(process.env.AUTH_SESSION_TTL)
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_TTL_SECONDS
}

/**
 * Sessions are opaque random tokens; only their SHA-256 digest is stored.
 * A database leak therefore does not hand over live sessions, and revoking a
 * session is a single row update rather than a JWT denylist.
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function newToken(): string {
  return randomBytes(32).toString('base64url')
}

export type SessionUser = Actor & {
  name: string
  email: string
  role: Role
  avatarUrl: string | null
  locale: string
  mustChangePassword: boolean
}

// --- Creating and destroying ----------------------------------------------

export async function createSession(
  userId: string,
  context: { ip?: string | null; userAgent?: string | null } = {},
): Promise<{ token: string; csrfToken: string; expiresAt: Date }> {
  const token = newToken()
  const csrfToken = newToken()
  const expiresAt = new Date(Date.now() + ttlSeconds() * 1000)

  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      ip: context.ip ?? null,
      userAgent: context.userAgent?.slice(0, 500) ?? null,
      expiresAt,
    },
  })

  const jar = await cookies()
  const secure = process.env.NODE_ENV === 'production'

  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    expires: expiresAt,
  })

  // Readable by scripts on purpose: it is the other half of the double-submit
  // CSRF pair. Its secrecy is not what makes the check work — the fact that a
  // cross-origin page cannot read it and echo it back is.
  jar.set(CSRF_COOKIE, csrfToken, {
    httpOnly: false,
    sameSite: 'lax',
    secure,
    path: '/',
    expires: expiresAt,
  })

  return { token, csrfToken, expiresAt }
}

export async function destroySession(): Promise<void> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value

  if (token) {
    await prisma.session
      .updateMany({
        where: { tokenHash: hashToken(token), revokedAt: null },
        data: { revokedAt: new Date() },
      })
      .catch(() => undefined)
  }

  jar.delete(SESSION_COOKIE)
  jar.delete(CSRF_COOKIE)
}

/** Revokes every session for a user — used on password change and by admins. */
export async function revokeAllSessions(userId: string, exceptToken?: string): Promise<number> {
  const result = await prisma.session.updateMany({
    where: {
      userId,
      revokedAt: null,
      ...(exceptToken ? { NOT: { tokenHash: hashToken(exceptToken) } } : {}),
    },
    data: { revokedAt: new Date() },
  })
  return result.count
}

// --- Reading ---------------------------------------------------------------

/**
 * Resolves the signed-in user for the current request.
 *
 * Wrapped in React's `cache` so that a page, its layout and any server actions
 * within the same render share a single database round-trip.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token) return null

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: { avatar: true } } },
  })

  if (!session || session.revokedAt || session.expiresAt < new Date()) return null
  if (!session.user.isActive) return null

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role as Role,
    avatarUrl: session.user.avatar?.url ?? null,
    locale: session.user.locale,
    mustChangePassword: session.user.mustChangePassword,
  }
})

/** Like `getCurrentUser`, but throws — for routes that must not run anonymously. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) throw new UnauthorizedError()
  return user
}

export class UnauthorizedError extends Error {
  constructor(message = 'Authentication required') {
    super(message)
    this.name = 'UnauthorizedError'
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'You do not have permission to do that') {
    super(message)
    this.name = 'ForbiddenError'
  }
}

/** Records activity so the admin can see which sessions are live. */
export async function touchSession(): Promise<void> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token) return

  await prisma.session
    .updateMany({
      where: { tokenHash: hashToken(token), revokedAt: null },
      data: { lastSeenAt: new Date() },
    })
    .catch(() => undefined)
}

// --- CSRF ------------------------------------------------------------------

/**
 * Double-submit CSRF check. The cookie is set at login; the browser client
 * copies it into a header on every mutating request. A cross-origin attacker
 * can cause the cookie to be sent but cannot read it to build the header.
 */
export async function verifyCsrf(request: Request): Promise<boolean> {
  const jar = await cookies()
  const cookieToken = jar.get(CSRF_COOKIE)?.value
  const headerToken = request.headers.get(CSRF_HEADER)

  if (!cookieToken || !headerToken) return false
  if (cookieToken.length !== headerToken.length) return false

  return timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))
}

export async function getCsrfToken(): Promise<string | null> {
  const jar = await cookies()
  return jar.get(CSRF_COOKIE)?.value ?? null
}

// --- Maintenance -----------------------------------------------------------

/** Deletes expired rows. Called opportunistically after login. */
export async function pruneExpiredSessions(): Promise<void> {
  const cutoff = new Date(Date.now() - 1000 * 60 * 60 * 24 * 7)
  await prisma.session
    .deleteMany({ where: { OR: [{ expiresAt: { lt: cutoff } }, { revokedAt: { lt: cutoff } }] } })
    .catch(() => undefined)
}
