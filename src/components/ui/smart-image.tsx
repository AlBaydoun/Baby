import Image from 'next/image'

import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { cn } from '@/lib/utils'

import { Icon } from '../icons'

export type MediaLike = {
  url: string
  alt?: string | null
  width?: number | null
  height?: number | null
  blurDataUrl?: string | null
} | null | undefined

type SmartImageProps = {
  media: MediaLike
  locale: Locale
  /** Falls back to the media's own alt text. Pass "" for decorative images. */
  alt?: string
  className?: string
  sizes?: string
  priority?: boolean
  fill?: boolean
  width?: number
  height?: number
  /** Rendered when there is no image — keeps layouts from collapsing. */
  fallbackIcon?: boolean
}

/**
 * Image wrapper that handles the three things every image on this site needs:
 * a blur placeholder from the upload pipeline, alt text resolved for the
 * current language, and a graceful empty state when an editor has not attached
 * a picture yet.
 */
export function SmartImage({
  media,
  locale,
  alt,
  className,
  sizes = '(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw',
  priority = false,
  fill = true,
  width,
  height,
  fallbackIcon = true,
}: SmartImageProps) {
  if (!media?.url) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-gradient-to-br from-cedar-100 to-sand-200 dark:from-cedar-900 dark:to-surface-sunken',
          className,
        )}
        aria-hidden
      >
        {fallbackIcon ? <Icon name="image" size={28} className="text-cedar-600/40" /> : null}
      </div>
    )
  }

  const resolvedAlt = alt !== undefined ? alt : t(media.alt, locale)

  const shared = {
    src: media.url,
    // An empty alt marks the image decorative, which is correct when the
    // surrounding text already conveys the meaning.
    alt: resolvedAlt,
    className: cn('object-cover', className),
    priority,
    ...(media.blurDataUrl
      ? { placeholder: 'blur' as const, blurDataURL: media.blurDataUrl }
      : {}),
  }

  if (fill) {
    return <Image {...shared} fill sizes={sizes} />
  }

  return (
    <Image
      {...shared}
      width={width ?? media.width ?? 1200}
      height={height ?? media.height ?? 800}
      sizes={sizes}
    />
  )
}
