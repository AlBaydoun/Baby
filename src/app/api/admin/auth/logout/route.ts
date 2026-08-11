import { audit } from '@/lib/audit'
import { destroySession, getCurrentUser } from '@/lib/auth/session'
import { handleRouteError, ok } from '@/lib/http/response'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    await destroySession()

    if (user) {
      await audit({
        action: 'LOGOUT',
        entity: 'User',
        entityId: user.id,
        summary: `${user.name} signed out`,
        actor: user,
        request,
      })
    }

    return ok({ signedOut: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
