import { redirect } from 'next/navigation'

import { getCurrentUser, touchSession } from '@/lib/auth/session'
import { can } from '@/lib/auth/rbac'
import { RESOURCES, RESOURCE_GROUPS } from '@/lib/admin/resources'

import { AdminShell, type NavGroup } from './admin-shell'

export const dynamic = 'force-dynamic'

/**
 * The real admin gate.
 *
 * Runs on every admin request: verifies the session against the database,
 * checks the account is still active, and builds a navigation tree containing
 * only the sections this user's role can actually open. Hiding what someone
 * cannot use is not the security boundary — the API checks that independently —
 * but it stops the interface offering dead ends.
 */
export default async function AdminAppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect('/admin/login')

  void touchSession()

  const groups: NavGroup[] = RESOURCE_GROUPS.map((group) => ({
    label: group,
    items: RESOURCES.filter(
      (resource) => resource.group === group && can(user.role, `${resource.domain}:read`),
    ).map((resource) => ({
      href: `/admin/${resource.name}`,
      label: resource.labelPlural,
      icon: resource.icon,
    })),
  })).filter((group) => group.items.length > 0)

  // Screens that are not registry-driven and so are added by hand.
  const systemItems = [
    can(user.role, 'media:read') ? { href: '/admin/media', label: 'Media library', icon: 'image' } : null,
    can(user.role, 'settings:read') ? { href: '/admin/settings', label: 'Settings', icon: 'settings' } : null,
    can(user.role, 'audit:read') ? { href: '/admin/audit', label: 'Activity log', icon: 'history' } : null,
  ].filter((item): item is { href: string; label: string; icon: string } => Boolean(item))

  if (systemItems.length > 0) {
    groups.push({ label: 'System', items: systemItems })
  }

  return (
    <AdminShell
      user={{ name: user.name, email: user.email, role: user.role, avatarUrl: user.avatarUrl }}
      groups={groups}
      mustChangePassword={user.mustChangePassword}
    >
      {children}
    </AdminShell>
  )
}
