import { checkPasswordStrength, hashPassword } from '@/lib/auth/password'
import { canManageUserWithRole } from '@/lib/auth/rbac'
import type { Role } from '@/lib/constants'
import { prisma } from '@/lib/db'
import { ApiError } from '@/lib/http/response'
import { LOCALES } from '@/lib/i18n/config'
import { slugify, uniqueSlug } from '@/lib/utils'
import { getDelegate } from './schema'
import type { ResourceConfig } from './resources'

/**
 * Write-path helpers shared by the collection and item route handlers.
 *
 * These live outside the route files because a Next.js `route.ts` may only
 * export HTTP method handlers and a small set of config values — anything else
 * fails the build's route-shape check.
 */

/** Never let a password hash out of the API, even to an administrator. */
export function stripUserSecrets(record: unknown): Record<string, unknown> {
  const { passwordHash, ...rest } = record as Record<string, unknown>
  void passwordHash
  return rest
}

/**
 * Turns the virtual `password` form field into a hash and blocks privilege
 * escalation: no one may create, promote or demote an account that outranks
 * their own, and no one may switch off their own access.
 */
export async function prepareUserWrite(
  data: Record<string, unknown>,
  actor: { id: string; role: Role },
  existing: { id: string; role: string } | null,
): Promise<void> {
  const password = data.password
  delete data.password

  if (typeof password === 'string' && password.length > 0) {
    const strength = checkPasswordStrength(password)
    if (!strength.ok) {
      throw new ApiError('VALIDATION_ERROR', 'That password is not strong enough.', {
        fields: { password: strength.problems },
      })
    }
    data.passwordHash = await hashPassword(password)
  } else if (!existing) {
    throw new ApiError('VALIDATION_ERROR', 'A password is required for a new account.', {
      fields: { password: ['Required'] },
    })
  }

  // Editing an existing account requires authority over its *current* role too,
  // otherwise an ADMIN could demote an OWNER and then take the account over.
  if (existing && !canManageUserWithRole(actor, existing.role as Role)) {
    throw new ApiError('FORBIDDEN', `You cannot modify an account with the ${existing.role} role.`)
  }

  if (typeof data.role === 'string' && !canManageUserWithRole(actor, data.role as Role)) {
    throw new ApiError('FORBIDDEN', `You cannot assign the ${data.role} role.`)
  }

  if (typeof data.email === 'string') {
    data.email = data.email.toLowerCase().trim()
  }

  if (existing && existing.id === actor.id && data.isActive === false) {
    throw new ApiError('BAD_REQUEST', 'You cannot deactivate your own account.')
  }
}

/** Fills in a missing slug and guarantees uniqueness within the model. */
export async function ensureUniqueSlug(
  model: string,
  data: Record<string, unknown>,
  currentId: string | null,
): Promise<void> {
  if (!('slug' in data)) return

  const candidate = typeof data.slug === 'string' ? data.slug.trim() : ''
  if (!candidate) return

  const delegate = getDelegate(model)

  data.slug = await uniqueSlug(slugify(candidate), async (slug) => {
    const found = (await delegate.findFirst({
      where: { slug, ...(currentId ? { NOT: { id: currentId } } : {}) },
      select: { id: true },
    })) as { id: string } | null
    return found !== null
  })
}

/** Human-readable, collision-resistant donation reference. */
export function donationReference(): string {
  const year = new Date().getFullYear()
  const random = Math.random().toString(36).slice(2, 8).toUpperCase()
  return `HDA-${year}-${random}`
}

/** Stores a full snapshot so an editor can see (and restore) earlier versions. */
export async function saveRevision(
  entity: string,
  entityId: string,
  data: Record<string, unknown>,
  userId: string,
  note?: string,
): Promise<void> {
  await prisma.revision
    .create({
      data: { entity, entityId, data: JSON.stringify(data), userId, note: note ?? null },
    })
    .catch(() => undefined)
}

/** Locale-prefixed public URLs for a record, for targeted revalidation. */
export function publicPathsFor(
  config: Pick<ResourceConfig, 'publicPath'>,
  record: Record<string, unknown>,
): string[] {
  const path = config.publicPath?.(record)
  if (!path) return []
  return LOCALES.map((locale) => `/${locale}${path}`)
}

/**
 * Applies the AUTHOR-role restrictions: work is filed under its author, and an
 * author cannot push their own draft straight to the live site.
 */
export function applyAuthorConstraints(
  config: ResourceConfig,
  data: Record<string, unknown>,
  actor: { id: string; role: Role },
): void {
  if (actor.role !== 'AUTHOR') return

  if (config.ownerField) data[config.ownerField] = actor.id
  if (typeof data.status === 'string' && data.status === 'PUBLISHED') data.status = 'REVIEW'
}
