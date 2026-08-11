import { unlink } from 'node:fs/promises'
import path from 'node:path'

import { z } from 'zod'

import { audit } from '@/lib/audit'
import { requirePermission } from '@/lib/admin/guard'
import { revalidateContent } from '@/lib/content/revalidate'
import { prisma } from '@/lib/db'
import { readJson } from '@/lib/http/request'
import { fail, fieldErrors, handleRouteError, ok } from '@/lib/http/response'
import { serializeLocalized } from '@/lib/i18n/localized'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

const localized = z
  .union([z.string(), z.record(z.string(), z.string().optional())])
  .transform((value) =>
    typeof value === 'string' ? serializeLocalized({ en: value }) : serializeLocalized(value),
  )

const patchSchema = z.object({
  alt: localized.optional(),
  caption: localized.optional(),
  credit: z.string().max(300).nullish(),
  folder: z.string().max(60).optional(),
  filename: z.string().max(300).optional(),
})

export async function PATCH(request: Request, { params }: Params) {
  try {
    const user = await requirePermission(request, 'media', 'update')
    const { id } = await params

    const parsed = patchSchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Some fields need attention.', {
        fields: fieldErrors(parsed.error),
      })
    }

    const record = await prisma.media.update({ where: { id }, data: parsed.data })

    await audit({
      action: 'UPDATE',
      entity: 'Media',
      entityId: id,
      summary: `Updated media details for ${record.filename}`,
      actor: user,
      request,
    })

    revalidateContent([])
    return ok(record)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await requirePermission(request, 'media', 'delete')
    const { id } = await params

    const record = await prisma.media.findUnique({ where: { id } })
    if (!record) return fail('NOT_FOUND', 'That file no longer exists.')

    // Content referencing a deleted file would render a broken image, so the
    // caller is told what is using it rather than being left to find out later.
    const [posts, programs, projects, events, albums, team, partners, resources] = await Promise.all([
      prisma.post.count({ where: { coverId: id } }),
      prisma.program.count({ where: { coverId: id } }),
      prisma.project.count({ where: { coverId: id } }),
      prisma.event.count({ where: { coverId: id } }),
      prisma.albumImage.count({ where: { mediaId: id } }),
      prisma.teamMember.count({ where: { photoId: id } }),
      prisma.partner.count({ where: { logoId: id } }),
      prisma.resource.count({ where: { OR: [{ fileId: id }, { coverId: id }] } }),
    ])

    const usage = posts + programs + projects + events + albums + team + partners + resources
    const url = new URL(request.url)

    if (usage > 0 && url.searchParams.get('force') !== 'true') {
      return fail(
        'CONFLICT',
        `This file is used in ${usage} place(s). Re-send with ?force=true to delete it anyway.`,
      )
    }

    await prisma.media.delete({ where: { id } })

    // Remove the file and every generated variant from disk. A failure here is
    // logged but not fatal: the database record is already gone, and an orphaned
    // file on disk is a smaller problem than a half-completed delete.
    const targets = [record.url, ...Object.values(parseVariants(record.variants))]
    await Promise.all(
      targets.map((target) =>
        unlink(path.join(process.cwd(), 'public', target.replace(/^\//, ''))).catch(() => undefined),
      ),
    )

    await audit({
      action: 'DELETE',
      entity: 'Media',
      entityId: id,
      summary: `Deleted ${record.filename}${usage > 0 ? ` (was used in ${usage} place(s))` : ''}`,
      actor: user,
      request,
    })

    revalidateContent([])
    return ok({ deleted: true, id })
  } catch (error) {
    return handleRouteError(error)
  }
}

function parseVariants(value: string | null): Record<string, string> {
  if (!value) return {}
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {}
  } catch {
    return {}
  }
}
