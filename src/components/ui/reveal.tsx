'use client'

import { useEffect, useRef, type ElementType, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

type RevealProps = {
  children: ReactNode
  /** Stagger in milliseconds. Keep under ~400ms — beyond that it reads as lag. */
  delay?: number
  className?: string
  as?: ElementType
}

/**
 * Reveals its children when they scroll into view.
 *
 * The element is rendered by the server and only *hidden* by CSS
 * (`[data-reveal]` in globals.css), which the theme bootstrap script unhides
 * for anyone without JavaScript. So the content is always in the HTML — the
 * animation is decoration, never a precondition for reading the page.
 */
export function Reveal({ children, delay = 0, className, as: Tag = 'div' }: RevealProps) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    // Already on screen at mount (above the fold): show it immediately rather
    // than waiting for a scroll that may never come.
    const reveal = () => element.setAttribute('data-revealed', 'true')

    if (typeof IntersectionObserver === 'undefined') {
      reveal()
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            reveal()
            observer.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <Tag
      ref={ref}
      data-reveal=""
      style={delay ? ({ '--reveal-delay': `${delay}ms` } as React.CSSProperties) : undefined}
      className={cn(className)}
    >
      {children}
    </Tag>
  )
}
