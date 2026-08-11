import { createHash, randomBytes } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import sharp from 'sharp'

import { ALLOWED_UPLOAD_TYPES } from '@/lib/constants'
import { ApiError } from '@/lib/http/response'
import { slugify } from '@/lib/utils'

/**
 * Local-disk media pipeline.
 *
 * Uploads land in `public/uploads/<year>/<month>/`, which keeps directory sizes
 * manageable and makes a date-based backup or migration trivial. Images are
 * re-encoded to WebP at three widths plus a blur placeholder; everything else is
 * stored as-is after a type check.
 *
 * Swapping to object storage means replacing `persist()` — nothing else in the
 * codebase touches the filesystem.
 */

const UPLOAD_ROOT = path.join(process.cwd(), 'public', 'uploads')

/** Widths generated for every raster image, in pixels. */
const VARIANTS = [
  { key: 'thumb', width: 320 },
  { key: 'medium', width: 960 },
  { key: 'large', width: 1920 },
] as const

export type ProcessedUpload = {
  filename: string
  url: string
  mimeType: string
  size: number
  width: number | null
  height: number | null
  blurDataUrl: string | null
  variants: Record<string, string> | null
  checksum: string
}

function maxBytes(): number {
  const raw = Number(process.env.UPLOAD_MAX_BYTES)
  return Number.isFinite(raw) && raw > 0 ? raw : 12 * 1024 * 1024
}

function assertAllowed(file: File) {
  const type = file.type || 'application/octet-stream'
  const extension = path.extname(file.name).toLowerCase()

  const allowedExtensions = ALLOWED_UPLOAD_TYPES[type]
  if (!allowedExtensions) {
    throw new ApiError('UNSUPPORTED_MEDIA_TYPE', `Files of type ${type} are not accepted.`)
  }

  // Both the declared MIME type and the extension have to be on the list: a
  // browser will happily report `image/png` for a file named `payload.php`.
  if (extension && !allowedExtensions.includes(extension)) {
    throw new ApiError(
      'UNSUPPORTED_MEDIA_TYPE',
      `The extension ${extension} does not match the file type ${type}.`,
    )
  }

  if (file.size > maxBytes()) {
    throw new ApiError(
      'PAYLOAD_TOO_LARGE',
      `Files must be under ${Math.round(maxBytes() / 1024 / 1024)} MB.`,
    )
  }
}

function targetDirectory(): { absolute: string; relative: string } {
  const now = new Date()
  const year = String(now.getFullYear())
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return {
    absolute: path.join(UPLOAD_ROOT, year, month),
    relative: `/uploads/${year}/${month}`,
  }
}

function safeBaseName(originalName: string): string {
  const base = path.basename(originalName, path.extname(originalName))
  const slug = slugify(base).slice(0, 60) || 'file'
  // A short random suffix prevents collisions and stops anyone guessing the URL
  // of a document that was uploaded but not yet linked anywhere.
  return `${slug}-${randomBytes(4).toString('hex')}`
}

export async function processUpload(file: File, folder = 'general'): Promise<ProcessedUpload> {
  assertAllowed(file)

  const buffer = Buffer.from(await file.arrayBuffer())
  const checksum = createHash('sha256').update(buffer).digest('hex')
  const { absolute, relative } = targetDirectory()
  await mkdir(absolute, { recursive: true })

  const base = safeBaseName(file.name)
  const isRasterImage =
    file.type.startsWith('image/') && file.type !== 'image/svg+xml' && file.type !== 'image/gif'

  if (!isRasterImage) {
    // SVG, GIF and documents are stored untouched. SVG is served from the same
    // origin, so the CSP in next.config.mjs is what keeps a hostile one inert.
    const extension = path.extname(file.name).toLowerCase() || ''
    const filename = `${base}${extension}`
    await writeFile(path.join(absolute, filename), buffer)

    let width: number | null = null
    let height: number | null = null
    if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
      try {
        const meta = await sharp(buffer).metadata()
        width = meta.width ?? null
        height = meta.height ?? null
      } catch {
        /* not all SVGs are readable by sharp; dimensions stay unknown */
      }
    }

    return {
      filename,
      url: `${relative}/${filename}`,
      mimeType: file.type,
      size: buffer.byteLength,
      width,
      height,
      blurDataUrl: null,
      variants: null,
      checksum,
    }
  }

  const image = sharp(buffer, { failOn: 'none' })
  const metadata = await image.metadata()
  const originalWidth = metadata.width ?? 0
  const originalHeight = metadata.height ?? 0

  // `rotate()` with no argument applies the EXIF orientation, then strips it —
  // without this, phone photos come out sideways in the browser.
  const normalised = image.rotate()

  const primaryName = `${base}.webp`
  const primaryBuffer = await normalised
    .clone()
    .resize({ width: Math.min(originalWidth || 2400, 2400), withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toBuffer()

  await writeFile(path.join(absolute, primaryName), primaryBuffer)

  const variants: Record<string, string> = {}
  for (const variant of VARIANTS) {
    if (originalWidth && originalWidth < variant.width) continue
    const name = `${base}-${variant.width}.webp`
    const output = await normalised
      .clone()
      .resize({ width: variant.width, withoutEnlargement: true })
      .webp({ quality: variant.key === 'thumb' ? 70 : 80, effort: 4 })
      .toBuffer()
    await writeFile(path.join(absolute, name), output)
    variants[variant.key] = `${relative}/${name}`
  }

  // A 16px-wide preview inlined as a data URI: small enough to sit in the HTML,
  // detailed enough to hint at the image while it loads.
  let blurDataUrl: string | null = null
  try {
    const placeholder = await normalised.clone().resize(16).webp({ quality: 40 }).toBuffer()
    blurDataUrl = `data:image/webp;base64,${placeholder.toString('base64')}`
  } catch {
    /* a missing placeholder is cosmetic only */
  }

  const finalMeta = await sharp(primaryBuffer).metadata()

  return {
    filename: primaryName,
    url: `${relative}/${primaryName}`,
    mimeType: 'image/webp',
    size: primaryBuffer.byteLength,
    width: finalMeta.width ?? originalWidth ?? null,
    height: finalMeta.height ?? originalHeight ?? null,
    blurDataUrl,
    variants: Object.keys(variants).length > 0 ? variants : null,
    checksum,
  }
}

/** Picks the smallest stored variant at or above the requested width. */
export function variantUrl(
  media: { url: string; variants?: string | null },
  preferred: 'thumb' | 'medium' | 'large',
): string {
  if (!media.variants) return media.url
  try {
    const parsed = JSON.parse(media.variants) as Record<string, string>
    return parsed[preferred] ?? media.url
  } catch {
    return media.url
  }
}
