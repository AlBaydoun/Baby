'use client'

import { useCallback, useRef, useState } from 'react'

export type FormState = {
  status: 'idle' | 'submitting' | 'success' | 'error'
  message: string | null
  fieldErrors: Record<string, string[]>
  data: Record<string, unknown> | null
}

const INITIAL: FormState = { status: 'idle', message: null, fieldErrors: {}, data: null }

/**
 * Shared submit handling for every public form.
 *
 * Owns the three things each of them would otherwise reimplement: the honeypot
 * timestamp, mapping the API's `{ ok, error: { message, fields } }` envelope
 * onto per-field messages, and guarding against a double submit while a request
 * is in flight.
 */
export function useFormSubmit(endpoint: string) {
  const [state, setState] = useState<FormState>(INITIAL)
  // Captured on first render: the gap between this and submission is what the
  // server uses to spot a bot that posts the instant the page loads.
  const renderedAt = useRef(Date.now())
  const inFlight = useRef(false)

  const submit = useCallback(
    async (payload: Record<string, unknown>) => {
      if (inFlight.current) return false
      inFlight.current = true
      setState({ status: 'submitting', message: null, fieldErrors: {}, data: null })

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, renderedAt: renderedAt.current }),
        })

        const result = await response.json().catch(() => null)

        if (!response.ok || !result?.ok) {
          setState({
            status: 'error',
            message: result?.error?.message ?? 'Something went wrong. Please try again.',
            fieldErrors: result?.error?.fields ?? {},
            data: null,
          })
          return false
        }

        setState({ status: 'success', message: null, fieldErrors: {}, data: result.data ?? null })
        return true
      } catch {
        setState({
          status: 'error',
          message: 'We could not reach the server. Check your connection and try again.',
          fieldErrors: {},
          data: null,
        })
        return false
      } finally {
        inFlight.current = false
      }
    },
    [endpoint],
  )

  const reset = useCallback(() => {
    renderedAt.current = Date.now()
    setState(INITIAL)
  }, [])

  return { state, submit, reset }
}

/** First error message for a field, or undefined. */
export function errorFor(state: FormState, field: string): string | undefined {
  return state.fieldErrors[field]?.[0]
}
