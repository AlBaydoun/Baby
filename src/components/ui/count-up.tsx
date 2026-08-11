'use client'

import { useEffect, useRef, useState } from 'react'

import { type Locale } from '@/lib/i18n/config'
import { formatNumber } from '@/lib/utils'

/**
 * Counts a figure up when it scrolls into view.
 *
 * The final value is rendered on the server and shown immediately to anyone
 * with reduced motion or without JavaScript — the animation is an enhancement,
 * and the number is never absent while it plays.
 */
export function CountUp({
  value,
  locale,
  duration = 1600,
  decimals = 0,
}: {
  value: number
  locale: Locale
  duration?: number
  decimals?: number
}) {
  const [display, setDisplay] = useState(value)
  const ref = useRef<HTMLSpanElement>(null)
  const played = useRef(false)

  useEffect(() => {
    const element = ref.current
    if (!element || played.current) return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry?.isIntersecting || played.current) return

        played.current = true
        observer.disconnect()

        setDisplay(0)
        const start = performance.now()

        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1)
          // Ease-out cubic: fast at first, settling gently on the final value.
          const eased = 1 - Math.pow(1 - progress, 3)
          setDisplay(value * eased)
          if (progress < 1) requestAnimationFrame(tick)
          else setDisplay(value)
        }

        requestAnimationFrame(tick)
      },
      { threshold: 0.4 },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [value, duration])

  const rounded = decimals > 0 ? Number(display.toFixed(decimals)) : Math.round(display)

  return (
    <span ref={ref} className="tabular-nums">
      {formatNumber(rounded, locale)}
    </span>
  )
}
