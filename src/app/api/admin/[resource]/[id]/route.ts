import { audit, diffRecords } from '@/lib/audit'
import { requirePermission } from '@/lib/admin/guard'
import { getResource } from '@/lib/admin/resources'
import { getDelegate, updateSchema } from '@/lib/admin/schema'
import {
  applyAuthorConstraints,
  ensureUniqueSlug,
  prepareUserWrite,
  publicPathsFor,
  saveRevision,
  stripUserSecrets,
} from '@/lib/admin/write-helpers'
import { revalidateContent } from '@/lib/content/revalidate'
import { enforceRateLimit, RATE_LIMITS } from '@/lib/http/rate-limit'
import { readJson } from '@/lib/http/request'
import { fail, fieldErrors, handleRouteError, ok } from '@/lib/http/response'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ resource: string; id: string }> }

/**
 * Generic item endpoint: read, update and delete a single record of any
 * registered resource.
 */

export async function GET(request: Request, { params }: Params) {
  try {
    const { resource: name, id } = await params
    const config = getResource(name)
    if (!config) return fail('NOT_FOUND', `Unknown resource "${name}".`)

    const user = await requirePermission(request, config.domain, 'read')

    const record = (await getDelegate(config.model).findUnique({ where: { id } })) as Record<
      string,
      unknown
    > | null

    if (!record) return fail('NOT_FOUND', `That ${config.label.toLowerCase()} no longer exists.`)

    if (config.ownerField && user.role === 'AUTHOR' && record[config.ownerField] !== user.id) {
      return fail('FORBIDDEN', 'You can only open your own content.')
    }

    return ok(config.model === 'user' ? stripUserSecrets(record) : record)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { resource: name, id } = await params
    const config = getResource(name)
    if (!config) return fail('NOT_FOUND', `Unknown resource "${name}".`)

    const user = await requirePermission(request, config.domain, 'update')
    await enforceRateLimit(request, RATE_LIMITS.adminWrite, user.id)

    const delegate = getDelegate(config.model)
    const existing = (await delegate.findUnique({ where: { id } })) as Record<string, unknown> | null
    if (!existing) return fail('NOT_FOUND', `That ${config.label.toLowerCase()} no longer exists.`)

    if (config.ownerField && user.role === 'AUTHOR' && existing[config.ownerField] !== user.id) {
      return fail('FORBIDDEN', 'You can only edit your own content.')
    }

    const body = await readJson<Record<string, unknown>>(request)
    if (!body) return fail('BAD_REQUEST', 'Send a JSON body.')

    const parsed = updateSchema(config).safeParse(body)
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Some fields need attention.', {
        fields: fieldErrors(parsed.error),
      })
    }

    const data = { ...parsed.data } as Record<string, unknown>
    if (Object.keys(data).length === 0) {
      return ok(config.model === 'user' ? stripUserSecrets(existing) : existing)
    }

    applyAuthorConstraints(config, data, user)

    if (config.model === 'user') {
      await prepareUserWrite(data, user, {
        id: String(existing.id),
        role: String(existing.role),
      })
    }

    await ensureUniqueSlug(config.model, data, id)

    // Publishing for the first time stamps the date if the editor left it blank.
    if (
      data.status === 'PUBLISHED' &&
      'publishedAt' in existing &&
      !existing.publishedAt &&
      !data.publishedAt
    ) {
      data.publishedAt = new Date()
    }

    const record = (await delegate.update({ where: { id }, data })) as Record<string, unknown>

    const statusChanged = data.status !== undefined && data.status !== existing.status
    const action =
      statusChanged && data.status === 'PUBLISHED'
        ? 'PUBLISH'
        : statusChanged && existing.status === 'PUBLISHED'
          ? 'UNPUBLISH'
          : 'UPDATE'

    await audit({
      action,
      entity: config.label,
      entityId: id,
      summary: `${action === 'UPDATE' ? 'Updated' : action === 'PUBLISH' ? 'Published' : 'Unpublished'} ${config.label.toLowerCase()}`,
      actor: user,
      request,
      changes: diffRecords(existing, record),
    })

    if (config.revisions) await saveRevision(config.label, id, record, user.id)

    revalidateContent(config.cacheTags, [
      ...publicPathsFor(config, existing),
      ...publicPathsFor(config, record),
    ])

    return ok(config.model === 'user' ? stripUserSecrets(record) : record)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const { resource: name, id } = await params
    const config = getResource(name)
    if (!config) return fail('NOT_FOUND', `Unknown resource "${name}".`)
    if (config.disableDelete) {
      return fail('FORBIDDEN', `${config.labelPlural} cannot be deleted.`)
    }

    const user = await requirePermission(request, config.domain, 'delete')

    const delegate = getDelegate(config.model)
    const existing = (await delegate.findUnique({ where: { id } })) as Record<string, unknown> | null
    if (!existing) return fail('NOT_FOUND', `That ${config.label.toLowerCase()} no longer exists.`)

    if (config.ownerField && user.role === 'AUTHOR' && existing[config.ownerField] !== user.id) {
      return fail('FORBIDDEN', 'You can only delete your own content.')
    }

    // Deleting the account you are signed in with would strand the session and,
    // if it is the last owner, lock everyone out of the admin permanently.
    if (config.model === 'user') {
      if (id === user.id) return fail('BAD_REQUEST', 'You cannot delete your own account.')
      if (existing.role === 'OWNER' && user.role !== 'OWNER') {
        return fail('FORBIDDEN', 'Only an owner can delete an owner account.')
      }
      if (existing.role === 'OWNER') {
        const owners = await delegate.count({ where: { role: 'OWNER' } })
        if (owners <= 1) return fail('BAD_REQUEST', 'The last owner account cannot be deleted.')
      }
    }

    await delegate.delete({ where: { id } })

    await audit({
      action: 'DELETE',
      entity: config.label,
      entityId: id,
      summary: `Deleted ${config.label.toLowerCase()}`,
      actor: user,
      request,
      changes: { before: existing },
    })

    revalidateContent(config.cacheTags, publicPathsFor(config, existing))

    return ok({ deleted: true, id })
  } catch (error) {
    return handleRouteError(error)
  }
}
