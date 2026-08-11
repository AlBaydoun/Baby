import { notFound } from 'next/navigation'

import { ResourceForm } from '@/components/admin/resource-form'
import type { MediaRecord } from '@/components/admin/media-picker'
import { toClientConfig } from '@/lib/admin/client-config'
import { getFormRelationOptions } from '@/lib/admin/relations'
import { getResource } from '@/lib/admin/resources'
import { getDelegate, toFormValues } from '@/lib/admin/schema'
import { can } from '@/lib/auth/rbac'
import { requireUser } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import { LOCALES } from '@/lib/i18n/config'
import { parseList } from '@/lib/i18n/localized'
import { formatDateTime, href } from '@/lib/utils'

export const dynamic = 'force-dynamic'

/**
 * Edit screen.
 *
 * Loads the record, resolves any media it references so thumbnails render
 * immediately, and — for models with revision history — shows who last touched
 * it. `new` is handled by a sibling route, so an id of "new" never reaches here.
 */
export default async function EditResourcePage({
  params,
}: {
  params: Promise<{ resource: string; id: string }>
}) {
  const { resource: name, id } = await params
  const config = getResource(name)
  if (!config) notFound()

  const user = await requireUser()
  if (!can(user.role, `${config.domain}:read`)) notFound()

  const record = (await getDelegate(config.model).findUnique({ where: { id } })) as Record<
    string,
    unknown
  > | null

  if (!record) notFound()

  if (config.ownerField && user.role === 'AUTHOR' && record[config.ownerField] !== user.id) {
    notFound()
  }

  const values = toFormValues(config, record)

  // Collect every media id referenced by this record so the form can show
  // thumbnails without a round trip per field.
  const mediaIds = new Set<string>()
  for (const field of config.fields) {
    if (field.type === 'media' && typeof record[field.name] === 'string') {
      mediaIds.add(record[field.name] as string)
    }
    if (field.type === 'mediaList') {
      for (const entry of parseList<string>(record[field.name])) mediaIds.add(entry)
    }
  }

  const [relationOptions, media, lastRevision] = await Promise.all([
    getFormRelationOptions(config.name),
    mediaIds.size > 0
      ? prisma.media.findMany({ where: { id: { in: Array.from(mediaIds) } } })
      : Promise.resolve([]),
    config.revisions
      ? prisma.revision.findFirst({
          where: { entity: config.label, entityId: id },
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { name: true } } },
        })
      : Promise.resolve(null),
  ])

  const canEdit = can(user.role, `${config.domain}:update`)

  const hiddenFields = !canEdit
    ? config.fields.map((field) => field.name)
    : user.role === 'AUTHOR'
      ? config.fields
          .filter((field) => field.name === config.ownerField || field.requires === 'content:publish')
          .map((field) => field.name)
      : []

  const publicPath = config.publicPath?.(record)
  const isLive = record.status === 'PUBLISHED'

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <ResourceForm
        config={toClientConfig(config)}
        initialValues={values}
        relationOptions={relationOptions}
        initialMedia={media as unknown as MediaRecord[]}
        recordId={id}
        publicUrl={publicPath && isLive ? href(publicPath, LOCALES[0]) : null}
        hiddenFields={hiddenFields}
      />

      {lastRevision ? (
        <p className="text-sm text-content-subtle">
          Last saved by {lastRevision.user?.name ?? 'an unknown user'} on{' '}
          {formatDateTime(lastRevision.createdAt)}.
        </p>
      ) : null}
    </div>
  )
}
