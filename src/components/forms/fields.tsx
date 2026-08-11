'use client'

import type { ReactNode } from 'react'

import { Icon } from '@/components/icons'
import { cn } from '@/lib/utils'

/**
 * Form field primitives.
 *
 * Every control is wired to its label with a real `htmlFor`, and errors are
 * announced through `aria-describedby` + `role="alert"` so a screen reader
 * hears the problem rather than only seeing red text.
 */

type BaseProps = {
  id: string
  label: string
  error?: string
  help?: string
  required?: boolean
  className?: string
}

function FieldShell({
  id,
  label,
  error,
  help,
  required,
  className,
  children,
}: BaseProps & { children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
        {required ? (
          <span className="ms-1 text-ember-600" aria-hidden>
            *
          </span>
        ) : null}
      </label>
      {children}
      {help && !error ? (
        <p id={`${id}-help`} className="field-help">
          {help}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function TextField({
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  dir,
  ...shell
}: BaseProps & {
  type?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  autoComplete?: string
  dir?: 'ltr' | 'rtl'
}) {
  return (
    <FieldShell {...shell}>
      <input
        id={shell.id}
        name={shell.id}
        type={type}
        value={value}
        dir={dir}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={shell.required}
        aria-invalid={shell.error ? true : undefined}
        aria-describedby={shell.error ? `${shell.id}-error` : shell.help ? `${shell.id}-help` : undefined}
        className={cn('field-input', shell.error && 'border-danger focus:border-danger focus:ring-danger/10')}
      />
    </FieldShell>
  )
}

export function TextArea({
  value,
  onChange,
  placeholder,
  rows = 5,
  maxLength,
  ...shell
}: BaseProps & {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
  maxLength?: number
}) {
  return (
    <FieldShell {...shell}>
      <textarea
        id={shell.id}
        name={shell.id}
        value={value}
        rows={rows}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={shell.required}
        aria-invalid={shell.error ? true : undefined}
        aria-describedby={shell.error ? `${shell.id}-error` : shell.help ? `${shell.id}-help` : undefined}
        className={cn(
          'field-input resize-y',
          shell.error && 'border-danger focus:border-danger focus:ring-danger/10',
        )}
      />
      {maxLength ? (
        <p className="mt-1 text-end text-xs text-content-subtle">
          {value.length} / {maxLength}
        </p>
      ) : null}
    </FieldShell>
  )
}

export function SelectField({
  value,
  onChange,
  options,
  placeholder,
  ...shell
}: BaseProps & {
  value: string
  onChange: (value: string) => void
  options: Array<{ value: string; label: string }>
  placeholder?: string
}) {
  return (
    <FieldShell {...shell}>
      <div className="relative">
        <select
          id={shell.id}
          name={shell.id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required={shell.required}
          aria-invalid={shell.error ? true : undefined}
          aria-describedby={shell.error ? `${shell.id}-error` : undefined}
          className={cn(
            'field-input appearance-none pe-11',
            shell.error && 'border-danger focus:border-danger focus:ring-danger/10',
          )}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon
          name="chevronDown"
          size={16}
          className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-content-subtle"
        />
      </div>
    </FieldShell>
  )
}

export function CheckboxField({
  id,
  label,
  checked,
  onChange,
  error,
  className,
}: {
  id: string
  label: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
  error?: string
  className?: string
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
        <input
          id={id}
          name={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-line-strong text-cedar-800 focus:ring-2 focus:ring-cedar-600/30"
        />
        <span className="text-sm leading-relaxed text-content-muted">{label}</span>
      </label>
      {error ? (
        <p role="alert" className="field-error ms-8">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Multi-select rendered as toggle chips — faster to scan than a listbox. */
export function ChipGroup({
  legend,
  options,
  selected,
  onToggle,
  error,
  help,
}: {
  legend: string
  options: Array<{ value: string; label: string }>
  selected: string[]
  onToggle: (value: string) => void
  error?: string
  help?: string
}) {
  return (
    <fieldset>
      <legend className="field-label">{legend}</legend>
      {help ? <p className="mb-3 text-sm text-content-subtle">{help}</p> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = selected.includes(option.value)
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onToggle(option.value)}
              aria-pressed={active}
              className={cn(
                'rounded-full border px-4 py-2 text-sm font-medium transition-all',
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
      {error ? (
        <p role="alert" className="field-error">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}

/**
 * The honeypot.
 *
 * Positioned off-screen rather than `display: none` — some bots skip hidden
 * inputs but happily fill a visible-to-the-DOM one. `tabIndex={-1}` and
 * `aria-hidden` keep it away from keyboard and screen-reader users.
 */
export function HoneypotField({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="absolute -left-[9999px] top-0 h-0 w-0 overflow-hidden" aria-hidden>
      <label htmlFor="website">Leave this field empty</label>
      <input
        id="website"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

export function FormAlert({ tone, title, children }: { tone: 'error' | 'success'; title: string; children?: ReactNode }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-2xl border p-4',
        tone === 'error'
          ? 'border-danger/30 bg-danger/5 text-danger'
          : 'border-cedar-300 bg-cedar-50 text-cedar-900 dark:border-cedar-700 dark:bg-cedar-900/40 dark:text-cedar-100',
      )}
    >
      <Icon name={tone === 'error' ? 'alert' : 'check'} size={19} className="mt-0.5 shrink-0" />
      <div>
        <p className="font-semibold">{title}</p>
        {children ? <div className="mt-1 text-sm opacity-90">{children}</div> : null}
      </div>
    </div>
  )
}

export function SubmitButton({
  loading,
  children,
  loadingLabel,
  className,
}: {
  loading: boolean
  children: ReactNode
  loadingLabel: string
  className?: string
}) {
  return (
    <button type="submit" disabled={loading} className={cn('btn-primary', className)}>
      {loading ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
          {loadingLabel}
        </>
      ) : (
        children
      )}
    </button>
  )
}
