import { prisma } from '@/lib/db'
import { getClientIp, getUserAgent } from '@/lib/http/request'
import type { SessionUser } from '@/lib/auth/session'

export type AuditAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'PUBLISH'
  | 'UNPUBLISH'
  | 'LOGIN'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'UPLOAD'
  | 'EXPORT'
  | 'SETTINGS_CHANGE'
  | 'PASSWORD_CHANGE'
  | 'ROLE_CHANGE'
  | 'SESSION_REVOKE'

/** Fields that must never be written to the audit trail. */
const REDACTED_KEYS = new Set([
  'password',
  'passwordHash',
  'currentPassword',
  'newPassword',
  'confirmPassword',
  'token',
  'tokenHash',
  'csrfToken',
  'secret',
  'twoFactorSecret',
])

function redact(value: unknown, depth = 0): unknown {
  if (depth > 6 || value == null) return value
  if (Array.isArray(value)) return value.slice(0, 50).map((entry) => redact(entry, depth + 1))

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out[key] = REDACTED_KEYS.has(key) ? '[redacted]' : redact(entry, depth + 1)
    }
    return out
  }

  if (typeof value === 'string' && value.length > 2000) return `${value.slice(0, 2000)}…[truncated]`
  return value
}

/**
 * Returns only the keys that actually changed, so an audit entry reads as a
 * diff rather than a full record dump. Values are compared by their JSON
 * serialisation, which is exact enough for the scalar/JSON-string columns this
 * schema uses.
 */
export function diffRecords(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined,
): { before: Record<string, unknown>; after: Record<string, unknown> } | null {
  if (!before || !after) return null

  const changedBefore: Record<string, unknown> = {}
  const changedAfter: Record<string, unknown> = {}

  const keys = new Set([...Object.keys(before), ...Object.keys(after)])
  for (const key of keys) {
    if (key === 'updatedAt') continue
    const a = JSON.stringify(before[key] ?? null)
    const b = JSON.stringify(after[key] ?? null)
    if (a !== b) {
      changedBefore[key] = redact(before[key])
      changedAfter[key] = redact(after[key])
    }
  }

  if (Object.keys(changedAfter).length === 0) return null
  return { before: changedBefore, after: changedAfter }
}

export type AuditInput = {
  action: AuditAction
  entity: string
  entityId?: string | null
  summary?: string
  actor?: SessionUser | { id: string; name?: string; email?: string } | null
  request?: Request
  changes?: { before?: unknown; after?: unknown } | null
}

/**
 * Writes an audit entry.
 *
 * Auditing must never break the operation it is recording, so every failure is
 * swallowed after being logged. The trail is for accountability, not for
 * transactional integrity.
 */
export async function audit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        summary: input.summary?.slice(0, 500) ?? null,
        userId: input.actor?.id ?? null,
        actorLabel: input.actor
          ? `${input.actor.name ?? 'Unknown'} <${input.actor.email ?? 'n/a'}>`
          : null,
        changes: input.changes ? JSON.stringify(redact(input.changes)) : null,
        ip: input.request ? getClientIp(input.request) : null,
        userAgent: input.request ? getUserAgent(input.request) : null,
      },
    })
  } catch (error) {
    console.error('[audit] failed to record entry', error)
  }
}

/** Trims the audit trail to a retention window. Exposed as an admin action. */
export async function pruneAuditLog(retentionDays = 730): Promise<number> {
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000)
  const result = await prisma.auditLog.deleteMany({ where: { createdAt: { lt: cutoff } } })
  return result.count
}
