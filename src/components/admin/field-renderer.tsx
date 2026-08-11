'use client'

import { useState } from 'react'

import { Icon } from '@/components/icons'
import type { FieldConfig } from '@/lib/admin/resources'
import type { RelationOption } from '@/lib/admin/relations'
import { LOCALES, LOCALE_META, type Locale } from '@/lib/i18n/config'
import { cn, slugify } from '@/lib/utils'

import { MediaPicker, type MediaRecord } from './media-picker'
import { RichTextEditor } from './rich-text-editor'

type Value = unknown

export type FieldRendererProps = {
  field: FieldConfig
  value: Value
  onChange: (value: Value) => void
  error?: string
  relationOptions: RelationOption[]
  /** Resolved media records, keyed by id, for previewing current selections. */
  mediaById: Record<string, MediaRecord>
  onMediaResolved: (records: MediaRecord[]) => void
  /** Used by slug fields to derive a value from their source field. */
  sourceValue?: unknown
}

/**
 * Renders one form control from its registry definition.
 *
 * Every branch produces a labelled control wired for accessibility. Localised
 * fields render a tab strip so the same field is edited in all three languages
 * without three separate inputs stacked down the page.
 */
export function FieldRenderer(props: FieldRendererProps) {
  const { field, error } = props
  const id = `field-${field.name}`

  return (
    <div className={field.span === 2 ? 'sm:col-span-2' : ''}>
      {field.type !== 'boolean' ? (
        <label htmlFor={id} className="field-label">
          {field.label}
          {field.required ? (
            <span className="ms-1 text-ember-600" aria-hidden>
              *
            </span>
          ) : null}
        </label>
      ) : null}

      <Control {...props} id={id} />

      {field.help && !error ? <p className="field-help">{field.help}</p> : null}
      {error ? (
        <p role="alert" className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function Control({
  field,
  value,
  onChange,
  error,
  relationOptions,
  mediaById,
  onMediaResolved,
  sourceValue,
  id,
}: FieldRendererProps & { id: string }) {
  const inputClass = cn('field-input', error && 'border-danger focus:border-danger')

  switch (field.type) {
    case 'localized':
    case 'localizedText':
    case 'localizedRichtext':
      return (
        <LocalizedControl
          id={id}
          field={field}
          value={(value ?? {}) as Record<string, string>}
          onChange={onChange}
        />
      )

    case 'richtext':
      return (
        <RichTextEditor
          id={id}
          value={String(value ?? '')}
          onChange={(next) => onChange(next)}
        />
      )

    case 'textarea':
      return (
        <textarea
          id={id}
          value={String(value ?? '')}
          rows={field.rows ?? 4}
          onChange={(event) => onChange(event.target.value)}
          className={cn(inputClass, 'resize-y')}
          readOnly={field.readOnly}
        />
      )

    case 'boolean':
      return (
        <label htmlFor={id} className="flex cursor-pointer items-center gap-3 py-2">
          <input
            id={id}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) => onChange(event.target.checked)}
            className="h-5 w-5 cursor-pointer rounded border-line-strong text-cedar-800 focus:ring-2 focus:ring-cedar-600/30"
          />
          <span className="text-sm font-medium text-content">{field.label}</span>
        </label>
      )

    case 'select':
      return (
        <div className="relative">
          <select
            id={id}
            value={String(value ?? '')}
            onChange={(event) => onChange(event.target.value)}
            className={cn(inputClass, 'appearance-none pe-10')}
            disabled={field.readOnly}
          >
            {!field.required ? <option value="">—</option> : null}
            {(field.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Icon
            name="chevronDown"
            size={15}
            className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-content-subtle"
          />
        </div>
      )

    case 'relation':
      return (
        <div className="relative">
          <select
            id={id}
            value={String(value ?? '')}
            onChange={(event) => onChange(event.target.value || null)}
            className={cn(inputClass, 'appearance-none pe-10')}
            disabled={field.readOnly}
          >
            <option value="">—</option>
            {relationOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Icon
            name="chevronDown"
            size={15}
            className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-content-subtle"
          />
        </div>
      )

    case 'multiselect': {
      const selected = Array.isArray(value) ? (value as string[]) : []
      return (
        <div className="flex flex-wrap gap-2">
          {(field.options ?? []).map((option) => {
            const active = selected.includes(option.value)
            return (
              <button
                key={option.value}
                type="button"
                disabled={field.readOnly}
                onClick={() =>
                  onChange(
                    active
                      ? selected.filter((entry) => entry !== option.value)
                      : [...selected, option.value],
                  )
                }
                aria-pressed={active}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors disabled:opacity-60',
                  active
                    ? 'border-cedar-700 bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                    : 'border-line text-content-muted hover:border-line-strong hover:text-content',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      )
    }

    case 'list': {
      const list = Array.isArray(value) ? (value as string[]) : []
      return (
        <input
          id={id}
          type="text"
          value={list.join(', ')}
          onChange={(event) =>
            onChange(
              event.target.value
                .split(',')
                .map((entry) => entry.trim())
                .filter(Boolean),
            )
          }
          className={inputClass}
          readOnly={field.readOnly}
        />
      )
    }

    case 'media':
      return (
        <MediaField
          value={typeof value === 'string' ? value : null}
          onChange={(next) => onChange(next)}
          mediaById={mediaById}
          onMediaResolved={onMediaResolved}
        />
      )

    case 'mediaList':
      return (
        <MediaListField
          value={Array.isArray(value) ? (value as string[]) : []}
          onChange={(next) => onChange(next)}
          mediaById={mediaById}
          onMediaResolved={onMediaResolved}
        />
      )

    case 'json':
      return (
        <textarea
          id={id}
          value={
            typeof value === 'string' ? value : value == null ? '' : JSON.stringify(value, null, 2)
          }
          rows={field.rows ?? 6}
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          className={cn(inputClass, 'resize-y font-mono text-sm')}
          dir="ltr"
        />
      )

    case 'color':
      return (
        <div className="flex items-center gap-3">
          <input
            id={id}
            type="color"
            value={String(value || '#0E2C22')}
            onChange={(event) => onChange(event.target.value)}
            className="h-11 w-16 cursor-pointer rounded-lg border border-line bg-transparent p-1"
          />
          <input
            type="text"
            value={String(value ?? '')}
            onChange={(event) => onChange(event.target.value)}
            className={cn(inputClass, 'font-mono')}
            dir="ltr"
          />
        </div>
      )

    case 'slug':
      return (
        <div className="flex gap-2">
          <input
            id={id}
            type="text"
            value={String(value ?? '')}
            onChange={(event) => onChange(event.target.value)}
            className={cn(inputClass, 'font-mono text-sm')}
            dir="ltr"
          />
          {field.slugFrom ? (
            <button
              type="button"
              onClick={() => {
                const source =
                  typeof sourceValue === 'object' && sourceValue
                    ? ((sourceValue as Record<string, string>).en ??
                      Object.values(sourceValue as Record<string, string>)[0] ??
                      '')
                    : String(sourceValue ?? '')
                if (source) onChange(slugify(source))
              }}
              className="btn-outline btn-sm shrink-0"
              title={`Generate from ${field.slugFrom}`}
            >
              <Icon name="shuffle" size={14} />
              Generate
            </button>
          ) : null}
        </div>
      )

    case 'number':
      return (
        <input
          id={id}
          type="number"
          value={value === null || value === undefined ? '' : String(value)}
          min={field.min}
          max={field.max}
          step={field.step}
          onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}
          className={inputClass}
          readOnly={field.readOnly}
          dir="ltr"
        />
      )

    case 'date':
    case 'datetime':
      return (
        <input
          id={id}
          type={field.type === 'date' ? 'date' : 'datetime-local'}
          value={String(value ?? '')}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
          readOnly={field.readOnly}
          dir="ltr"
        />
      )

    case 'password':
      return (
        <input
          id={id}
          type="password"
          value={String(value ?? '')}
          autoComplete="new-password"
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
          dir="ltr"
        />
      )

    default:
      return (
        <input
          id={id}
          type={field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
          value={String(value ?? '')}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
          readOnly={field.readOnly}
          dir={field.type === 'email' || field.type === 'url' ? 'ltr' : undefined}
        />
      )
  }
}

/** Tabbed editor for a `{ en, ar, fr }` value. */
function LocalizedControl({
  id,
  field,
  value,
  onChange,
}: {
  id: string
  field: FieldConfig
  value: Record<string, string>
  onChange: (value: Record<string, string>) => void
}) {
  const [active, setActive] = useState<Locale>('en')
  const set = (locale: Locale, next: string) => onChange({ ...value, [locale]: next })

  return (
    <div>
      <div className="mb-2 flex gap-1">
        {LOCALES.map((locale) => {
          const filled = Boolean(value[locale]?.trim())
          return (
            <button
              key={locale}
              type="button"
              onClick={() => setActive(locale)}
              aria-pressed={active === locale}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors',
                active === locale
                  ? 'bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                  : 'text-content-subtle hover:bg-surface-sunken hover:text-content',
              )}
            >
              {locale}
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  filled ? 'bg-cedar-500' : 'bg-line-strong',
                )}
                aria-label={filled ? 'has content' : 'empty'}
              />
            </button>
          )
        })}
      </div>

      {field.type === 'localizedRichtext' ? (
        <RichTextEditor
          id={`${id}-${active}`}
          value={value[active] ?? ''}
          onChange={(next) => set(active, next)}
          dir={LOCALE_META[active].dir}
        />
      ) : field.type === 'localizedText' ? (
        <textarea
          id={`${id}-${active}`}
          value={value[active] ?? ''}
          rows={field.rows ?? 4}
          dir={LOCALE_META[active].dir}
          onChange={(event) => set(active, event.target.value)}
          className="field-input resize-y"
        />
      ) : (
        <input
          id={`${id}-${active}`}
          type="text"
          value={value[active] ?? ''}
          dir={LOCALE_META[active].dir}
          onChange={(event) => set(active, event.target.value)}
          className="field-input"
        />
      )}
    </div>
  )
}

function MediaField({
  value,
  onChange,
  mediaById,
  onMediaResolved,
}: {
  value: string | null
  onChange: (value: string | null) => void
  mediaById: Record<string, MediaRecord>
  onMediaResolved: (records: MediaRecord[]) => void
}) {
  const [open, setOpen] = useState(false)
  const media = value ? mediaById[value] : undefined

  return (
    <>
      <div className="flex items-center gap-4 rounded-xl border border-line p-3">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-sunken">
          {media?.mimeType.startsWith('image/') ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={media.url} alt="" className="h-full w-full object-cover" />
          ) : media ? (
            <Icon name="fileText" size={24} className="text-content-subtle" />
          ) : (
            <Icon name="image" size={24} className="text-content-subtle" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-content">
            {media?.filename ?? (value ? 'Selected file' : 'No file selected')}
          </p>
          {media?.width ? (
            <p className="mt-0.5 text-xs text-content-subtle">
              {media.width} × {media.height}px
            </p>
          ) : null}

          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => setOpen(true)} className="btn-outline btn-sm">
              {value ? 'Replace' : 'Choose file'}
            </button>
            {value ? (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="btn-ghost btn-sm text-danger"
              >
                Remove
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        imagesOnly={false}
        onSelect={(records) => {
          onMediaResolved(records)
          onChange(records[0]?.id ?? null)
        }}
      />
    </>
  )
}

function MediaListField({
  value,
  onChange,
  mediaById,
  onMediaResolved,
}: {
  value: string[]
  onChange: (value: string[]) => void
  mediaById: Record<string, MediaRecord>
  onMediaResolved: (records: MediaRecord[]) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <div className="rounded-xl border border-line p-3">
        {value.length > 0 ? (
          <ul className="mb-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {value.map((id) => {
              const media = mediaById[id]
              return (
                <li key={id} className="group relative">
                  <span className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-surface-sunken">
                    {media?.mimeType.startsWith('image/') ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={media.url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Icon name="image" size={18} className="text-content-subtle" />
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChange(value.filter((entry) => entry !== id))}
                    aria-label="Remove"
                    className="absolute -end-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-danger text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                  >
                    <Icon name="close" size={12} />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mb-3 text-sm text-content-subtle">No images added.</p>
        )}

        <button type="button" onClick={() => setOpen(true)} className="btn-outline btn-sm">
          <Icon name="plus" size={14} />
          Add images
        </button>
      </div>

      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        multiple
        onSelect={(records) => {
          onMediaResolved(records)
          const ids = records.map((record) => record.id)
          onChange(Array.from(new Set([...value, ...ids])))
        }}
      />
    </>
  )
}
