'use client'

import Image from 'next/image'
import { useCallback, useEffect, useState } from 'react'

import { Icon } from '@/components/icons'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'

export type LightboxImage = {
  id: string
  url: string
  alt: string
  caption?: string
  width?: number | null
  height?: number | null
  blurDataUrl?: string | null
}

/**
 * Gallery grid with a full-screen viewer.
 *
 * Keyboard-first: arrows move between images, Escape closes, and focus returns
 * to the thumbnail that opened the viewer so tabbing continues where it left
 * off instead of jumping back to the top of the page.
 */
export function GalleryLightbox({
  images,
  locale,
}: {
  images: LightboxImage[]
  locale: Locale
}) {
  const dict = getDictionary(locale)
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  const close = useCallback(() => {
    if (openIndex === null) return
    const trigger = document.getElementById(`gallery-thumb-${openIndex}`)
    setOpenIndex(null)
    trigger?.focus()
  }, [openIndex])

  const step = useCallback(
    (direction: 1 | -1) => {
      setOpenIndex((current) => {
        if (current === null) return current
        return (current + direction + images.length) % images.length
      })
    },
    [images.length],
  )

  useEffect(() => {
    if (openIndex === null) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
      if (event.key === 'ArrowRight') step(1)
      if (event.key === 'ArrowLeft') step(-1)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [openIndex, close, step])

  const active = openIndex === null ? null : images[openIndex]

  return (
    <>
      <ul
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
        aria-label={dict.a11y.imageGallery}
      >
        {images.map((image, index) => (
          <li key={image.id}>
            <button
              id={`gallery-thumb-${index}`}
              type="button"
              onClick={() => setOpenIndex(index)}
              className="group relative block aspect-square w-full overflow-hidden rounded-2xl bg-surface-sunken"
            >
              <Image
                src={image.url}
                alt={image.alt}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition-transform duration-500 ease-entrance group-hover:scale-105"
                {...(image.blurDataUrl
                  ? { placeholder: 'blur' as const, blurDataURL: image.blurDataUrl }
                  : {})}
              />
              <span className="absolute inset-0 bg-cedar-950/0 transition-colors duration-300 group-hover:bg-cedar-950/25" />
            </button>
          </li>
        ))}
      </ul>

      {active ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.alt || dict.a11y.imageGallery}
          className="fixed inset-0 z-[90] flex flex-col bg-cedar-950/95 backdrop-blur-sm"
        >
          <div className="flex items-center justify-between px-5 py-4 text-sand-200">
            <span className="text-sm tabular-nums">
              {(openIndex ?? 0) + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label={dict.gallery.closeViewer}
              className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"
            >
              <Icon name="close" size={22} />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-4 pb-4">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={dict.gallery.previousImage}
              className="absolute start-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-sand-100 transition-colors hover:bg-white/20"
            >
              <Icon name="chevronLeft" size={22} className="rtl:rotate-180" />
            </button>

            <div className="relative h-full w-full max-w-5xl">
              <Image
                src={active.url}
                alt={active.alt}
                fill
                sizes="100vw"
                className="object-contain"
                priority
              />
            </div>

            <button
              type="button"
              onClick={() => step(1)}
              aria-label={dict.gallery.nextImage}
              className="absolute end-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-sand-100 transition-colors hover:bg-white/20"
            >
              <Icon name="chevronRight" size={22} className="rtl:rotate-180" />
            </button>
          </div>

          {active.caption ? (
            <p className="px-6 pb-6 text-center text-sm text-sand-300">{active.caption}</p>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
