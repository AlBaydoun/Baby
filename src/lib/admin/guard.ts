import { can, type Action, type Domain } from '@/lib/auth/rbac'
import { getCurrentUser, verifyCsrf, type SessionUser } from '@/lib/auth/session'
import { ApiError } from '@/lib/http/response'
import { isSameOrigin } from '@/lib/http/request'

/**
 * The gate every admin API route passes through.
 *
 * Three checks, in order of cheapness: authenticated → same origin + valid CSRF
 * token (mutations only) → holds the permission. Bundling them means a new
 * endpoint cannot accidentally ship with one of the three missing.
 */
export async function requirePermission(
  request: Request,
  domain: Domain,
  action: Action,
): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) throw new ApiError('UNAUTHORIZED', 'Sign in to continue.')

  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(request.method)

  if (isMutation) {
    if (!isSameOrigin(request)) {
      throw new ApiError('FORBIDDEN', 'Cross-origin requests are not accepted.')
    }
    if (!(await verifyCsrf(request))) {
      throw new ApiError('FORBIDDEN', 'Your session token is missing or stale. Reload and try again.')
    }
  }

  if (!can(user.role, `${domain}:${action}`)) {
    throw new ApiError('FORBIDDEN', `Your role (${user.role}) cannot ${action} ${domain}.`)
  }

  return user
}

/** Read-only variant for GET handlers. */
export async function requireRead(request: Request, domain: Domain): Promise<SessionUser> {
  return requirePermission(request, domain, 'read')
}
