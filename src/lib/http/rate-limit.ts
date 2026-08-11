import { prisma } from '@/lib/db'
import { ApiError } from './response'
import { getClientIp } from './request'

/**
 * Two-tier fixed-window rate limiter.
 *
 * Tier 1 is an in-process map: free, instant, and enough to absorb a burst from
 * a single client hitting one server instance. Tier 2 persists counters in the
 * database so the limit still holds across instances and across restarts — the
 * case that matters for form spam, where an attacker will happily wait out a
 * process restart.
 *
 * A fixed window (rather than a sliding log) is deliberate: it costs one row per
 * bucket instead of one per request, and the worst case — 2× the limit across a
 * window boundary — is acceptable for the endpoints being protected.
 */

type Window = { count: number; resetAt: number }

const memory = new Map<string, Window>()

// Bounded so a flood of distinct keys cannot grow the map without limit.
const MAX_MEMORY_KEYS = 10_000

function sweepMemory(now: number) {
  if (memory.size < MAX_MEMORY_KEYS) return
  for (const [key, window] of memory) {
    if (window.resetAt <= now) memory.delete(key)
  }
  if (memory.size >= MAX_MEMORY_KEYS) memory.clear()
}

export type RateLimitRule = {
  /** Requests allowed per window. */
  limit: number
  /** Window length in seconds. */
  windowSeconds: number
  /** Namespace so different endpoints do not share a counter. */
  key: string
  /** Persist counters to the database as well as memory. */
  durable?: boolean
}

export type RateLimitResult = {
  allowed: boolean
  remaining: number
  limit: number
  resetAt: Date
  retryAfterSeconds: number
}

/** Sensible defaults for the endpoints this site exposes. */
export const RATE_LIMITS = {
  login: { key: 'login', limit: 8, windowSeconds: 15 * 60, durable: true },
  passwordReset: { key: 'password-reset', limit: 5, windowSeconds: 60 * 60, durable: true },
  contact: { key: 'contact', limit: 5, windowSeconds: 60 * 60, durable: true },
  newsletter: { key: 'newsletter', limit: 6, windowSeconds: 60 * 60, durable: true },
  volunteer: { key: 'volunteer', limit: 3, windowSeconds: 24 * 60 * 60, durable: true },
  jobApplication: { key: 'job-application', limit: 6, windowSeconds: 24 * 60 * 60, durable: true },
  eventRegistration: { key: 'event-registration', limit: 10, windowSeconds: 60 * 60, durable: true },
  donation: { key: 'donation', limit: 12, windowSeconds: 60 * 60, durable: true },
  search: { key: 'search', limit: 60, windowSeconds: 60 },
  publicApi: { key: 'public-api', limit: 120, windowSeconds: 60 },
  adminWrite: { key: 'admin-write', limit: 300, windowSeconds: 60 },
  upload: { key: 'upload', limit: 60, windowSeconds: 60 * 10 },
} as const satisfies Record<string, RateLimitRule>

export async function rateLimit(
  identifier: string,
  rule: RateLimitRule,
): Promise<RateLimitResult> {
  const now = Date.now()
  const windowMs = rule.windowSeconds * 1000
  // Align windows to wall-clock boundaries so distributed instances agree.
  const windowStart = Math.floor(now / windowMs) * windowMs
  const resetAt = windowStart + windowMs
  const bucket = `${rule.key}:${identifier}:${windowStart}`

  sweepMemory(now)

  const existing = memory.get(bucket)
  const window: Window = existing && existing.resetAt > now ? existing : { count: 0, resetAt }
  window.count += 1
  memory.set(bucket, window)

  let count = window.count

  if (rule.durable) {
    try {
      const row = await prisma.rateLimit.upsert({
        where: { bucket },
        create: { bucket, count: 1, expiresAt: new Date(resetAt) },
        update: { count: { increment: 1 } },
      })
      // The database is authoritative when it is in play.
      count = Math.max(count, row.count)
      window.count = count
    } catch {
      // A rate-limit table failure must not take down the endpoint it protects.
    }
  }

  const allowed = count <= rule.limit

  return {
    allowed,
    limit: rule.limit,
    remaining: Math.max(0, rule.limit - count),
    resetAt: new Date(resetAt),
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
  }
}

/** Applies a limit keyed on the client IP and throws `ApiError` when exceeded. */
export async function enforceRateLimit(
  request: Request,
  rule: RateLimitRule,
  extraKey?: string,
): Promise<RateLimitResult> {
  const ip = getClientIp(request) ?? 'unknown'
  const identifier = extraKey ? `${ip}:${extraKey}` : ip
  const result = await rateLimit(identifier, rule)

  if (!result.allowed) {
    throw new ApiError('RATE_LIMITED', 'Too many requests. Please wait and try again.', {
      headers: {
        'Retry-After': String(result.retryAfterSeconds),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(Math.floor(result.resetAt.getTime() / 1000)),
      },
    })
  }

  return result
}

/** Removes expired counters. Called opportunistically, not on a schedule. */
export async function pruneRateLimits(): Promise<void> {
  await prisma.rateLimit
    .deleteMany({ where: { expiresAt: { lt: new Date() } } })
    .catch(() => undefined)
}

/**
 * Honeypot check for public forms.
 *
 * The form renders a field that is hidden from humans; anything that fills it
 * in is automated. We also require the submission to be at least a couple of
 * seconds after the form was rendered, which catches bots that post instantly.
 */
export function looksAutomated(payload: {
  website?: unknown
  renderedAt?: unknown
}): boolean {
  if (typeof payload.website === 'string' && payload.website.trim().length > 0) return true

  const renderedAt = Number(payload.renderedAt)
  if (Number.isFinite(renderedAt) && renderedAt > 0) {
    const elapsed = Date.now() - renderedAt
    if (elapsed < 2500) return true
    // Older than a day: a stale tab, or a replayed form.
    if (elapsed > 24 * 60 * 60 * 1000) return true
  }

  return false
}
