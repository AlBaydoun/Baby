import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/session'

import { LoginForm } from './login-form'

export const dynamic = 'force-dynamic'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  // The middleware already bounces signed-in visitors, but it only checks that
  // a cookie exists. This confirms the session is actually valid.
  const user = await getCurrentUser()
  if (user) redirect('/admin')

  const query = await searchParams
  const rawNext = Array.isArray(query.next) ? query.next[0] : query.next
  // Only same-site paths are accepted as a post-login destination — an
  // attacker-supplied absolute URL would turn this into an open redirect.
  const next = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/admin'

  return (
    <div className="flex min-h-dvh">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-cedar-950 p-14 text-sand-100 lg:flex">
        <div className="grain absolute inset-0" aria-hidden />

        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sand-50 text-cedar-950">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
              <path d="M12 2.5 8.4 8h2L7.2 13h2.6L6 18.5h5.1V22h1.8v-3.5H18L14.2 13h2.6L13.6 8h2L12 2.5Z" />
            </svg>
          </span>
          <span className="font-display text-xl">Human&rsquo;s Duty Association</span>
        </div>

        <div className="relative">
          <p className="font-display text-5xl leading-tight text-sand-50">
            Dignity is not charity.
            <br />
            It is duty.
          </p>
          <p className="mt-6 max-w-md leading-relaxed text-sand-300">
            Content management for humansduty.com — programmes, projects, the newsroom, the inbox
            and everything the public site is built from.
          </p>
        </div>

        <p className="relative text-sm text-sand-400">
          Registered with the Lebanese Ministry of Interior
        </p>
      </div>

      {/* Form */}
      <div className="flex w-full items-center justify-center bg-surface px-6 py-16 lg:w-1/2">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-3xl text-content">Sign in</h1>
          <p className="mt-2 text-content-muted">Use the account issued to you by an administrator.</p>

          <div className="mt-10">
            <LoginForm next={next} />
          </div>

          <p className="mt-10 text-sm text-content-subtle">
            Trouble signing in? Contact the site owner — repeated failed attempts lock an account
            for fifteen minutes.
          </p>
        </div>
      </div>
    </div>
  )
}
