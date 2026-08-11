'use client'

import { useState } from 'react'

import { Icon } from '@/components/icons'
import { api } from '@/lib/admin/client'
import { checkPasswordStrength } from '@/lib/auth/password-policy'
import { cn } from '@/lib/utils'

const STRENGTH_LABELS = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong']

export function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [notice, setNotice] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  // The same policy the server enforces, run locally so the requirements are
  // visible while typing instead of arriving as a rejection after submit.
  const strength = checkPasswordStrength(newPassword)
  const mismatch = confirmPassword.length > 0 && confirmPassword !== newPassword

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (mismatch) {
      setNotice({ tone: 'error', text: 'The two new passwords do not match.' })
      return
    }

    setSaving(true)
    setNotice(null)

    const result = await api.post<{ otherSessionsEnded: number }>('/api/admin/auth/password', {
      currentPassword,
      newPassword,
    })

    setSaving(false)

    if (!result.ok) {
      setNotice({ tone: 'error', text: result.error.message })
      return
    }

    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setNotice({
      tone: 'ok',
      text: `Password changed. ${result.data.otherSessionsEnded} other session(s) were signed out.`,
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {notice ? (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-start gap-3 rounded-xl border p-3.5 text-sm',
            notice.tone === 'error'
              ? 'border-danger/30 bg-danger/5 text-danger'
              : 'border-cedar-300 bg-cedar-50 text-cedar-900 dark:border-cedar-700 dark:bg-cedar-900/30 dark:text-cedar-100',
          )}
        >
          <Icon name={notice.tone === 'error' ? 'alert' : 'check'} size={16} className="mt-0.5 shrink-0" />
          {notice.text}
        </div>
      ) : null}

      <div>
        <label htmlFor="currentPassword" className="field-label">
          Current password
        </label>
        <input
          id="currentPassword"
          type="password"
          required
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          className="field-input"
          dir="ltr"
        />
      </div>

      <div>
        <label htmlFor="newPassword" className="field-label">
          New password
        </label>
        <input
          id="newPassword"
          type="password"
          required
          autoComplete="new-password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          className="field-input"
          dir="ltr"
        />

        {newPassword ? (
          <div className="mt-3">
            <div className="flex gap-1" aria-hidden>
              {[0, 1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={cn(
                    'h-1.5 flex-1 rounded-full transition-colors',
                    step < strength.score
                      ? strength.score >= 3
                        ? 'bg-cedar-600'
                        : 'bg-ember-500'
                      : 'bg-line',
                  )}
                />
              ))}
            </div>
            <p className="mt-2 text-sm text-content-subtle">
              {STRENGTH_LABELS[strength.score] ?? STRENGTH_LABELS[0]}
              {strength.problems.length > 0 ? ` — ${strength.problems[0]}` : ''}
            </p>
          </div>
        ) : null}
      </div>

      <div>
        <label htmlFor="confirmPassword" className="field-label">
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          type="password"
          required
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          className={cn('field-input', mismatch && 'border-danger')}
          dir="ltr"
        />
        {mismatch ? <p className="field-error">The passwords do not match.</p> : null}
      </div>

      <button
        type="submit"
        disabled={saving || !strength.ok || mismatch || !currentPassword}
        className="btn-primary btn-sm"
      >
        {saving ? 'Changing…' : 'Change password'}
      </button>
    </form>
  )
}
