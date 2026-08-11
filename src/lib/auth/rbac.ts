import { ROLE_RANK, type Role } from '@/lib/constants'

/**
 * Permission model.
 *
 * A permission is `domain:action`. Roles hold a list of grants which may use
 * `*` as a wildcard in either position, so `content:*` covers every action on
 * content and `*:read` covers reads everywhere. Checks are exact-or-wildcard —
 * there is no inheritance between roles, which keeps the matrix auditable at a
 * glance rather than requiring a graph walk.
 */

export const DOMAINS = [
  'content', // posts, programs, projects, events, pages, gallery, people…
  'media',
  'taxonomy',
  'submissions', // contact messages, applications, registrations
  'donations',
  'subscribers',
  'navigation',
  'settings',
  'users',
  'audit',
  'analytics',
] as const

export type Domain = (typeof DOMAINS)[number]

export const ACTIONS = ['read', 'create', 'update', 'delete', 'publish', 'export'] as const
export type Action = (typeof ACTIONS)[number]

export type Permission = `${Domain | '*'}:${Action | '*'}`

const ROLE_GRANTS: Record<Role, Permission[]> = {
  OWNER: ['*:*'],

  ADMIN: [
    'content:*',
    'media:*',
    'taxonomy:*',
    'submissions:*',
    'donations:*',
    'subscribers:*',
    'navigation:*',
    'settings:*',
    'analytics:*',
    'audit:read',
    'users:read',
    'users:create',
    'users:update',
  ],

  EDITOR: [
    'content:*',
    'media:*',
    'taxonomy:*',
    'navigation:read',
    'navigation:update',
    'submissions:read',
    'submissions:update',
    'subscribers:read',
    'analytics:read',
    'settings:read',
  ],

  // Authors write, but publishing is someone else's decision.
  AUTHOR: [
    'content:read',
    'content:create',
    'content:update',
    'media:read',
    'media:create',
    'taxonomy:read',
    'analytics:read',
  ],

  MODERATOR: [
    'submissions:*',
    'donations:read',
    'donations:update',
    'subscribers:*',
    'content:read',
    'media:read',
    'analytics:read',
  ],

  VIEWER: ['content:read', 'media:read', 'taxonomy:read', 'analytics:read'],
}

export type Actor = {
  id: string
  role: Role
  name?: string
  email?: string
}

/** True when the role holds `domain:action` directly or through a wildcard. */
export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false
  const grants = ROLE_GRANTS[role]
  if (!grants) return false

  const [domain, action] = permission.split(':') as [string, string]

  return grants.some((grant) => {
    const [grantDomain, grantAction] = grant.split(':') as [string, string]
    const domainOk = grantDomain === '*' || grantDomain === domain
    const actionOk = grantAction === '*' || grantAction === action
    return domainOk && actionOk
  })
}

export function canAny(role: Role | null | undefined, permissions: Permission[]): boolean {
  return permissions.some((permission) => can(role, permission))
}

export function canAll(role: Role | null | undefined, permissions: Permission[]): boolean {
  return permissions.every((permission) => can(role, permission))
}

/**
 * Whether `actor` may act on a record owned by `ownerId`.
 * Authors are confined to their own content; everyone above them is not.
 */
export function canActOnRecord(
  actor: Actor,
  permission: Permission,
  ownerId?: string | null,
): boolean {
  if (!can(actor.role, permission)) return false
  if (actor.role !== 'AUTHOR') return true
  if (!ownerId) return true
  return ownerId === actor.id
}

/**
 * Guards user management: nobody may create, edit or delete an account whose
 * role outranks their own, and only an OWNER may mint another OWNER.
 */
export function canManageUserWithRole(actor: Actor, targetRole: Role): boolean {
  if (!can(actor.role, 'users:update')) return false
  if (targetRole === 'OWNER') return actor.role === 'OWNER'
  return ROLE_RANK[actor.role] >= ROLE_RANK[targetRole]
}

/** Full grant list for a role — rendered on the admin "roles" reference screen. */
export function grantsFor(role: Role): Permission[] {
  return ROLE_GRANTS[role] ?? []
}

/** Roles that satisfy a permission. Used to explain access denials in the UI. */
export function rolesWith(permission: Permission): Role[] {
  return (Object.keys(ROLE_GRANTS) as Role[]).filter((role) => can(role, permission))
}
