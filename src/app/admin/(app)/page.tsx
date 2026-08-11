import Link from 'next/link'

import { Icon, type IconName } from '@/components/icons'
import { can } from '@/lib/auth/rbac'
import { getCurrentUser } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import { cn, formatCurrency, formatDate, formatNumber, truncate } from '@/lib/utils'

export const dynamic = 'force-dynamic'

/**
 * Dashboard.
 *
 * Ordered by what needs a decision, not by what is easiest to count: unanswered
 * messages and pending applications come first, published-content totals last.
 */
export default async function AdminDashboard() {
  const user = await getCurrentUser()
  if (!user) return null

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

  const [
    newMessages,
    newVolunteers,
    newApplications,
    drafts,
    publishedPosts,
    projects,
    upcomingEvents,
    subscribers,
    donationSummary,
    recentActivity,
    recentMessages,
  ] = await Promise.all([
    prisma.contactMessage.count({ where: { status: 'NEW' } }),
    prisma.volunteerApplication.count({ where: { status: 'NEW' } }),
    prisma.jobApplication.count({ where: { status: 'NEW' } }),
    prisma.post.count({ where: { status: { in: ['DRAFT', 'REVIEW'] } } }),
    prisma.post.count({ where: { status: 'PUBLISHED' } }),
    prisma.project.count({ where: { status: 'PUBLISHED' } }),
    prisma.event.count({ where: { status: 'PUBLISHED', startAt: { gte: new Date() } } }),
    prisma.subscriber.count({ where: { status: 'ACTIVE' } }),
    prisma.donation.aggregate({
      where: { createdAt: { gte: thirtyDaysAgo } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
    prisma.contactMessage.findMany({
      where: { status: 'NEW' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ])

  const actionCards = [
    {
      label: 'Unread messages',
      value: newMessages,
      href: '/admin/messages',
      icon: 'inbox' as IconName,
      urgent: newMessages > 0,
      permission: can(user.role, 'submissions:read'),
    },
    {
      label: 'New volunteers',
      value: newVolunteers,
      href: '/admin/volunteers',
      icon: 'heart' as IconName,
      urgent: newVolunteers > 0,
      permission: can(user.role, 'submissions:read'),
    },
    {
      label: 'Job applications',
      value: newApplications,
      href: '/admin/applications',
      icon: 'fileCheck' as IconName,
      urgent: newApplications > 0,
      permission: can(user.role, 'submissions:read'),
    },
    {
      label: 'Drafts awaiting review',
      value: drafts,
      href: '/admin/posts?status=DRAFT',
      icon: 'edit' as IconName,
      urgent: false,
      permission: can(user.role, 'content:read'),
    },
  ].filter((card) => card.permission)

  const contentStats = [
    { label: 'Published articles', value: publishedPosts, href: '/admin/posts' },
    { label: 'Live projects', value: projects, href: '/admin/projects' },
    { label: 'Upcoming events', value: upcomingEvents, href: '/admin/events' },
    { label: 'Newsletter subscribers', value: subscribers, href: '/admin/subscribers' },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div>
        <h1 className="font-display text-3xl text-content">
          Good to see you, {user.name.split(' ')[0]}
        </h1>
        <p className="mt-1.5 text-content-muted">
          Here is what is waiting for a decision this morning.
        </p>
      </div>

      {/* Needs attention */}
      {actionCards.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {actionCards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className={cn(
                'group rounded-2xl border bg-surface-raised p-6 transition-all hover:-translate-y-0.5 hover:shadow-soft',
                card.urgent ? 'border-ember-300 dark:border-ember-800' : 'border-line',
              )}
            >
              <div className="flex items-start justify-between">
                <span
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-xl',
                    card.urgent
                      ? 'bg-ember-500 text-white'
                      : 'bg-surface-sunken text-content-muted',
                  )}
                >
                  <Icon name={card.icon} size={19} />
                </span>
                <Icon
                  name="arrowUpRight"
                  size={16}
                  className="text-content-subtle transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </div>

              <p className="mt-5 font-display text-4xl leading-none text-content">
                {formatNumber(card.value)}
              </p>
              <p className="mt-2 text-sm text-content-muted">{card.label}</p>
            </Link>
          ))}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Recent inbox */}
        {can(user.role, 'submissions:read') ? (
          <section className="rounded-2xl border border-line bg-surface-raised">
            <header className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="font-semibold text-content">Latest messages</h2>
              <Link
                href="/admin/messages"
                className="text-sm font-medium text-cedar-800 hover:text-ember-600 dark:text-cedar-200"
              >
                Open inbox
              </Link>
            </header>

            {recentMessages.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-content-subtle">
                No unread messages. The inbox is clear.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {recentMessages.map((message) => (
                  <li key={message.id}>
                    <Link
                      href={`/admin/messages/${message.id}`}
                      className="flex items-start gap-4 px-6 py-4 transition-colors hover:bg-surface-sunken"
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-xs font-semibold text-content-muted">
                        {message.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="truncate font-medium text-content">{message.subject}</span>
                          <span className="shrink-0 text-xs text-content-subtle">
                            {formatDate(message.createdAt, 'en', { month: 'short', day: 'numeric' })}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-content-subtle">
                          {message.name} · {truncate(message.message, 70)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        {/* Activity */}
        <section className="rounded-2xl border border-line bg-surface-raised">
          <header className="flex items-center justify-between border-b border-line px-6 py-4">
            <h2 className="font-semibold text-content">Recent activity</h2>
            {can(user.role, 'audit:read') ? (
              <Link
                href="/admin/audit"
                className="text-sm font-medium text-cedar-800 hover:text-ember-600 dark:text-cedar-200"
              >
                Full log
              </Link>
            ) : null}
          </header>

          {recentActivity.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-content-subtle">Nothing yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recentActivity.map((entry) => (
                <li key={entry.id} className="px-6 py-3.5">
                  <p className="text-sm text-content">
                    {entry.summary ?? `${entry.action} ${entry.entity}`}
                  </p>
                  <p className="mt-0.5 text-xs text-content-subtle">
                    {entry.actorLabel?.split(' <')[0] ?? 'System'} ·{' '}
                    {formatDate(entry.createdAt, 'en', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Content totals + donations */}
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-2xl border border-line bg-surface-raised p-6">
          <h2 className="font-semibold text-content">Content</h2>
          <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {contentStats.map((stat) => (
              <Link key={stat.href} href={stat.href} className="group">
                <dt className="text-xs uppercase tracking-wider text-content-subtle">
                  {stat.label}
                </dt>
                <dd className="mt-1.5 font-display text-3xl text-content group-hover:text-cedar-800 dark:group-hover:text-cedar-200">
                  {formatNumber(stat.value)}
                </dd>
              </Link>
            ))}
          </dl>
        </section>

        {can(user.role, 'donations:read') ? (
          <section className="rounded-2xl border border-line bg-cedar-950 p-6 text-sand-100">
            <h2 className="font-semibold text-sand-50">Donations · last 30 days</h2>
            <p className="mt-6 font-display text-4xl leading-none text-sand-50">
              {formatCurrency(donationSummary._sum.amount ?? 0, 'USD')}
            </p>
            <p className="mt-2 text-sm text-sand-300">
              {formatNumber(donationSummary._count._all)} gift(s) recorded
            </p>
            <Link
              href="/admin/donations"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ember-300 hover:text-ember-200"
            >
              Open donations
              <Icon name="arrowRight" size={15} />
            </Link>
          </section>
        ) : null}
      </div>
    </div>
  )
}
