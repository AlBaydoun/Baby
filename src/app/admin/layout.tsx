import type { Metadata } from 'next'

import { privateMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = privateMetadata('Admin')

/**
 * Outermost admin wrapper.
 *
 * Deliberately does no authentication: the sign-in page lives under `/admin`
 * too, and gating here would redirect it to itself. The `(app)` route group
 * inside holds the real guard.
 *
 * The admin is English and left-to-right regardless of the site language an
 * editor was browsing in — one interface for the whole team, with the content
 * itself edited per language inside the forms.
 */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div lang="en" dir="ltr" className="min-h-dvh bg-surface-sunken">
      {children}
    </div>
  )
}
