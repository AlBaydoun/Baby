import { notFound } from 'next/navigation'

import { can } from '@/lib/auth/rbac'
import { requireUser } from '@/lib/auth/session'
import { prisma } from '@/lib/db'
import { MEDIA_FOLDERS } from '@/lib/constants'

import { MediaLibrary } from './media-library'

export const dynamic = 'force-dynamic'

export default async function MediaPage() {
  const user = await requireUser()
  if (!can(user.role, 'media:read')) notFound()

  const [total, totalSize] = await Promise.all([
    prisma.media.count(),
    prisma.media.aggregate({ _sum: { size: true } }),
  ])

  return (
    <div className="mx-auto max-w-7xl">
      <MediaLibrary
        folders={[...MEDIA_FOLDERS]}
        canUpload={can(user.role, 'media:create')}
        canEdit={can(user.role, 'media:update')}
        canDelete={can(user.role, 'media:delete')}
        totalCount={total}
        totalBytes={totalSize._sum.size ?? 0}
      />
    </div>
  )
}
