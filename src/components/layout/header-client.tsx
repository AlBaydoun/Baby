'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import type { Dictionary } from '@/lib/i18n'
import { isRtl, type Locale } from '@/lib/i18n/config'
import { cn, href, stripLocale } from '@/lib/utils'

import { LanguageSwitcher } from './language-switcher'
import { SearchDialog } from './search-dialog'
import { ThemeToggle } from './theme-toggle'

export type NavNode = {
  id: string
  label: string
  href: string
  description?: string
  highlight?: boolean
  newTab?: boolean
  children: NavNode[]
}

type Props = {
  locale: Locale
  dict: Dictionary
  nav: NavNode[]
  utility: NavNode[]
  siteName: string
  shortName: string
  logoUrl?: string | null
}

/**
 * Site header.
 *
 * Three behaviours worth noting:
 *
 *  * The bar is transparent over the hero and gains a background once the page
 *    scrolls, which is what lets the homepage image run to the top of the
 *    viewport without the navigation disappearing into it.
 *  * Desktop drop-downs open on hover *and* on focus, and close on Escape, so
 *    they are operable from the keyboard.
 *  * The mobile drawer traps focus and locks body scroll while open.
 */
export function HeaderClient({ locale, dict, nav, utility, siteName, shortName, logoUrl }: Props) {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  const rtl = isRtl(locale)

  const currentPath = stripLocale(pathname)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Route change closes everything — otherwise the drawer stays open over the
  // page the user just navigated to.
  useEffect(() => {
    setMobileOpen(false)
    setOpenMenu(null)
  }, [pathname])

  useEffect(() => {
    if (!mobileOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
      if (event.key !== 'Tab' || !drawerRef.current) return

      const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [mobileOpen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null)
      // ⌘K / Ctrl-K opens search, matching the convention people already know.
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    // A short grace period so the pointer can cross the gap between the trigger
    // and the panel without the menu snapping shut.
    closeTimer.current = setTimeout(() => setOpenMenu(null), 160)
  }

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
  }

  const isActive = (target: string) =>
    currentPath === target || (target !== '/' && currentPath.startsWith(`${target}/`))

  return (
    <>
      <a href="#main" className="sr-only-focusable btn-primary fixed start-4 top-4 z-[60]">
        {dict.nav.skipToContent}
      </a>

      <header
        className={cn(
          'sticky top-0 z-50 transition-all duration-300 ease-entrance',
          scrolled
            ? 'border-b border-line bg-surface/85 backdrop-blur-xl supports-[backdrop-filter]:bg-surface/70'
            : 'border-b border-transparent bg-transparent',
        )}
      >
        <div className="container-page">
          <div className="flex h-[var(--header-height)] items-center justify-between gap-4">
            {/* Brand */}
            <Link
              href={href('/', locale)}
              className="group flex items-center gap-3 rounded-lg"
              aria-label={siteName}
            >
              <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cedar-900 text-sand-50 transition-transform duration-300 group-hover:scale-105 dark:bg-cedar-500 dark:text-cedar-950">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt="" className="h-full w-full object-contain" />
                ) : (
                  <CedarMark />
                )}
              </span>
              <span className="hidden flex-col leading-none sm:flex">
                <span className="font-display text-lg font-semibold tracking-tight text-content">
                  {siteName}
                </span>
                <span className="mt-0.5 text-2xs font-medium uppercase tracking-[0.2em] text-content-subtle">
                  {shortName} · Lebanon
                </span>
              </span>
            </Link>

            {/* Desktop navigation */}
            <nav aria-label={dict.a11y.mainNavigation} className="hidden lg:block">
              <ul className="flex items-center gap-1">
                {nav.map((item) => {
                  const hasChildren = item.children.length > 0
                  const expanded = openMenu === item.id

                  return (
                    <li
                      key={item.id}
                      className="relative"
                      onMouseEnter={() => {
                        cancelClose()
                        if (hasChildren) setOpenMenu(item.id)
                      }}
                      onMouseLeave={hasChildren ? scheduleClose : undefined}
                    >
                      {hasChildren ? (
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-haspopup="true"
                          onClick={() => setOpenMenu(expanded ? null : item.id)}
                          onFocus={() => setOpenMenu(item.id)}
                          className={cn(
                            'flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors',
                            isActive(item.href)
                              ? 'text-content'
                              : 'text-content-muted hover:text-content',
                          )}
                        >
                          {item.label}
                          <Icon
                            name="chevronDown"
                            size={14}
                            className={cn('transition-transform duration-200', expanded && 'rotate-180')}
                          />
                        </button>
                      ) : (
                        <Link
                          href={href(item.href, locale)}
                          className={cn(
                            'block rounded-full px-4 py-2 text-sm font-medium transition-colors',
                            isActive(item.href)
                              ? 'text-content'
                              : 'text-content-muted hover:text-content',
                          )}
                        >
                          {item.label}
                        </Link>
                      )}

                      {hasChildren ? (
                        <div
                          onMouseEnter={cancelClose}
                          onMouseLeave={scheduleClose}
                          className={cn(
                            'absolute top-full z-50 mt-2 w-[26rem] origin-top rounded-3xl border border-line bg-surface-raised p-3 shadow-lift transition-all duration-200 ease-entrance',
                            rtl ? 'end-0' : 'start-0',
                            expanded
                              ? 'pointer-events-auto translate-y-0 opacity-100'
                              : 'pointer-events-none -translate-y-2 opacity-0',
                          )}
                        >
                          <ul className="grid gap-1">
                            {item.children.map((child) => (
                              <li key={child.id}>
                                <Link
                                  href={href(child.href, locale)}
                                  className="group flex items-start gap-3 rounded-2xl p-3 transition-colors hover:bg-surface-sunken"
                                  tabIndex={expanded ? 0 : -1}
                                >
                                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cedar-50 text-cedar-700 transition-colors group-hover:bg-cedar-900 group-hover:text-sand-50 dark:bg-cedar-900/50 dark:text-cedar-200">
                                    <Icon name="arrowUpRight" size={14} className="rtl:-scale-x-100" />
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block text-sm font-semibold text-content">
                                      {child.label}
                                    </span>
                                    {child.description ? (
                                      <span className="mt-0.5 block text-sm leading-snug text-content-subtle">
                                        {child.description}
                                      </span>
                                    ) : null}
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label={dict.nav.search}
                className="flex h-10 w-10 items-center justify-center rounded-full text-content-muted transition-colors hover:bg-surface-sunken hover:text-content"
              >
                <Icon name="search" size={18} />
              </button>

              {/* `useSearchParams` inside the switcher opts its subtree out of
                  static prerendering unless it sits behind a Suspense boundary;
                  the fallback reserves the same space so nothing shifts. */}
              <div className="hidden sm:block">
                <Suspense fallback={<span className="block h-10 w-[4.5rem]" />}>
                  <LanguageSwitcher locale={locale} dict={dict} />
                </Suspense>
              </div>

              <ThemeToggle label={dict.nav.toggleTheme} />

              <Link
                href={href('/donate', locale)}
                className="btn-accent btn-sm ms-2 hidden md:inline-flex"
              >
                <Icon name="heart" size={15} />
                {dict.nav.donate}
              </Link>

              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label={dict.nav.openMenu}
                aria-expanded={mobileOpen}
                className="flex h-10 w-10 items-center justify-center rounded-full text-content transition-colors hover:bg-surface-sunken lg:hidden"
              >
                <Icon name="menu" size={22} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        className={cn(
          'fixed inset-0 z-[70] lg:hidden',
          mobileOpen ? 'pointer-events-auto' : 'pointer-events-none',
        )}
        aria-hidden={!mobileOpen}
      >
        <div
          className={cn(
            'absolute inset-0 bg-cedar-950/50 backdrop-blur-sm transition-opacity duration-300',
            mobileOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setMobileOpen(false)}
        />

        <div
          ref={drawerRef}
          role="dialog"
          aria-modal={mobileOpen}
          aria-label={dict.nav.menu}
          className={cn(
            'absolute inset-y-0 end-0 flex w-full max-w-sm flex-col bg-surface shadow-lift transition-transform duration-300 ease-entrance',
            mobileOpen ? 'translate-x-0' : rtl ? '-translate-x-full' : 'translate-x-full',
          )}
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <span className="font-display text-lg font-semibold">{dict.nav.menu}</span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label={dict.nav.close}
              className="flex h-10 w-10 items-center justify-center rounded-full text-content-muted hover:bg-surface-sunken"
            >
              <Icon name="close" size={20} />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto overscroll-contain px-5 py-6">
            <ul className="space-y-1">
              {nav.map((item) => (
                <li key={item.id}>
                  {item.children.length > 0 ? (
                    <details className="group" open={isActive(item.href)}>
                      <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-3 py-3 text-base font-semibold text-content marker:content-none hover:bg-surface-sunken">
                        {item.label}
                        <Icon
                          name="chevronDown"
                          size={16}
                          className="text-content-subtle transition-transform group-open:rotate-180"
                        />
                      </summary>
                      <ul className="mb-2 ms-3 space-y-0.5 border-s border-line ps-3">
                        {item.children.map((child) => (
                          <li key={child.id}>
                            <Link
                              href={href(child.href, locale)}
                              className="block rounded-lg px-3 py-2.5 text-sm text-content-muted hover:bg-surface-sunken hover:text-content"
                            >
                              {child.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : (
                    <Link
                      href={href(item.href, locale)}
                      className="block rounded-xl px-3 py-3 text-base font-semibold text-content hover:bg-surface-sunken"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>

            {utility.length > 0 ? (
              <ul className="mt-6 space-y-0.5 border-t border-line pt-6">
                {utility.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={href(item.href, locale)}
                      className="block rounded-lg px-3 py-2.5 text-sm text-content-muted hover:text-content"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </nav>

          <div className="space-y-4 border-t border-line px-5 py-5">
            <Link href={href('/donate', locale)} className="btn-accent w-full">
              <Icon name="heart" size={16} />
              {dict.nav.donate}
            </Link>
            <Suspense fallback={<span className="block h-16" />}>
              <LanguageSwitcher locale={locale} dict={dict} variant="inline" />
            </Suspense>
          </div>
        </div>
      </div>

      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        locale={locale}
        dict={dict}
      />
    </>
  )
}

/** Stylised cedar used when no logo has been uploaded. */
function CedarMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
      <path
        d="M12 2.5 8.4 8h2L7.2 13h2.6L6 18.5h5.1V22h1.8v-3.5H18L14.2 13h2.6L13.6 8h2L12 2.5Z"
        fill="currentColor"
      />
    </svg>
  )
}
