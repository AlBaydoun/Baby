import { prisma } from '@/lib/db'
import { handleRouteError, ok } from '@/lib/http/response'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Liveness and readiness probe.
 *
 * Reports the database round-trip so a load balancer can pull an instance whose
 * connection pool has gone bad, not merely one whose process has died.
 */
export async function GET() {
  const startedAt = Date.now()

  try {
    await prisma.$queryRaw`SELECT 1`

    return ok({
      status: 'healthy',
      database: { reachable: true, latencyMs: Date.now() - startedAt },
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[health] database unreachable', error)
    return handleRouteError(error)
  }
}
