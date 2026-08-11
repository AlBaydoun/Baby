'use client'

import { useEffect, useState } from 'react'

import { Icon } from '@/components/icons'

/**
 * Light/dark switch.
 *
 * The applied theme is set by the blocking script in the root layout, so this
 * component only ever *changes* it. It renders a neutral placeholder until
 * mounted: reading `document` during render would desynchronise the server and
 * client markup and produce a hydration warning.
 */
export function ThemeToggle({ label }: { label: string }) {
  const [mounted, setMounted] = useState(false)
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    setMounted(true)
    setIsDark(document.documentElement.classList.contains('dark'))
  }, [])

  const toggle = () => {
    const next = !isDark
    setIsDark(next)
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('hda-theme', next ? 'dark' : 'light')
    } catch {
      // Private browsing with storage disabled: the theme still applies for
      // this page view, it just will not be remembered.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      aria-pressed={mounted ? isDark : undefined}
      className="flex h-10 w-10 items-center justify-center rounded-full text-content-muted transition-colors hover:bg-surface-sunken hover:text-content"
    >
      {mounted ? (
        <Icon name={isDark ? 'sun' : 'moon'} size={18} />
      ) : (
        <span className="h-[18px] w-[18px]" />
      )}
    </button>
  )
}
