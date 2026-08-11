import { notFound } from 'next/navigation'

import { can } from '@/lib/auth/rbac'
import { requireUser } from '@/lib/auth/session'
import { getSettings, SETTING_DEFINITIONS } from '@/lib/settings'

import { SettingsForm } from './settings-form'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const user = await requireUser()
  if (!can(user.role, 'settings:read')) notFound()

  const values = await getSettings()

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <h1 className="font-display text-3xl text-content">Settings</h1>
        <p className="mt-1.5 text-content-muted">
          Organisation details, contact information, social links and search-engine defaults. These
          values appear across the public site.
        </p>
      </div>

      <SettingsForm
        definitions={SETTING_DEFINITIONS}
        values={values}
        canEdit={can(user.role, 'settings:update')}
      />
    </div>
  )
}
