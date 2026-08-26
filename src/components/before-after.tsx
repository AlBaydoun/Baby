'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import { getDictionary } from '@/lib/i18n'
import { isRtl, type Locale } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'

export type BeforeAfterImage = {
  url: string
  alt: string
  width?: number | null
  height?: number | null
  blurDataUrl?: string | null
}

/**
 * Before/after comparison slider.
 *
 * A draggable divider wipes between two photographs of the same place. The
 * reason to build this rather than show two pictures side by side: the change
 * only registers when the two are in the same frame, at the same scale, with
 * the same walls lining up.
 *
 * Both images are always in the DOM and both have real alt text, so the
 * comparison is available to a screen reader as two described photographs
 * rather than an interactive widget it cannot operate. The divider is a real
 * `range` input underneath, which is what makes it keyboard-operable for free.
 */
export function BeforeAfterSlider({
  before,
  after,
  beforeLabel,
  afterLabel,
  locale,
  className,
}: {
  before: BeforeAfterImage
  after: BeforeAfterImage
  beforeLabel: string
  afterLabel: string
  locale: Locale
  className?: string
}) {
  const dict = getDictionary(locale)
  const [position, setPosition] = useState(50)
  const [dragging, setDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const rtl = isRtl(locale)

  const setFromClientX = useCallback(
    (clientX: number) => {
      const element = containerRef.current
      if (!element) return

      const rect = element.getBoundingClientRect()
      const raw = ((clientX - rect.left) / rect.width) * 100
      // In right-to-left the visual "start" is the right edge, so the value has
      // to be mirrored or the handle runs the wrong way under the pointer.
      const value = rtl ? 100 - raw : raw
      setPosition(Math.min(100, Math.max(0, value)))
    },
    [rtl],
  )

  useEffect(() => {
    if (!dragging) return

    const onMove = (event: PointerEvent) => {
      event.preventDefault()
      setFromClientX(event.clientX)
    }
    const onUp = () => setDragging(false)

    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [dragging, setFromClientX])

  // The "after" image is revealed from the start edge; `inset` handles the
  // direction flip without a second set of styles.
  const clip = rtl
    ? `inset(0 0 0 ${100 - position}%)`
    : `inset(0 ${100 - position}% 0 0)`

  return (
    <figure className={cn('group', className)}>
      <div
        ref={containerRef}
        onPointerDown={(event) => {
          setDragging(true)
          setFromClientX(event.clientX)
        }}
        className="relative aspect-[4/3] w-full touch-none select-none overflow-hidden rounded-3xl bg-surface-sunken sm:aspect-[16/10]"
      >
        {/* Base layer: the current state. */}
        <Image
          src={after.url}
          alt={after.alt}
          fill
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="object-cover"
          {...(after.blurDataUrl
            ? { placeholder: 'blur' as const, blurDataURL: after.blurDataUrl }
            : {})}
          priority
        />

        {/* Revealed layer: how it was. */}
        <div className="absolute inset-0" style={{ clipPath: clip }}>
          <Image
            src={before.url}
            alt={before.alt}
            fill
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover"
            {...(before.blurDataUrl
              ? { placeholder: 'blur' as const, blurDataURL: before.blurDataUrl }
              : {})}
          />
        </div>

        {/* Corner captions, each pinned to the side it describes. */}
        <span className="pointer-events-none absolute start-4 top-4 rounded-full bg-cedar-950/75 px-3 py-1.5 text-2xs font-semibold uppercase tracking-wider text-sand-50 backdrop-blur">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute end-4 top-4 rounded-full bg-ember-600/90 px-3 py-1.5 text-2xs font-semibold uppercase tracking-wider text-white backdrop-blur">
          {afterLabel}
        </span>

        {/* The divider. */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-sand-50 shadow-[0_0_12px_rgba(0,0,0,0.45)]"
          style={rtl ? { right: `${position}%` } : { left: `${position}%` }}
          aria-hidden
        >
          <span
            className={cn(
              'absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-sand-50 text-cedar-950 shadow-lift transition-transform',
              rtl ? 'translate-x-1/2 right-0' : '-translate-x-1/2 left-0',
              dragging ? 'scale-110' : 'group-hover:scale-105',
            )}
          >
            <Icon name="chevronLeft" size={14} />
            <Icon name="chevronRight" size={14} className="-ms-1" />
          </span>
        </div>

        {/* The actual control. Visually hidden but focusable, so arrow keys
            move the divider and the whole thing works without a pointer. */}
        <label className="sr-only" htmlFor={`ba-${before.url}`}>
          {dict.media.compareLabel}
        </label>
        <input
          id={`ba-${before.url}`}
          type="range"
          min={0}
          max={100}
          step={1}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-valuetext={`${Math.round(position)}% ${beforeLabel}`}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>

      <figcaption className="mt-3 flex items-center gap-2 text-sm text-content-subtle">
        <Icon name="arrowLeft" size={14} />
        {dict.media.dragToCompare}
        <Icon name="arrowRight" size={14} />
      </figcaption>
    </figure>
  )
}
