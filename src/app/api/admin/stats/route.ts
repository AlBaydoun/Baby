import { requirePermission } from '@/lib/admin/guard'
import { prisma } from '@/lib/db'
import { handleRouteError, ok } from '@/lib/http/response'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** `GET /api/admin/stats` — counts behind the dashboard tiles. */
export async function GET(request: Request) {
  try {
    await requirePermission(request, 'analytics', 'read')

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

    const [
      posts,
      drafts,
      programs,
      projects,
      events,
      newMessages,
      newVolunteers,
      newApplications,
      subscribers,
      donationTotal,
      recentDonations,
      mediaCount,
      users,
    ] = await Promise.all([
      prisma.post.count({ where: { status: 'PUBLISHED' } }),
      prisma.post.count({ where: { status: { in: ['DRAFT', 'REVIEW'] } } }),
      prisma.program.count({ where: { status: 'PUBLISHED' } }),
      prisma.project.count({ where: { status: 'PUBLISHED' } }),
      prisma.event.count({ where: { status: 'PUBLISHED', startAt: { gte: new Date() } } }),
      prisma.contactMessage.count({ where: { status: 'NEW' } }),
      prisma.volunteerApplication.count({ where: { status: 'NEW' } }),
      prisma.jobApplication.count({ where: { status: 'NEW' } }),
      prisma.subscriber.count({ where: { status: 'ACTIVE' } }),
      prisma.donation.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.donation.aggregate({
        where: { createdAt: { gte: thirtyDaysAgo } },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.media.count(),
      prisma.user.count({ where: { isActive: true } }),
    ])

    return ok({
      content: { posts, drafts, programs, projects, events, media: mediaCount },
      inbox: { newMessages, newVolunteers, newApplications },
      audience: { subscribers, users },
      donations: {
        completedTotal: donationTotal._sum.amount ?? 0,
        completedCount: donationTotal._count._all,
        last30DaysTotal: recentDonations._sum.amount ?? 0,
        last30DaysCount: recentDonations._count._all,
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
