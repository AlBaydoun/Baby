'use client'

import { useState } from 'react'

import { Icon } from '@/components/icons'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import { youtubeEmbedUrl, youtubeThumbnail, youtubeWatchUrl } from '@/lib/media/youtube'
import { cn } from '@/lib/utils'

/**
 * YouTube player with a click-to-load facade.
 *
 * The iframe is not mounted until a visitor presses play. Until then the page
 * makes no request to Google at all — only the poster image loads, and an
 * uploaded poster keeps even that on our own server.
 *
 * This is not only a privacy position (the site's policy states it runs no
 * third-party trackers, and an idle YouTube iframe would contradict that): an
 * embed is roughly a megabyte of script before anyone has decided to watch.
 */
export function VideoPlayer({
  youtubeId,
  title,
  posterUrl,
  posterBlur,
  locale,
  className,
}: {
  youtubeId: string
  title: string
  posterUrl?: string | null
  posterBlur?: string | null
  locale: Locale
  className?: string
}) {
  const dict = getDictionary(locale)
  const [playing, setPlaying] = useState(false)

  const poster = posterUrl || youtubeThumbnail(youtubeId, 'max')

  return (
    <div
      className={cn(
        'relative aspect-video w-full overflow-hidden rounded-3xl bg-cedar-950',
        className,
      )}
    >
      {playing ? (
        <iframe
          src={youtubeEmbedUrl(youtubeId, { autoplay: true })}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 h-full w-full"
          aria-label={`${dict.media.play}: ${title}`}
        >
          {/* Plain <img>: the poster may come from YouTube's CDN, and routing a
              third-party host through the image optimiser buys nothing here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={poster}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover opacity-85 transition-all duration-500 group-hover:scale-[1.03] group-hover:opacity-100"
            style={posterBlur ? { backgroundImage: `url(${posterBlur})`, backgroundSize: 'cover' } : undefined}
          />

          <span className="absolute inset-0 bg-gradient-to-t from-cedar-950/70 via-transparent to-transparent" />

          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-ember-500 text-white shadow-lift transition-transform duration-300 group-hover:scale-110">
              {/* A filled play triangle reads instantly; the stroke icon set
                  does not have one, so it is drawn here. */}
              <svg viewBox="0 0 24 24" className="ms-1 h-8 w-8" fill="currentColor" aria-hidden>
                <path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.3-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14Z" />
              </svg>
            </span>
          </span>

          <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-start">
            <span className="font-display text-lg leading-tight text-sand-50 sm:text-xl">
              {title}
            </span>
            <span className="hidden shrink-0 items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-sand-300 sm:flex">
              <Icon name="eye" size={13} />
              {dict.media.loadsOnPlay}
            </span>
          </span>
        </button>
      )}

      {!playing ? (
        <a
          href={youtubeWatchUrl(youtubeId)}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute end-4 top-4 flex items-center gap-1.5 rounded-full bg-cedar-950/70 px-3 py-1.5 text-2xs font-semibold uppercase tracking-wider text-sand-100 backdrop-blur transition-colors hover:bg-cedar-950"
        >
          {dict.media.watchOnYoutube}
          <Icon name="external" size={12} />
        </a>
      ) : null}
    </div>
  )
}
