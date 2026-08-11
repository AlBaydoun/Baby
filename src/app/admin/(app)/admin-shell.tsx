'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { Icon, type IconName } from '@/components/icons'
import { api } from '@/lib/admin/client'
import { cn, initials } from '@/lib/utils'

export type NavItem = { href: string; label: string; icon: string }
export type NavGroup = { label: string; items: NavItem[] }

/**
 * Admin chrome: sidebar, top bar and the account menu.
 *
 * The sidebar is a fixed rail on desktop and a slide-over on small screens,
 * because coordinators do triage the inbox from a phone.
 */
export function AdminShell({
  user,
  groups,
  mustChangePassword,
  children,
}: {
  user: { name: string; email: string; role: string; avatarUrl: string | null }
  groups: NavGroup[]
  mustChangePassword: boolean
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setSidebarOpen(false)
    setMenuOpen(false)
  }, [pathname])

  const signOut = async () => {
    await api.post('/api/admin/auth/logout', {})
    window.location.href = '/admin/login'
  }

  const isActive = (href: string) =>
    pathname === href || (href !== '/admin' && pathname.startsWith(`${href}/`))

  return (
    <div className="flex min-h-dvh">
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 start-0 z-50 flex w-72 flex-col border-e border-line bg-surface transition-transform duration-300 ease-entrance lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                <path d="M12 2.5 8.4 8h2L7.2 13h2.6L6 18.5h5.1V22h1.8v-3.5H18L14.2 13h2.6L13.6 8h2L12 2.5Z" />
              </svg>
            </span>
            <span className="font-display text-lg text-content">HDA Admin</span>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
            className="rounded-lg p-2 text-content-muted hover:bg-surface-sunken lg:hidden"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Admin sections">
          <Link
            href="/admin"
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              pathname === '/admin'
                ? 'bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                : 'text-content-muted hover:bg-surface-sunken hover:text-content',
            )}
          >
            <Icon name="dashboard" size={17} />
            Dashboard
          </Link>

          {groups.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive(item.href)
                          ? 'bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                          : 'text-content-muted hover:bg-surface-sunken hover:text-content',
                      )}
                    >
                      <Icon name={(item.icon as IconName) ?? 'folder'} size={17} />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-content-muted transition-colors hover:bg-surface-sunken hover:text-content"
          >
            <Icon name="external" size={17} />
            View the site
          </a>
        </div>
      </aside>

      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-40 bg-cedar-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col lg:ps-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-surface/90 px-5 backdrop-blur">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="rounded-lg p-2 text-content-muted hover:bg-surface-sunken lg:hidden"
          >
            <Icon name="menu" size={20} />
          </button>

          <div className="flex-1" />

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-3 rounded-full py-1.5 pe-3 ps-1.5 transition-colors hover:bg-surface-sunken"
            >
              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-cedar-900 text-sm font-semibold text-sand-50 dark:bg-cedar-500 dark:text-cedar-950">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  initials(user.name)
                )}
              </span>
              <span className="hidden text-start sm:block">
                <span className="block text-sm font-medium leading-tight text-content">
                  {user.name}
                </span>
                <span className="block text-2xs uppercase tracking-wider text-content-subtle">
                  {user.role}
                </span>
              </span>
              <Icon name="chevronDown" size={15} className="text-content-subtle" />
            </button>

            <div
              role="menu"
              className={cn(
                'absolute end-0 top-full z-50 mt-2 w-56 rounded-2xl border border-line bg-surface-raised p-1.5 shadow-lift transition-all duration-200',
                menuOpen
                  ? 'pointer-events-auto translate-y-0 opacity-100'
                  : 'pointer-events-none -translate-y-2 opacity-0',
              )}
            >
              <div className="border-b border-line px-3 pb-2 pt-1">
                <p className="truncate text-sm font-medium text-content">{user.name}</p>
                <p className="truncate text-xs text-content-subtle">{user.email}</p>
              </div>

              <Link
                href="/admin/account"
                role="menuitem"
                tabIndex={menuOpen ? 0 : -1}
                className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-content-muted hover:bg-surface-sunken hover:text-content"
              >
                <Icon name="user" size={16} />
                Your account
              </Link>

              <button
                type="button"
                role="menuitem"
                tabIndex={menuOpen ? 0 : -1}
                onClick={signOut}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-danger hover:bg-danger/5"
              >
                <Icon name="logout" size={16} />
                Sign out
              </button>
            </div>
          </div>
        </header>

        {mustChangePassword && pathname !== '/admin/account' ? (
          <div className="border-b border-ember-200 bg-ember-50 px-5 py-3 text-sm text-ember-900 dark:border-ember-800 dark:bg-ember-900/20 dark:text-ember-100">
            <Icon name="alert" size={16} className="me-2 inline align-text-bottom" />
            You are using a temporary password.{' '}
            <Link href="/admin/account" className="font-semibold underline underline-offset-4">
              Change it now
            </Link>
            .
          </div>
        ) : null}

        <main className="flex-1 bg-surface-sunken p-5 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
