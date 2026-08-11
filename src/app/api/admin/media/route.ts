import { audit } from '@/lib/audit'
import { requirePermission } from '@/lib/admin/guard'
import { revalidateContent } from '@/lib/content/revalidate'
import { prisma } from '@/lib/db'
import { enforceRateLimit, RATE_LIMITS } from '@/lib/http/rate-limit'
import { created, fail, handleRouteError, ok } from '@/lib/http/response'
import { serializeLocalized } from '@/lib/i18n/localized'
import { processUpload } from '@/lib/media/upload'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Large uploads stream in; the default body-size cap does not apply to FormData
// read through the Web API, but the handler still enforces UPLOAD_MAX_BYTES.
export const maxDuration = 60

/** `GET /api/admin/media` — the media library, paginated and filterable. */
export async function GET(request: Request) {
  try {
    await requirePermission(request, 'media', 'read')

    const url = new URL(request.url)
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
    const perPage = Math.min(Math.max(1, Number(url.searchParams.get('perPage')) || 40), 200)
    const folder = url.searchParams.get('folder') ?? undefined
    const term = url.searchParams.get('q')?.trim()
    const imagesOnly = url.searchParams.get('images') === 'true'

    const where = {
      ...(folder ? { folder } : {}),
      ...(imagesOnly ? { mimeType: { startsWith: 'image/' } } : {}),
      ...(term
        ? {
            OR: [
              { filename: { contains: term } },
              { alt: { contains: term } },
              { caption: { contains: term } },
              { credit: { contains: term } },
            ],
          }
        : {}),
    }

    const [items, total] = await Promise.all([
      prisma.media.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
        include: { uploadedBy: { select: { id: true, name: true } } },
      }),
      prisma.media.count({ where }),
    ])

    return ok(items, {
      page,
      perPage,
      total,
      totalPages: Math.max(1, Math.ceil(total / perPage)),
    })
  } catch (error) {
    return handleRouteError(error)
  }
}

/**
 * `POST /api/admin/media` — multipart upload.
 *
 * Accepts several files in one request so drag-and-drop of a whole folder is a
 * single round trip. Each file is processed independently: one rejected file
 * does not discard the rest, and the response reports per-file outcomes.
 */
export async function POST(request: Request) {
  try {
    const user = await requirePermission(request, 'media', 'create')
    await enforceRateLimit(request, RATE_LIMITS.upload, user.id)

    const contentType = request.headers.get('content-type') ?? ''
    if (!contentType.includes('multipart/form-data')) {
      return fail('UNSUPPORTED_MEDIA_TYPE', 'Send the files as multipart/form-data.')
    }

    const form = await request.formData()
    const files = form.getAll('files').filter((entry): entry is File => entry instanceof File)
    const folder = String(form.get('folder') ?? 'general')

    if (files.length === 0) return fail('BAD_REQUEST', 'No files were attached.')
    if (files.length > 20) return fail('BAD_REQUEST', 'Upload at most 20 files at a time.')

    const uploaded: unknown[] = []
    const rejected: Array<{ filename: string; reason: string }> = []

    for (const file of files) {
      try {
        const processed = await processUpload(file, folder)

        // The same file uploaded twice reuses the existing record rather than
        // filling the library with duplicates.
        const duplicate = await prisma.media.findFirst({ where: { checksum: processed.checksum } })
        if (duplicate) {
          uploaded.push(duplicate)
          continue
        }

        const record = await prisma.media.create({
          data: {
            filename: processed.filename,
            url: processed.url,
            mimeType: processed.mimeType,
            size: processed.size,
            width: processed.width,
            height: processed.height,
            blurDataUrl: processed.blurDataUrl,
            variants: processed.variants ? JSON.stringify(processed.variants) : null,
            checksum: processed.checksum,
            folder,
            alt: serializeLocalized({ en: '' }),
            uploadedById: user.id,
          },
        })

        uploaded.push(record)
      } catch (error) {
        rejected.push({
          filename: file.name,
          reason: error instanceof Error ? error.message : 'Could not process this file.',
        })
      }
    }

    if (uploaded.length > 0) {
      await audit({
        action: 'UPLOAD',
        entity: 'Media',
        summary: `Uploaded ${uploaded.length} file(s) to ${folder}`,
        actor: user,
        request,
      })
      revalidateContent([])
    }

    if (uploaded.length === 0) {
      return fail('BAD_REQUEST', rejected[0]?.reason ?? 'No files could be processed.')
    }

    return created({ uploaded, rejected })
  } catch (error) {
    return handleRouteError(error)
  }
}
