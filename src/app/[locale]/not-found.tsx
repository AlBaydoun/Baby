import Link from 'next/link'

import { Icon } from '@/components/icons'
import { en } from '@/lib/i18n/dictionaries/en'

/**
 * Locale-scoped 404.
 *
 * `not-found.tsx` cannot read route params, so this renders in English with a
 * neutral layout rather than guessing the visitor's language from a URL it
 * cannot see. The links below are the paths people most often arrive looking
 * for.
 */
export default function NotFound() {
  const dict = en

  const links = [
    { label: dict.nav.programs, path: '/en/programs' },
    { label: dict.nav.projects, path: '/en/projects' },
    { label: dict.nav.news, path: '/en/news' },
    { label: dict.nav.donate, path: '/en/donate' },
    { label: dict.nav.contact, path: '/en/contact' },
  ]

  return (
    <div className="glow-cedar flex min-h-[70vh] items-center">
      <div className="container-page py-24 text-center">
        <p className="font-display text-[8rem] leading-none text-cedar-200 dark:text-cedar-800">
          404
        </p>

        <h1 className="mt-4 font-display text-headline text-content">{dict.errors.notFoundTitle}</h1>

        <p className="mx-auto mt-5 max-w-lg leading-relaxed text-content-muted">
          {dict.errors.notFoundLead}
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href="/en" className="btn-primary">
            <Icon name="arrowLeft" size={16} />
            {dict.errors.notFoundCta}
          </Link>
          <Link href="/en/search" className="btn-outline">
            <Icon name="search" size={16} />
            {dict.nav.search}
          </Link>
        </div>

        <div className="mt-14">
          <p className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
            {dict.errors.popularPages}
          </p>
          <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {links.map((link) => (
              <li key={link.path}>
                <Link
                  href={link.path}
                  className="text-sm font-medium text-cedar-800 underline decoration-ember-400 decoration-2 underline-offset-4 hover:text-ember-600 dark:text-cedar-200"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
