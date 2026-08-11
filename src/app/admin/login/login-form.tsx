'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Icon } from '@/components/icons'

export function LoginForm({ next }: { next: string }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const payload = await response.json().catch(() => null)

      if (!response.ok || !payload?.ok) {
        setError(payload?.error?.message ?? 'Sign-in failed. Please try again.')
        setSubmitting(false)
        return
      }

      // A full navigation rather than router.push: the session cookie was just
      // set, and every server component needs to re-render with it.
      window.location.href = payload.data.user.mustChangePassword ? '/admin/account' : next
    } catch {
      setError('Could not reach the server. Check your connection.')
      setSubmitting(false)
    }
  }

  void router

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error ? (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      ) : null}

      <div>
        <label htmlFor="email" className="field-label">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="username"
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="field-input"
          dir="ltr"
        />
      </div>

      <div>
        <label htmlFor="password" className="field-label">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="field-input pe-12"
            dir="ltr"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute end-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-content-subtle hover:text-content"
          >
            <Icon name="eye" size={18} />
          </button>
        </div>
      </div>

      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
            Signing in…
          </>
        ) : (
          <>
            Sign in
            <Icon name="arrowRight" size={16} />
          </>
        )}
      </button>
    </form>
  )
}
