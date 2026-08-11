'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

import { Icon } from '@/components/icons'
import type { Locale } from '@/lib/i18n/config'
import { cn, href, isExternalUrl } from '@/lib/utils'

const LEVEL_CLASSES: Record<string, string> = {
  info: 'bg-cedar-900 text-sand-100',
  urgent: 'bg-ember-600 text-white',
  success: 'bg-cedar-600 text-white',
}

/**
 * The strip above the header.
 *
 * A dismissal is stored against the announcement's id, so publishing a new one
 * shows it even to someone who closed the last. Urgent appeals are not
 * dismissible — that is set per announcement in the admin.
 */
export function AnnouncementBar({
  id,
  message,
  linkLabel,
  url,
  level = 'info',
  dismissible = true,
  locale,
  dismissLabel,
}: {
  id: string
  message: string
  linkLabel?: string
  url?: string | null
  level?: string
  dismissible?: boolean
  locale: Locale
  dismissLabel: string
}) {
  // Hidden until the stored dismissal is read, so a dismissed bar never flashes
  // into view on load.
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      setVisible(localStorage.getItem(`hda-announcement-${id}`) !== 'dismissed')
    } catch {
      setVisible(true)
    }
  }, [id])

  const dismiss = () => {
    setVisible(false)
    try {
      localStorage.setItem(`hda-announcement-${id}`, 'dismissed')
    } catch {
      /* storage unavailable — it will reappear next visit, which is acceptable */
    }
  }

  if (!visible) return null

  const content = (
    <>
      {level === 'urgent' ? <Icon name="alert" size={15} className="shrink-0" /> : null}
      <span>{message}</span>
      {linkLabel && url ? (
        <span className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">
          {linkLabel}
          <Icon name="arrowRight" size={13} className="rtl:rotate-180" />
        </span>
      ) : null}
    </>
  )

  return (
    <div className={cn('relative z-50 text-sm', LEVEL_CLASSES[level] ?? LEVEL_CLASSES.info)}>
      <div className="container-page">
        <div className="flex items-center justify-center gap-3 py-2.5 pe-8 text-center">
          {url ? (
            isExternalUrl(url) ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-wrap items-center justify-center gap-2"
              >
                {content}
              </a>
            ) : (
              <Link href={href(url, locale)} className="flex flex-wrap items-center justify-center gap-2">
                {content}
              </Link>
            )
          ) : (
            <span className="flex flex-wrap items-center justify-center gap-2">{content}</span>
          )}
        </div>
      </div>

      {dismissible ? (
        <button
          type="button"
          onClick={dismiss}
          aria-label={dismissLabel}
          className="absolute end-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full transition-colors hover:bg-white/15"
        >
          <Icon name="close" size={15} />
        </button>
      ) : null}
    </div>
  )
}
