import Link from 'next/link'
import type { ReactNode } from 'react'

import type { Locale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n'
import { cn, href, isExternalUrl } from '@/lib/utils'

import { Icon, type IconName } from '../icons'

/**
 * Small server-rendered building blocks shared across the public site.
 * Anything that needs state lives in its own client component instead.
 */

// --- Section heading -------------------------------------------------------

export function SectionHeader({
  eyebrow,
  title,
  lead,
  align = 'start',
  action,
  className,
}: {
  eyebrow?: string
  title: string
  lead?: string
  align?: 'start' | 'center'
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-6 md:flex-row md:items-end md:justify-between',
        align === 'center' && 'md:flex-col md:items-center md:text-center',
        className,
      )}
    >
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
        {eyebrow ? <p className="eyebrow mb-4">{eyebrow}</p> : null}
        <h2 className="font-display text-headline text-content">{title}</h2>
        {lead ? <p className="mt-5 text-lg leading-relaxed text-content-muted">{lead}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

// --- Badge -----------------------------------------------------------------

const TONE_CLASSES: Record<string, string> = {
  neutral: 'border-line text-content-muted',
  success: 'border-cedar-300 bg-cedar-50 text-cedar-800 dark:bg-cedar-900/40 dark:text-cedar-200',
  warning: 'border-ember-200 bg-ember-50 text-ember-800 dark:bg-ember-900/30 dark:text-ember-200',
  danger: 'border-danger/30 bg-danger/10 text-danger',
  info: 'border-info/30 bg-info/10 text-info',
  accent: 'border-ember-300 bg-ember-500 text-white',
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: keyof typeof TONE_CLASSES
  className?: string
}) {
  return <span className={cn('badge', TONE_CLASSES[tone], className)}>{children}</span>
}

// --- Links -----------------------------------------------------------------

/**
 * A link that knows about locales and external destinations: internal paths are
 * prefixed with the active locale, external ones get `rel="noopener"` and a
 * screen-reader note that they open elsewhere.
 */
export function SmartLink({
  to,
  locale,
  children,
  className,
  newTab,
  ...rest
}: {
  to: string
  locale: Locale
  children: ReactNode
  className?: string
  newTab?: boolean
} & Omit<React.ComponentProps<typeof Link>, 'href' | 'locale'>) {
  const dict = getDictionary(locale)
  const external = isExternalUrl(to)

  if (external) {
    return (
      <a
        href={to}
        className={className}
        target={newTab === false ? undefined : '_blank'}
        rel="noopener noreferrer"
        {...rest}
      >
        {children}
        <span className="sr-only"> ({dict.a11y.externalLink})</span>
      </a>
    )
  }

  return (
    <Link
      href={href(to, locale)}
      className={className}
      target={newTab ? '_blank' : undefined}
      {...rest}
    >
      {children}
    </Link>
  )
}

/** Text link with a trailing arrow that shifts on hover. */
export function ArrowLink({
  to,
  locale,
  children,
  className,
}: {
  to: string
  locale: Locale
  children: ReactNode
  className?: string
}) {
  return (
    <SmartLink
      to={to}
      locale={locale}
      className={cn(
        'group inline-flex items-center gap-2 text-sm font-semibold text-cedar-800 transition-colors hover:text-ember-600 dark:text-cedar-200 dark:hover:text-ember-300',
        className,
      )}
    >
      {children}
      <Icon
        name="arrowRight"
        size={16}
        className="transition-transform duration-200 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
      />
    </SmartLink>
  )
}

// --- Breadcrumbs -----------------------------------------------------------

export function Breadcrumbs({
  items,
  locale,
  className,
}: {
  items: Array<{ name: string; path?: string }>
  locale: Locale
  className?: string
}) {
  const dict = getDictionary(locale)

  return (
    <nav aria-label={dict.a11y.breadcrumbNavigation} className={cn('text-sm', className)}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-content-subtle">
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <li key={`${item.name}-${index}`} className="flex items-center gap-2">
              {index > 0 ? (
                <Icon name="chevronRight" size={14} className="text-content-subtle/60 rtl:rotate-180" />
              ) : null}
              {item.path && !isLast ? (
                <SmartLink to={item.path} locale={locale} className="transition-colors hover:text-content">
                  {item.name}
                </SmartLink>
              ) : (
                <span aria-current={isLast ? 'page' : undefined} className={isLast ? 'text-content-muted' : ''}>
                  {item.name}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

// --- Empty state -----------------------------------------------------------

export function EmptyState({
  icon = 'search',
  title,
  message,
  action,
}: {
  icon?: IconName
  title: string
  message?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line px-6 py-20 text-center">
      <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-surface-sunken text-content-subtle">
        <Icon name={icon} size={24} />
      </span>
      <p className="font-display text-xl text-content">{title}</p>
      {message ? <p className="mt-2 max-w-md text-content-muted">{message}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  )
}

// --- Pagination ------------------------------------------------------------

export function Pagination({
  page,
  totalPages,
  basePath,
  locale,
  query = {},
}: {
  page: number
  totalPages: number
  basePath: string
  locale: Locale
  query?: Record<string, string | undefined>
}) {
  if (totalPages <= 1) return null

  const dict = getDictionary(locale)

  const buildHref = (target: number) => {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value) search.set(key, value)
    }
    if (target > 1) search.set('page', String(target))
    const suffix = search.toString()
    return `${basePath}${suffix ? `?${suffix}` : ''}`
  }

  // Show first, last, current and its neighbours; elide the rest.
  const pages: Array<number | 'gap'> = []
  for (let n = 1; n <= totalPages; n += 1) {
    if (n === 1 || n === totalPages || Math.abs(n - page) <= 1) {
      pages.push(n)
    } else if (pages[pages.length - 1] !== 'gap') {
      pages.push('gap')
    }
  }

  return (
    <nav aria-label={dict.a11y.pagination} className="mt-14 flex items-center justify-center gap-2">
      {page > 1 ? (
        <SmartLink
          to={buildHref(page - 1)}
          locale={locale}
          className="btn-ghost btn-sm"
          aria-label={dict.common.previous}
        >
          <Icon name="chevronLeft" size={16} className="rtl:rotate-180" />
          <span className="hidden sm:inline">{dict.common.previous}</span>
        </SmartLink>
      ) : null}

      <ul className="flex items-center gap-1">
        {pages.map((entry, index) =>
          entry === 'gap' ? (
            <li key={`gap-${index}`} className="px-2 text-content-subtle">
              …
            </li>
          ) : (
            <li key={entry}>
              <SmartLink
                to={buildHref(entry)}
                locale={locale}
                aria-current={entry === page ? 'page' : undefined}
                aria-label={`${dict.common.page} ${entry}`}
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium transition-colors',
                  entry === page
                    ? 'bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                    : 'text-content-muted hover:bg-surface-sunken hover:text-content',
                )}
              >
                {entry}
              </SmartLink>
            </li>
          ),
        )}
      </ul>

      {page < totalPages ? (
        <SmartLink
          to={buildHref(page + 1)}
          locale={locale}
          className="btn-ghost btn-sm"
          aria-label={dict.common.next}
        >
          <span className="hidden sm:inline">{dict.common.next}</span>
          <Icon name="chevronRight" size={16} className="rtl:rotate-180" />
        </SmartLink>
      ) : null}
    </nav>
  )
}

// --- Structured data -------------------------------------------------------

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      // Escaping `<` prevents a string in the data from closing the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

// --- Rich text -------------------------------------------------------------

/**
 * Renders editor HTML.
 *
 * The content originates in the admin, where only authenticated staff can write
 * it, so it is trusted by the same standard as the rest of the CMS. Anything
 * arriving from the public (contact messages, applications) is rendered as
 * plain text elsewhere and never passes through here.
 */
export function RichText({ html, className }: { html: string; className?: string }) {
  if (!html?.trim()) return null
  return <div className={cn('rich-text', className)} dangerouslySetInnerHTML={{ __html: html }} />
}
