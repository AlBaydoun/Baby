'use client'

import { useState } from 'react'

import { Icon } from '@/components/icons'
import { api } from '@/lib/admin/client'
import type { SettingDefinition } from '@/lib/settings'
import { LOCALES, LOCALE_META, type Locale } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'

const GROUP_LABELS: Record<string, string> = {
  general: 'Organisation',
  contact: 'Contact details',
  social: 'Social media',
  seo: 'Search engines',
  donation: 'Donations',
  appearance: 'Appearance',
  legal: 'Legal',
}

/**
 * Settings editor.
 *
 * Controls are chosen from each definition's declared `type`, so adding a
 * setting to `SETTING_DEFINITIONS` makes it editable here with no change to
 * this file. Only changed keys are sent on save, which keeps the audit entry to
 * what actually moved.
 */
export function SettingsForm({
  definitions,
  values: initialValues,
  canEdit,
}: {
  definitions: SettingDefinition[]
  values: Record<string, unknown>
  canEdit: boolean
}) {
  const [values, setValues] = useState<Record<string, unknown>>(initialValues)
  const [changed, setChanged] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null)
  const [activeLocale, setActiveLocale] = useState<Locale>('en')

  const groups = Array.from(new Set(definitions.map((definition) => definition.group)))
  const [activeGroup, setActiveGroup] = useState(groups[0] ?? 'general')

  const set = (key: string, value: unknown) => {
    setValues((current) => ({ ...current, [key]: value }))
    setChanged((current) => new Set(current).add(key))
  }

  const save = async () => {
    if (changed.size === 0) return

    setSaving(true)
    setNotice(null)

    const payload = Object.fromEntries(Array.from(changed).map((key) => [key, values[key]]))
    const result = await api.put('/api/admin/settings', { values: payload })

    setSaving(false)

    if (!result.ok) {
      setNotice({ tone: 'error', text: result.error.message })
      return
    }

    setChanged(new Set())
    setNotice({ tone: 'ok', text: `Saved ${Object.keys(payload).length} setting(s).` })
    setTimeout(() => setNotice(null), 3000)
  }

  const localizedValue = (key: string): Record<string, string> => {
    const value = values[key]
    return value && typeof value === 'object' ? (value as Record<string, string>) : {}
  }

  return (
    <div className="space-y-6">
      {notice ? (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-start gap-3 rounded-2xl border p-4 text-sm',
            notice.tone === 'error'
              ? 'border-danger/30 bg-danger/5 text-danger'
              : 'border-cedar-300 bg-cedar-50 text-cedar-900 dark:border-cedar-700 dark:bg-cedar-900/30 dark:text-cedar-100',
          )}
        >
          <Icon name={notice.tone === 'error' ? 'alert' : 'check'} size={17} className="mt-0.5 shrink-0" />
          {notice.text}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1 border-b border-line">
        {groups.map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => setActiveGroup(group)}
            aria-current={activeGroup === group}
            className={cn(
              'relative px-4 py-3 text-sm font-medium transition-colors',
              activeGroup === group
                ? 'text-content after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-cedar-800 dark:after:bg-cedar-400'
                : 'text-content-subtle hover:text-content',
            )}
          >
            {GROUP_LABELS[group] ?? group}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-line bg-surface-raised p-6 lg:p-8">
        <div className="space-y-6">
          {definitions
            .filter((definition) => definition.group === activeGroup)
            .map((definition) => {
              const id = `setting-${definition.key.replace(/\./g, '-')}`
              const isLocalized =
                definition.type === 'localized' || definition.type === 'localizedText'

              return (
                <div key={definition.key}>
                  <label htmlFor={id} className="field-label">
                    {definition.label}
                    {changed.has(definition.key) ? (
                      <span className="ms-2 rounded-full bg-ember-100 px-2 py-0.5 text-2xs font-semibold uppercase tracking-wider text-ember-800 dark:bg-ember-900/40 dark:text-ember-200">
                        edited
                      </span>
                    ) : null}
                  </label>

                  {isLocalized ? (
                    <>
                      <div className="mb-2 flex gap-1">
                        {LOCALES.map((locale) => (
                          <button
                            key={locale}
                            type="button"
                            onClick={() => setActiveLocale(locale)}
                            className={cn(
                              'rounded-lg px-2.5 py-1 text-2xs font-semibold uppercase tracking-wider transition-colors',
                              activeLocale === locale
                                ? 'bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                                : 'text-content-subtle hover:bg-surface-sunken',
                            )}
                          >
                            {locale}
                          </button>
                        ))}
                      </div>

                      {definition.type === 'localizedText' ? (
                        <textarea
                          id={id}
                          rows={4}
                          dir={LOCALE_META[activeLocale].dir}
                          value={localizedValue(definition.key)[activeLocale] ?? ''}
                          disabled={!canEdit}
                          onChange={(event) =>
                            set(definition.key, {
                              ...localizedValue(definition.key),
                              [activeLocale]: event.target.value,
                            })
                          }
                          className="field-input resize-y"
                        />
                      ) : (
                        <input
                          id={id}
                          type="text"
                          dir={LOCALE_META[activeLocale].dir}
                          value={localizedValue(definition.key)[activeLocale] ?? ''}
                          disabled={!canEdit}
                          onChange={(event) =>
                            set(definition.key, {
                              ...localizedValue(definition.key),
                              [activeLocale]: event.target.value,
                            })
                          }
                          className="field-input"
                        />
                      )}
                    </>
                  ) : definition.type === 'boolean' ? (
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        id={id}
                        type="checkbox"
                        checked={Boolean(values[definition.key])}
                        disabled={!canEdit}
                        onChange={(event) => set(definition.key, event.target.checked)}
                        className="h-5 w-5 rounded border-line-strong text-cedar-800"
                      />
                      <span className="text-sm text-content-muted">Enabled</span>
                    </label>
                  ) : definition.type === 'json' ? (
                    <textarea
                      id={id}
                      rows={8}
                      spellCheck={false}
                      dir="ltr"
                      value={
                        typeof values[definition.key] === 'string'
                          ? String(values[definition.key])
                          : JSON.stringify(values[definition.key] ?? null, null, 2)
                      }
                      disabled={!canEdit}
                      onChange={(event) => {
                        try {
                          set(definition.key, JSON.parse(event.target.value))
                        } catch {
                          // Keep the raw text while it is mid-edit and therefore
                          // not yet valid JSON; the API validates on save.
                          set(definition.key, event.target.value)
                        }
                      }}
                      className="field-input resize-y font-mono text-xs"
                    />
                  ) : definition.type === 'text' ? (
                    <textarea
                      id={id}
                      rows={3}
                      value={String(values[definition.key] ?? '')}
                      disabled={!canEdit}
                      onChange={(event) => set(definition.key, event.target.value)}
                      className="field-input resize-y"
                    />
                  ) : definition.type === 'color' ? (
                    <div className="flex items-center gap-3">
                      <input
                        id={id}
                        type="color"
                        value={String(values[definition.key] ?? '#0E2C22')}
                        disabled={!canEdit}
                        onChange={(event) => set(definition.key, event.target.value)}
                        className="h-11 w-16 cursor-pointer rounded-lg border border-line p-1"
                      />
                      <input
                        type="text"
                        value={String(values[definition.key] ?? '')}
                        disabled={!canEdit}
                        onChange={(event) => set(definition.key, event.target.value)}
                        className="field-input font-mono"
                        dir="ltr"
                      />
                    </div>
                  ) : (
                    <input
                      id={id}
                      type={
                        definition.type === 'number'
                          ? 'number'
                          : definition.type === 'email'
                            ? 'email'
                            : definition.type === 'url'
                              ? 'url'
                              : 'text'
                      }
                      value={String(values[definition.key] ?? '')}
                      disabled={!canEdit}
                      dir={definition.type === 'url' || definition.type === 'email' ? 'ltr' : undefined}
                      onChange={(event) =>
                        set(
                          definition.key,
                          definition.type === 'number'
                            ? event.target.value === ''
                              ? null
                              : Number(event.target.value)
                            : event.target.value,
                        )
                      }
                      className="field-input"
                    />
                  )}

                  {definition.hint ? <p className="field-help">{definition.hint}</p> : null}
                </div>
              )
            })}
        </div>
      </div>

      {canEdit ? (
        <div className="sticky bottom-4 flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface-raised p-4 shadow-lift">
          <p className="text-sm text-content-subtle">
            {changed.size === 0
              ? 'No unsaved changes.'
              : `${changed.size} setting(s) changed.`}
          </p>
          <button
            type="button"
            onClick={save}
            disabled={saving || changed.size === 0}
            className="btn-primary btn-sm"
          >
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      ) : (
        <p className="text-sm text-content-subtle">
          Your role can view settings but not change them.
        </p>
      )}
    </div>
  )
}
