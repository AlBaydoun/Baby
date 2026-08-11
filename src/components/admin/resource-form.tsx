'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

import { Icon } from '@/components/icons'
import { api } from '@/lib/admin/client'
import type { ClientResourceConfig } from '@/lib/admin/client-config'
import type { RelationOption } from '@/lib/admin/relations'
import { FIELD_GROUP_LABELS, FIELD_GROUP_ORDER, type FieldGroup } from '@/lib/admin/resources'
import { cn } from '@/lib/utils'

import { FieldRenderer } from './field-renderer'
import type { MediaRecord } from './media-picker'

type Props = {
  config: ClientResourceConfig
  initialValues: Record<string, unknown>
  relationOptions: Record<string, RelationOption[]>
  initialMedia: MediaRecord[]
  recordId?: string
  publicUrl?: string | null
  /** Fields the current user may not edit, hidden rather than disabled. */
  hiddenFields?: string[]
}

/**
 * The create/edit form for any registered resource.
 *
 * Fields are grouped into tabs by their `group`, which keeps a thirty-field
 * model (projects) as approachable as a five-field one. Unsaved changes are
 * tracked so navigating away warns rather than silently discarding work.
 */
export function ResourceForm({
  config,
  initialValues,
  relationOptions,
  initialMedia,
  recordId,
  publicUrl,
  hiddenFields = [],
}: Props) {
  const router = useRouter()
  const [values, setValues] = useState<Record<string, unknown>>(initialValues)
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [mediaById, setMediaById] = useState<Record<string, MediaRecord>>(
    Object.fromEntries(initialMedia.map((record) => [record.id, record])),
  )

  const visibleFields = useMemo(
    () => config.fields.filter((field) => !hiddenFields.includes(field.name)),
    [config.fields, hiddenFields],
  )

  const groups = useMemo(() => {
    return FIELD_GROUP_ORDER.map((group) => ({
      key: group,
      label: FIELD_GROUP_LABELS[group],
      fields: visibleFields.filter((field) => (field.group ?? 'content') === group),
    })).filter((group) => group.fields.length > 0)
  }, [visibleFields])

  const [activeGroup, setActiveGroup] = useState<FieldGroup>(groups[0]?.key ?? 'content')

  // Warn before leaving with unsaved edits. Browsers ignore custom text here,
  // but the prompt itself is what prevents the loss.
  useEffect(() => {
    if (!dirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const setValue = (name: string, value: unknown) => {
    setValues((current) => ({ ...current, [name]: value }))
    setDirty(true)
    setErrors((current) => {
      if (!current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })
  }

  const rememberMedia = (records: MediaRecord[]) => {
    setMediaById((current) => ({
      ...current,
      ...Object.fromEntries(records.map((record) => [record.id, record])),
    }))
  }

  /** Which tab holds the first error — jumped to on a failed save. */
  const groupForField = (name: string): FieldGroup => {
    const field = config.fields.find((entry) => entry.name === name)
    return (field?.group ?? 'content') as FieldGroup
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setMessage(null)
    setErrors({})

    const payload: Record<string, unknown> = {}
    for (const field of config.fields) {
      if (hiddenFields.includes(field.name)) continue
      // Blank passwords mean "leave unchanged"; sending an empty string would
      // fail validation on every edit that does not change the password.
      if (field.type === 'password' && !values[field.name]) continue
      payload[field.name] = values[field.name]
    }

    const result = recordId
      ? await api.patch<{ id: string }>(`/api/admin/${config.name}/${recordId}`, payload)
      : await api.post<{ id: string }>(`/api/admin/${config.name}`, payload)

    setSaving(false)

    if (!result.ok) {
      setMessage(result.error.message)
      const fields = result.error.fields ?? {}
      setErrors(fields)

      const firstField = Object.keys(fields)[0]
      if (firstField) {
        setActiveGroup(groupForField(firstField))
        requestAnimationFrame(() => {
          document.getElementById(`field-${firstField}`)?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          })
        })
      }
      return
    }

    setDirty(false)

    if (recordId) {
      setMessage('Saved.')
      router.refresh()
      setTimeout(() => setMessage(null), 2500)
    } else {
      router.push(`/admin/${config.name}/${result.data.id}`)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/admin/${config.name}`}
            className="rounded-lg p-2 text-content-subtle hover:bg-surface-sunken hover:text-content"
            aria-label={`Back to ${config.labelPlural}`}
          >
            <Icon name="arrowLeft" size={18} />
          </Link>
          <div>
            <h1 className="font-display text-2xl text-content">
              {recordId ? `Edit ${config.label.toLowerCase()}` : `New ${config.label.toLowerCase()}`}
            </h1>
            <p className="text-sm text-content-subtle">{config.labelPlural}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {publicUrl ? (
            <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm">
              <Icon name="external" size={15} />
              View on site
            </a>
          ) : null}

          <button type="submit" disabled={saving} className="btn-primary btn-sm">
            {saving ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
            ) : (
              <Icon name="save" size={15} />
            )}
            {recordId ? 'Save changes' : 'Create'}
          </button>
        </div>
      </div>

      {message ? (
        <div
          role={Object.keys(errors).length > 0 ? 'alert' : 'status'}
          className={cn(
            'flex items-start gap-3 rounded-2xl border p-4 text-sm',
            Object.keys(errors).length > 0
              ? 'border-danger/30 bg-danger/5 text-danger'
              : 'border-cedar-300 bg-cedar-50 text-cedar-900 dark:border-cedar-700 dark:bg-cedar-900/30 dark:text-cedar-100',
          )}
        >
          <Icon name={Object.keys(errors).length > 0 ? 'alert' : 'check'} size={17} className="mt-0.5 shrink-0" />
          {message}
        </div>
      ) : null}

      {/* Tabs */}
      {groups.length > 1 ? (
        <div className="flex flex-wrap gap-1 border-b border-line">
          {groups.map((group) => {
            const groupHasError = group.fields.some((field) => errors[field.name])
            return (
              <button
                key={group.key}
                type="button"
                onClick={() => setActiveGroup(group.key)}
                aria-current={activeGroup === group.key}
                className={cn(
                  'relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors',
                  activeGroup === group.key
                    ? 'text-content after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-cedar-800 dark:after:bg-cedar-400'
                    : 'text-content-subtle hover:text-content',
                )}
              >
                {group.label}
                {groupHasError ? <span className="h-1.5 w-1.5 rounded-full bg-danger" /> : null}
              </button>
            )
          })}
        </div>
      ) : null}

      {/* Fields */}
      <div className="rounded-2xl border border-line bg-surface-raised p-6 lg:p-8">
        {groups.map((group) => (
          <div
            key={group.key}
            className={cn('grid gap-6 sm:grid-cols-2', activeGroup !== group.key && 'hidden')}
          >
            {group.fields.map((field) => (
              <FieldRenderer
                key={field.name}
                field={field}
                value={values[field.name]}
                onChange={(next) => setValue(field.name, next)}
                error={errors[field.name]?.[0]}
                relationOptions={relationOptions[field.name] ?? []}
                mediaById={mediaById}
                onMediaResolved={rememberMedia}
                sourceValue={field.slugFrom ? values[field.slugFrom] : undefined}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-content-subtle">
          {dirty ? 'You have unsaved changes.' : 'All changes saved.'}
        </p>
        <button type="submit" disabled={saving} className="btn-primary btn-sm">
          {saving ? 'Saving…' : recordId ? 'Save changes' : 'Create'}
        </button>
      </div>
    </form>
  )
}
