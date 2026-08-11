import { Icon } from '@/components/icons'
import { grantsFor } from '@/lib/auth/rbac'
import { requireUser } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import type { Role } from '@/lib/constants'
import { formatDateTime, initials } from '@/lib/utils'

import { PasswordForm } from './password-form'

export const dynamic = 'force-dynamic'

export default async function AccountPage() {
  const user = await requireUser()

  const [record, sessions] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id } }),
    prisma.session.findMany({
      where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { lastSeenAt: 'desc' },
      take: 10,
    }),
  ])

  const grants = grantsFor(user.role as Role)

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-display text-3xl text-content">Your account</h1>

      {/* Identity */}
      <section className="rounded-2xl border border-line bg-surface-raised p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-cedar-900 text-lg font-semibold text-sand-50 dark:bg-cedar-500 dark:text-cedar-950">
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              initials(user.name)
            )}
          </span>
          <div>
            <p className="font-display text-xl text-content">{user.name}</p>
            <p className="text-content-muted">{user.email}</p>
            <p className="mt-1 text-2xs font-semibold uppercase tracking-widest text-ember-600 dark:text-ember-400">
              {user.role}
            </p>
          </div>
        </div>

        {record?.lastLoginAt ? (
          <p className="mt-6 border-t border-line pt-4 text-sm text-content-subtle">
            Last signed in {formatDateTime(record.lastLoginAt)}
            {record.lastLoginIp ? ` from ${record.lastLoginIp}` : ''}.
          </p>
        ) : null}
      </section>

      {/* Password */}
      <section className="rounded-2xl border border-line bg-surface-raised p-6">
        <h2 className="font-display text-xl text-content">Change your password</h2>
        <p className="mt-1.5 text-sm text-content-muted">
          Changing it ends every other session signed in as you.
        </p>

        {user.mustChangePassword ? (
          <p className="mt-4 flex items-start gap-2 rounded-xl border border-ember-300 bg-ember-50 p-3 text-sm text-ember-900 dark:border-ember-800 dark:bg-ember-900/20 dark:text-ember-100">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            You are signed in with a temporary password. Set your own before continuing.
          </p>
        ) : null}

        <div className="mt-6">
          <PasswordForm />
        </div>
      </section>

      {/* Sessions */}
      <section className="rounded-2xl border border-line bg-surface-raised p-6">
        <h2 className="font-display text-xl text-content">Active sessions</h2>
        <ul className="mt-5 divide-y divide-line">
          {sessions.map((session) => (
            <li key={session.id} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm text-content">
                  {session.userAgent?.slice(0, 80) ?? 'Unknown device'}
                </p>
                <p className="mt-0.5 text-xs text-content-subtle">
                  {session.ip ?? 'unknown IP'} · last active {formatDateTime(session.lastSeenAt)}
                </p>
              </div>
              <span className="shrink-0 text-xs text-content-subtle">
                expires {formatDateTime(session.expiresAt)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Permissions */}
      <section className="rounded-2xl border border-line bg-surface-raised p-6">
        <h2 className="font-display text-xl text-content">What your role can do</h2>
        <ul className="mt-5 flex flex-wrap gap-2">
          {grants.map((grant) => (
            <li
              key={grant}
              className="rounded-full bg-surface-sunken px-3 py-1 font-mono text-xs text-content-muted"
            >
              {grant}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-content-subtle">
          Permissions are set by an administrator. Ask the site owner if you need broader access.
        </p>
      </section>
    </div>
  )
}
