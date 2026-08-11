import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Icon } from '@/components/icons'
import { can } from '@/lib/auth/rbac'
import { requireUser } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import { cn, formatDateTime, formatNumber } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const ACTION_TONE: Record<string, string> = {
  CREATE: 'bg-cedar-100 text-cedar-800 dark:bg-cedar-900/60 dark:text-cedar-200',
  UPDATE: 'bg-surface-sunken text-content-muted',
  DELETE: 'bg-danger/10 text-danger',
  PUBLISH: 'bg-cedar-100 text-cedar-800 dark:bg-cedar-900/60 dark:text-cedar-200',
  UNPUBLISH: 'bg-ember-100 text-ember-800 dark:bg-ember-900/40 dark:text-ember-200',
  LOGIN: 'bg-info/10 text-info',
  LOGIN_FAILED: 'bg-danger/10 text-danger',
  LOGOUT: 'bg-surface-sunken text-content-muted',
  SETTINGS_CHANGE: 'bg-ember-100 text-ember-800 dark:bg-ember-900/40 dark:text-ember-200',
  PASSWORD_CHANGE: 'bg-info/10 text-info',
}

/**
 * Activity log.
 *
 * Read-only by design: an audit trail that can be edited from the interface it
 * audits is not an audit trail. Entries are pruned on a retention schedule, not
 * deleted by hand.
 */
export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const user = await requireUser()
  if (!can(user.role, 'audit:read')) notFound()

  const query = await searchParams
  const single = (key: string) => {
    const value = query[key]
    return Array.isArray(value) ? value[0] : value
  }

  const page = Math.max(1, Number(single('page')) || 1)
  const perPage = 50
  const action = single('action')
  const entity = single('entity')

  const where = {
    ...(action ? { action } : {}),
    ...(entity ? { entity } : {}),
  }

  const [entries, total, actions, entities] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.groupBy({ by: ['action'], _count: { _all: true } }),
    prisma.auditLog.groupBy({ by: ['entity'], _count: { _all: true } }),
  ])

  const totalPages = Math.max(1, Math.ceil(total / perPage))

  const buildHref = (overrides: Record<string, string | undefined>) => {
    const next = new URLSearchParams()
    if (action) next.set('action', action)
    if (entity) next.set('entity', entity)
    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) next.delete(key)
      else next.set(key, value)
    }
    const suffix = next.toString()
    return `/admin/audit${suffix ? `?${suffix}` : ''}`
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-content">Activity log</h1>
        <p className="mt-1.5 text-content-muted">
          Every change made through the admin, with who made it and what moved.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface-raised p-3">
        <Link
          href={buildHref({ action: undefined, entity: undefined, page: undefined })}
          className={cn(
            'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
            !action && !entity
              ? 'border-cedar-700 bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
              : 'border-line text-content-muted hover:text-content',
          )}
        >
          All
        </Link>

        {actions.map((entry) => (
          <Link
            key={entry.action}
            href={buildHref({ action: entry.action, page: undefined })}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
              action === entry.action
                ? 'border-cedar-700 bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                : 'border-line text-content-muted hover:text-content',
            )}
          >
            {entry.action.replace(/_/g, ' ').toLowerCase()}
            <span className="ms-1.5 opacity-60">{entry._count._all}</span>
          </Link>
        ))}

      </div>

      {/* Record types, as links so each filter state stays a shareable URL. */}
      {entities.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
            Record type
          </span>
          {entities.map((entry) => (
            <Link
              key={entry.entity}
              href={buildHref({
                entity: entity === entry.entity ? undefined : entry.entity,
                page: undefined,
              })}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                entity === entry.entity
                  ? 'border-ember-500 bg-ember-500 text-white'
                  : 'border-line text-content-muted hover:text-content',
              )}
            >
              {entry.entity}
              <span className="ms-1.5 opacity-60">{entry._count._all}</span>
            </Link>
          ))}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-line bg-surface-raised">
        {entries.length === 0 ? (
          <p className="px-6 py-16 text-center text-sm text-content-subtle">No entries recorded.</p>
        ) : (
          <ul className="divide-y divide-line">
            {entries.map((entry) => (
              <li key={entry.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start gap-3">
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-1 text-2xs font-semibold uppercase tracking-wider',
                      ACTION_TONE[entry.action] ?? 'bg-surface-sunken text-content-muted',
                    )}
                  >
                    {entry.action.replace(/_/g, ' ')}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-content">
                      {entry.summary ?? `${entry.action} on ${entry.entity}`}
                    </p>
                    <p className="mt-1 text-xs text-content-subtle">
                      {entry.actorLabel ?? 'System'} · {entry.entity}
                      {entry.entityId ? ` · ${entry.entityId.slice(0, 8)}` : ''}
                      {entry.ip ? ` · ${entry.ip}` : ''}
                    </p>

                    {entry.changes ? (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-medium text-cedar-800 hover:text-ember-600 dark:text-cedar-200">
                          View changes
                        </summary>
                        <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-surface-sunken p-3 font-mono text-2xs leading-relaxed text-content-muted" dir="ltr">
                          {JSON.stringify(JSON.parse(entry.changes), null, 2)}
                        </pre>
                      </details>
                    ) : null}
                  </div>

                  <time
                    dateTime={entry.createdAt.toISOString()}
                    className="shrink-0 text-xs text-content-subtle"
                  >
                    {formatDateTime(entry.createdAt)}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-content-subtle">
            Page {formatNumber(page)} of {formatNumber(totalPages)} · {formatNumber(total)} entries
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={buildHref({ page: String(page - 1) })} className="btn-outline btn-sm">
                <Icon name="chevronLeft" size={15} />
                Previous
              </Link>
            ) : null}
            {page < totalPages ? (
              <Link href={buildHref({ page: String(page + 1) })} className="btn-outline btn-sm">
                Next
                <Icon name="chevronRight" size={15} />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
