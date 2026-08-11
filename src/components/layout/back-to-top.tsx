'use client'

import { useEffect, useState } from 'react'

import { Icon } from '@/components/icons'
import { cn } from '@/lib/utils'

/** Appears once the page has scrolled past roughly two viewports. */
export function BackToTop({ label }: { label: string }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 1.5)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={label}
      tabIndex={visible ? 0 : -1}
      className={cn(
        'no-print fixed bottom-6 end-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-cedar-900 text-sand-50 shadow-lift transition-all duration-300 ease-entrance hover:-translate-y-1 dark:bg-cedar-500 dark:text-cedar-950',
        visible ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0',
      )}
    >
      <Icon name="arrowUp" size={20} />
    </button>
  )
}
