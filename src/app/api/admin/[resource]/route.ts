import { audit } from '@/lib/audit'
import { requirePermission } from '@/lib/admin/guard'
import { getResource } from '@/lib/admin/resources'
import {
  buildListOrderBy,
  buildListWhere,
  createSchema,
  getDelegate,
  listInclude,
} from '@/lib/admin/schema'
import {
  applyAuthorConstraints,
  donationReference,
  ensureUniqueSlug,
  prepareUserWrite,
  publicPathsFor,
  saveRevision,
  stripUserSecrets,
} from '@/lib/admin/write-helpers'
import { revalidateContent } from '@/lib/content/revalidate'
import { enforceRateLimit, RATE_LIMITS } from '@/lib/http/rate-limit'
import { readJson } from '@/lib/http/request'
import { created, fail, fieldErrors, handleRouteError, ok } from '@/lib/http/response'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ resource: string }> }

/**
 * Generic collection endpoint.
 *
 * `GET  /api/admin/<resource>` — paginated, searchable, filterable list.
 * `POST /api/admin/<resource>` — create.
 *
 * Behaviour comes entirely from the resource registry, so every model in the
 * CMS gets identical pagination, validation, auditing and cache invalidation
 * without a bespoke handler per model.
 */

export async function GET(request: Request, { params }: Params) {
  try {
    const { resource: name } = await params
    const config = getResource(name)
    if (!config) return fail('NOT_FOUND', `Unknown resource "${name}".`)

    const user = await requirePermission(request, config.domain, 'read')

    const url = new URL(request.url)
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
    const perPage = Math.min(
      Math.max(1, Number(url.searchParams.get('perPage')) || config.perPage || 20),
      200,
    )

    const filters: Record<string, string> = {}
    for (const filter of config.filters ?? []) {
      const value = url.searchParams.get(filter.field)
      if (value) filters[filter.field] = value
    }

    const where = buildListWhere(config, { q: url.searchParams.get('q') ?? undefined, filters })

    // Authors only ever see their own work.
    if (config.ownerField && user.role === 'AUTHOR') {
      where[config.ownerField] = user.id
    }

    const orderBy = buildListOrderBy(config, {
      sort: url.searchParams.get('sort') ?? undefined,
      direction: (url.searchParams.get('direction') as 'asc' | 'desc') ?? undefined,
    })

    const delegate = getDelegate(config.model)
    const include = listInclude(config)

    const [items, total] = await Promise.all([
      delegate.findMany({
        where,
        orderBy,
        skip: (page - 1) * perPage,
        take: perPage,
        ...(include ? { include } : {}),
      }),
      delegate.count({ where }),
    ])

    return ok(config.model === 'user' ? items.map(stripUserSecrets) : items, {
      page,
      perPage,
      total,
      totalPages: Math.max(1, Math.ceil(total / perPage)),
    })
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { resource: name } = await params
    const config = getResource(name)
    if (!config) return fail('NOT_FOUND', `Unknown resource "${name}".`)
    if (config.disableCreate) {
      return fail('FORBIDDEN', `${config.labelPlural} arrive from the public site and cannot be created here.`)
    }

    const user = await requirePermission(request, config.domain, 'create')
    await enforceRateLimit(request, RATE_LIMITS.adminWrite, user.id)

    const body = await readJson<Record<string, unknown>>(request)
    if (!body) return fail('BAD_REQUEST', 'Send a JSON body.')

    const parsed = createSchema(config).safeParse(body)
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Some fields need attention.', {
        fields: fieldErrors(parsed.error),
      })
    }

    const data = { ...parsed.data } as Record<string, unknown>

    applyAuthorConstraints(config, data, user)

    if (config.model === 'user') {
      await prepareUserWrite(data, user, null)
    }

    await ensureUniqueSlug(config.model, data, null)

    if (config.model === 'donation' && !data.reference) {
      data.reference = donationReference()
    }

    const record = (await getDelegate(config.model).create({ data })) as Record<string, unknown>

    await audit({
      action: 'CREATE',
      entity: config.label,
      entityId: String(record.id ?? ''),
      summary: `Created ${config.label.toLowerCase()}`,
      actor: user,
      request,
      changes: { after: data },
    })

    if (config.revisions) {
      await saveRevision(config.label, String(record.id), record, user.id, 'Created')
    }

    revalidateContent(config.cacheTags, publicPathsFor(config, record))

    return created(config.model === 'user' ? stripUserSecrets(record) : record)
  } catch (error) {
    return handleRouteError(error)
  }
}
