'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import { api } from '@/lib/admin/client'

/**
 * Delete with an inline confirmation step.
 *
 * The first click arms the button and the second performs the delete, with a
 * five-second window before it disarms itself. A modal would be more
 * conventional; this is faster for the common case of clearing several spam
 * messages in a row, and still takes two deliberate actions.
 */
export function DeleteButton({
  resource,
  id,
  label,
}: {
  resource: string
  id: string
  label: string
}) {
  const router = useRouter()
  const [armed, setArmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onClick = async () => {
    if (!armed) {
      setArmed(true)
      setTimeout(() => setArmed(false), 5000)
      return
    }

    setBusy(true)
    const result = await api.del(`/api/admin/${resource}/${id}`)

    if (!result.ok) {
      setError(result.error.message)
      setBusy(false)
      setArmed(false)
      return
    }

    router.refresh()
  }

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        aria-label={armed ? `Confirm deleting this ${label}` : `Delete this ${label}`}
        className={
          armed
            ? 'rounded-lg bg-danger px-2.5 py-2 text-2xs font-semibold uppercase tracking-wider text-white'
            : 'rounded-lg p-2 text-content-subtle transition-colors hover:bg-danger/10 hover:text-danger'
        }
      >
        {busy ? (
          <span className="block h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
        ) : armed ? (
          'Confirm'
        ) : (
          <Icon name="trash" size={16} />
        )}
      </button>

      {error ? (
        <span
          role="alert"
          className="absolute end-0 top-full z-20 mt-2 w-64 rounded-xl border border-danger/30 bg-surface-raised p-3 text-xs text-danger shadow-lift"
        >
          {error}
        </span>
      ) : null}
    </span>
  )
}
