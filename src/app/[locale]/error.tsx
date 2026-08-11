'use client'

import { useEffect } from 'react'

import { Icon } from '@/components/icons'
import { en } from '@/lib/i18n/dictionaries/en'

/**
 * Locale-segment error boundary.
 *
 * Next.js passes an error whose message is stripped in production; the `digest`
 * is what correlates this screen with the server log entry, so it is shown to
 * the visitor to quote when reporting the problem.
 */
export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[page] render failed', error)
  }, [error])

  return (
    <div className="flex min-h-[70vh] items-center">
      <div className="container-page py-24 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-ember-50 text-ember-600 dark:bg-ember-900/30">
          <Icon name="alert" size={30} />
        </span>

        <h1 className="mt-8 font-display text-headline text-content">{en.errors.serverTitle}</h1>

        <p className="mx-auto mt-5 max-w-lg leading-relaxed text-content-muted">
          {en.errors.serverLead}
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            {en.errors.tryAgain}
          </button>
          <a href="/en" className="btn-outline">
            {en.errors.notFoundCta}
          </a>
        </div>

        {error.digest ? (
          <p className="mt-10 font-mono text-xs text-content-subtle">Reference: {error.digest}</p>
        ) : null}
      </div>
    </div>
  )
}
