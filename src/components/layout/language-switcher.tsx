'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import type { Dictionary } from '@/lib/i18n'
import { LOCALES, LOCALE_META, type Locale } from '@/lib/i18n/config'
import { cn, stripLocale } from '@/lib/utils'

/**
 * Language switcher.
 *
 * Switching keeps the visitor on the same page rather than dumping them on the
 * homepage — the current path is stripped of its locale prefix and re-prefixed,
 * query string included.
 */
export function LanguageSwitcher({
  locale,
  dict,
  variant = 'dropdown',
}: {
  locale: Locale
  dict: Dictionary
  variant?: 'dropdown' | 'inline'
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const basePath = stripLocale(pathname)
  const query = searchParams.toString()
  const suffix = query ? `?${query}` : ''

  const hrefFor = (target: Locale) =>
    `/${target}${basePath === '/' ? '' : basePath}${suffix}`

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (variant === 'inline') {
    return (
      <div>
        <p className="mb-2 text-2xs font-semibold uppercase tracking-widest text-content-subtle">
          {dict.nav.language}
        </p>
        <div className="flex gap-2">
          {LOCALES.map((entry) => (
            <Link
              key={entry}
              href={hrefFor(entry)}
              hrefLang={LOCALE_META[entry].tag}
              lang={LOCALE_META[entry].tag}
              aria-current={entry === locale ? 'true' : undefined}
              className={cn(
                'flex-1 rounded-xl border px-3 py-2 text-center text-sm font-medium transition-colors',
                entry === locale
                  ? 'border-cedar-700 bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                  : 'border-line text-content-muted hover:border-line-strong hover:text-content',
              )}
            >
              {LOCALE_META[entry].native}
            </Link>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={dict.nav.changeLanguage}
        className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-content-muted transition-colors hover:bg-surface-sunken hover:text-content"
      >
        <Icon name="globe" size={17} />
        <span className="uppercase">{locale}</span>
      </button>

      <div
        role="menu"
        className={cn(
          'absolute end-0 top-full z-50 mt-2 w-44 origin-top rounded-2xl border border-line bg-surface-raised p-1.5 shadow-lift transition-all duration-200 ease-entrance',
          open
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-2 opacity-0',
        )}
      >
        {LOCALES.map((entry) => (
          <Link
            key={entry}
            href={hrefFor(entry)}
            hrefLang={LOCALE_META[entry].tag}
            lang={LOCALE_META[entry].tag}
            role="menuitem"
            tabIndex={open ? 0 : -1}
            dir={LOCALE_META[entry].dir}
            className={cn(
              'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors',
              entry === locale
                ? 'bg-surface-sunken font-semibold text-content'
                : 'text-content-muted hover:bg-surface-sunken hover:text-content',
            )}
          >
            <span>{LOCALE_META[entry].native}</span>
            {entry === locale ? <Icon name="check" size={15} className="text-cedar-600" /> : null}
          </Link>
        ))}
      </div>
    </div>
  )
}
