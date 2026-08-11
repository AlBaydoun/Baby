import { z } from 'zod'

import { audit } from '@/lib/audit'
import { requirePermission } from '@/lib/admin/guard'
import { revalidateContent } from '@/lib/content/revalidate'
import { readJson } from '@/lib/http/request'
import { fail, handleRouteError, ok } from '@/lib/http/response'
import { getSettings, setSettings, SETTING_DEFINITIONS } from '@/lib/settings'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const KNOWN_KEYS = new Set(SETTING_DEFINITIONS.map((definition) => definition.key))

const payloadSchema = z.object({
  values: z.record(z.string(), z.unknown()),
})

export async function GET(request: Request) {
  try {
    await requirePermission(request, 'settings', 'read')
    const values = await getSettings()
    return ok({ definitions: SETTING_DEFINITIONS, values })
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requirePermission(request, 'settings', 'update')

    const parsed = payloadSchema.safeParse(await readJson(request))
    if (!parsed.success) return fail('BAD_REQUEST', 'Send { values: { key: value } }.')

    // Only keys declared in SETTING_DEFINITIONS are writable — otherwise the
    // settings table becomes an unvalidated key-value store anyone with admin
    // access can put arbitrary data into.
    const accepted: Record<string, unknown> = {}
    const ignored: string[] = []

    for (const [key, value] of Object.entries(parsed.data.values)) {
      if (KNOWN_KEYS.has(key)) accepted[key] = value
      else ignored.push(key)
    }

    if (Object.keys(accepted).length === 0) {
      return fail('BAD_REQUEST', 'None of the supplied keys are recognised settings.')
    }

    await setSettings(accepted)

    await audit({
      action: 'SETTINGS_CHANGE',
      entity: 'Setting',
      summary: `Updated ${Object.keys(accepted).length} setting(s): ${Object.keys(accepted).join(', ')}`,
      actor: user,
      request,
      changes: { after: accepted },
    })

    revalidateContent(['settings'])

    return ok({ saved: Object.keys(accepted), ignored })
  } catch (error) {
    return handleRouteError(error)
  }
}
