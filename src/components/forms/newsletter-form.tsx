'use client'

import { useState } from 'react'

import { Icon } from '@/components/icons'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'

import { HoneypotField } from './fields'
import { useFormSubmit } from './use-form-submit'

/**
 * Newsletter sign-up.
 *
 * Two visual treatments — `footer` on the dark strip, `inline` anywhere on a
 * light background — sharing one submit path.
 */
export function NewsletterForm({
  locale,
  variant = 'inline',
}: {
  locale: Locale
  variant?: 'footer' | 'inline'
}) {
  const dict = getDictionary(locale)
  const { state, submit } = useFormSubmit('/api/newsletter')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')

  const onFooter = variant === 'footer'

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const success = await submit({ email, locale, website, source: variant })
    if (success) setEmail('')
  }

  if (state.status === 'success') {
    const alreadySubscribed = Boolean((state.data as { alreadySubscribed?: boolean })?.alreadySubscribed)

    return (
      <div
        role="status"
        className={cn(
          'flex items-start gap-3 rounded-2xl border p-5',
          onFooter
            ? 'border-white/15 bg-white/5 text-sand-100'
            : 'border-cedar-300 bg-cedar-50 text-cedar-900 dark:border-cedar-700 dark:bg-cedar-900/40 dark:text-cedar-100',
        )}
      >
        <Icon name="check" size={20} className="mt-0.5 shrink-0 text-ember-400" />
        <p className="leading-relaxed">
          {alreadySubscribed ? dict.newsletter.alreadySubscribed : dict.newsletter.success}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="relative" noValidate>
      <HoneypotField value={website} onChange={setWebsite} />

      <div
        className={cn(
          'flex flex-col gap-3 sm:flex-row',
          onFooter && 'rounded-2xl border border-white/15 bg-white/5 p-2 sm:gap-2',
        )}
      >
        <label htmlFor="newsletter-email" className="sr-only">
          {dict.forms.email}
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={dict.newsletter.placeholder}
          autoComplete="email"
          dir="ltr"
          aria-invalid={state.status === 'error' ? true : undefined}
          aria-describedby={state.status === 'error' ? 'newsletter-error' : undefined}
          className={cn(
            'w-full',
            onFooter
              ? 'flex-1 bg-transparent px-4 py-3 text-sand-50 outline-none placeholder:text-sand-400'
              : 'field-input',
          )}
        />

        <button
          type="submit"
          disabled={state.status === 'submitting'}
          className={cn('shrink-0', onFooter ? 'btn-accent' : 'btn-primary')}
        >
          {state.status === 'submitting' ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
              {dict.forms.submitting}
            </>
          ) : (
            <>
              {dict.newsletter.cta}
              <Icon name="arrowRight" size={16} className="rtl:rotate-180" />
            </>
          )}
        </button>
      </div>

      {state.status === 'error' ? (
        <p id="newsletter-error" role="alert" className={cn('mt-2 text-sm', onFooter ? 'text-ember-300' : 'text-danger')}>
          {state.message}
        </p>
      ) : (
        <p className={cn('mt-3 text-sm', onFooter ? 'text-sand-400' : 'text-content-subtle')}>
          {dict.newsletter.consent}
        </p>
      )}
    </form>
  )
}
