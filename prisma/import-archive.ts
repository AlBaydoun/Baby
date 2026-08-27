/* eslint-disable no-console */
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { prisma } from '@/lib/db'
import { processUpload } from '@/lib/media/upload'

import { ALL_IMAGES, LOGO, type ArchiveImage, type Localized } from './archive/manifest'
import { ALBUMS, COMPARISONS, VIDEOS } from './archive/records'

/**
 * Imports the Bint Jbeil archive.
 *
 * Runs the photographs in `content/archive/` through the same pipeline an
 * editor's upload goes through — WebP re-encoding at three widths, a blur
 * placeholder, EXIF orientation applied and stripped — then wires them into
 * albums, before/after comparisons and the association's two videos.
 *
 * Safe to re-run. Every file is keyed on the SHA-256 of its bytes, so a second
 * run reuses the media rows it created the first time instead of filling
 * `public/uploads` with copies. Change a photograph and it is re-processed;
 * change only its alt text and the existing derivatives are kept.
 *
 *   npm run db:import-archive
 */

const ARCHIVE_DIR = path.join(process.cwd(), 'content', 'archive')

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
}

const json = (value: Localized | undefined) => (value ? JSON.stringify(value) : null)

/** Media rows keyed by archive filename, populated as the import runs. */
const mediaByFile = new Map<string, string>()

function idFor(file: string): string {
  const id = mediaByFile.get(file)
  if (!id) throw new Error(`${file} is referenced by a record but is not in the manifest`)
  return id
}

async function importImage(entry: ArchiveImage): Promise<{ id: string; created: boolean }> {
  const absolute = path.join(ARCHIVE_DIR, entry.file)
  const buffer = await readFile(absolute)
  const checksum = createHash('sha256').update(buffer).digest('hex')

  const alt = json(entry.alt)
  const caption = json(entry.caption)

  // The checksum is what makes a re-run cheap: identical bytes mean the WebP
  // derivatives on disk are still correct, so only the text is refreshed.
  const existing = await prisma.media.findFirst({ where: { checksum } })
  if (existing) {
    await prisma.media.update({
      where: { id: existing.id },
      data: { alt, caption, folder: entry.folder },
    })
    return { id: existing.id, created: false }
  }

  const extension = path.extname(entry.file).toLowerCase()
  const mimeType = MIME[extension]
  if (!mimeType) throw new Error(`No MIME type mapped for ${entry.file}`)

  const processed = await processUpload(new File([buffer], entry.file, { type: mimeType }), entry.folder)

  const media = await prisma.media.create({
    data: {
      filename: processed.filename,
      url: processed.url,
      mimeType: processed.mimeType,
      size: processed.size,
      width: processed.width,
      height: processed.height,
      blurDataUrl: processed.blurDataUrl,
      variants: processed.variants ? JSON.stringify(processed.variants) : null,
      folder: entry.folder,
      alt,
      caption,
      checksum: processed.checksum,
    },
  })

  return { id: media.id, created: true }
}

async function importMedia() {
  let created = 0
  for (const entry of ALL_IMAGES) {
    const result = await importImage(entry)
    mediaByFile.set(entry.file, result.id)
    if (result.created) created += 1
  }
  console.log(`  ✓ media — ${ALL_IMAGES.length} images (${created} newly processed)`)
}

async function importAlbums() {
  for (const spec of ALBUMS) {
    const data = {
      title: JSON.stringify(spec.title),
      description: JSON.stringify(spec.description),
      coverId: idFor(spec.coverFile),
      location: JSON.stringify({
        en: 'Bint Jbeil, Lebanon',
        ar: 'بنت جبيل، لبنان',
        fr: 'Bint Jbeil, Liban',
      }),
      featured: spec.featured ?? false,
      order: spec.order,
      status: 'PUBLISHED',
    }

    const album = await prisma.album.upsert({
      where: { slug: spec.slug },
      create: { slug: spec.slug, ...data },
      update: data,
    })

    // Rebuilding the join rows keeps the album's order matching the manifest
    // even after a photograph is moved between albums or dropped from one.
    await prisma.albumImage.deleteMany({ where: { albumId: album.id } })
    await prisma.albumImage.createMany({
      data: spec.files.map((file, index) => ({
        albumId: album.id,
        mediaId: idFor(file),
        order: index * 10,
      })),
    })
  }
  console.log(`  ✓ albums — ${ALBUMS.length}`)
}

/**
 * The project every archive record hangs off, when the seed has created it.
 * Resolved by slug rather than passed in, so the import stays runnable on its
 * own against a database seeded at any point.
 */
async function centreProjectId(): Promise<string | null> {
  const project = await prisma.project.findUnique({ where: { slug: 'the-bint-jbeil-centre' } })
  return project?.id ?? null
}

async function importComparisons() {
  const projectId = await centreProjectId()

  for (const spec of COMPARISONS) {
    const data = {
      projectId,
      title: JSON.stringify(spec.title),
      description: JSON.stringify(spec.description),
      beforeId: idFor(spec.beforeFile),
      afterId: idFor(spec.afterFile),
      beforeLabel: JSON.stringify(spec.beforeLabel),
      afterLabel: JSON.stringify(spec.afterLabel),
      location: JSON.stringify(spec.location),
      featured: spec.featured ?? false,
      order: spec.order,
      status: 'PUBLISHED',
    }

    await prisma.beforeAfter.upsert({
      where: { slug: spec.slug },
      create: { slug: spec.slug, ...data },
      update: data,
    })
  }
  console.log(`  ✓ before/after — ${COMPARISONS.length}`)
}

async function importVideos() {
  const projectId = await centreProjectId()

  for (const spec of VIDEOS) {
    const data = {
      projectId,
      title: JSON.stringify(spec.title),
      description: JSON.stringify(spec.description),
      youtubeUrl: spec.youtubeUrl,
      location: JSON.stringify(spec.location),
      posterId: spec.posterFile ? idFor(spec.posterFile) : null,
      featured: spec.featured ?? false,
      order: spec.order,
      status: 'PUBLISHED',
    }

    await prisma.video.upsert({
      where: { slug: spec.slug },
      create: { slug: spec.slug, ...data },
      update: data,
    })
  }
  console.log(`  ✓ videos — ${VIDEOS.length}`)
}

async function setLogo() {
  const media = await prisma.media.findUnique({ where: { id: idFor(LOGO.file) } })
  if (!media) return

  const value = JSON.stringify(media.url)
  await prisma.setting.upsert({
    where: { key: 'appearance.logo' },
    create: { key: 'appearance.logo', value, type: 'media', group: 'appearance', label: 'Logo', order: 10 },
    update: { value },
  })
  console.log('  ✓ logo')
}

async function main() {
  console.log('▸ Importing the Bint Jbeil archive…')
  await importMedia()
  await importAlbums()
  await importComparisons()
  await importVideos()
  await setLogo()
  console.log('▸ Done.')
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
