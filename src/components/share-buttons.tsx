'use client'

import { useState } from 'react'

import { Icon, SocialIcon } from '@/components/icons'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'

/**
 * Share links.
 *
 * Plain URLs to each network rather than their official widgets: the widgets
 * load third-party scripts that track every visitor who merely *sees* the
 * article, which is not a trade this site makes for a share button.
 */
export function ShareButtons({
  url,
  title,
  locale,
}: {
  url: string
  title: string
  locale: Locale
}) {
  const dict = getDictionary(locale)
  const [copied, setCopied] = useState(false)

  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  const targets = [
    { key: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    { key: 'x', label: 'X', href: `https://x.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}` },
    {
      key: 'linkedin',
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
  ]

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      // Clipboard access can be denied; the URL is in the address bar anyway.
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
        {dict.common.share}
      </span>

      <ul className="flex gap-2">
        {targets.map((target) => (
          <li key={target.key}>
            <a
              href={target.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${dict.common.shareOn} ${target.label}`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-content-muted transition-all hover:-translate-y-0.5 hover:border-cedar-600 hover:text-cedar-700 dark:hover:text-cedar-300"
            >
              <SocialIcon platform={target.key} />
            </a>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={copy}
            aria-label={dict.common.copyLink}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-content-muted transition-all hover:-translate-y-0.5 hover:border-cedar-600 hover:text-cedar-700"
          >
            <Icon name={copied ? 'check' : 'link'} size={17} />
          </button>
        </li>
      </ul>

      {copied ? (
        <span role="status" className="text-sm text-cedar-700 dark:text-cedar-300">
          {dict.common.linkCopied}
        </span>
      ) : null}
    </div>
  )
}
