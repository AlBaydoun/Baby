import { notFound } from 'next/navigation'

import { ResourceForm } from '@/components/admin/resource-form'
import { toClientConfig } from '@/lib/admin/client-config'
import { getFormRelationOptions } from '@/lib/admin/relations'
import { getResource } from '@/lib/admin/resources'
import { defaultFormValues } from '@/lib/admin/schema'
import { can } from '@/lib/auth/rbac'
import { requireUser } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'

export default async function NewResourcePage({
  params,
}: {
  params: Promise<{ resource: string }>
}) {
  const { resource: name } = await params
  const config = getResource(name)
  if (!config || config.disableCreate) notFound()

  const user = await requireUser()
  if (!can(user.role, `${config.domain}:create`)) notFound()

  const relationOptions = await getFormRelationOptions(config.name)

  // Fields an author must not set on their own content — the API enforces the
  // same rules, this just keeps the form honest about what it can change.
  const hiddenFields =
    user.role === 'AUTHOR'
      ? config.fields
          .filter((field) => field.name === config.ownerField || field.requires === 'content:publish')
          .map((field) => field.name)
      : []

  return (
    <div className="mx-auto max-w-5xl">
      <ResourceForm
        config={toClientConfig(config)}
        initialValues={defaultFormValues(config)}
        relationOptions={relationOptions}
        initialMedia={[]}
        hiddenFields={hiddenFields}
      />
    </div>
  )
}
