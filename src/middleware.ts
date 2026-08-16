import { NextResponse, type NextRequest } from 'next/server'

import { DEFAULT_LOCALE, LOCALES, negotiateLocale } from '@/lib/i18n/config'

/**
 * Edge middleware: locale routing and a cheap admin gate.
 *
 * Runs on every request, so it does no database work. The admin check here only
 * confirms a session cookie exists — enough to bounce anonymous visitors
 * straight to the sign-in page without a wasted render. Whether that cookie is
 * valid, unexpired and attached to an active account is decided server-side in
 * the admin layout, which is the check that actually protects anything.
 */

const SESSION_COOKIE = 'hda_session'
const LOCALE_COOKIE = 'hda_locale'

/** Paths that must never be locale-prefixed. */
const BYPASS = [
  '/api',
  '/_next',
  '/admin',
  '/uploads',
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/icon.svg',
  '/opengraph-image',
  '/rss.xml',
]

function hasLocalePrefix(pathname: string): boolean {
  return LOCALES.some((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))
}

/**
 * The single hostname the site should be reachable at.
 *
 * `SITE_URL` wins because it is read at runtime; `NEXT_PUBLIC_SITE_URL` was
 * frozen into the bundle when the app was built. Returns null when
 * canonicalisation is switched off or the value is not a usable absolute URL.
 */
function canonicalHost(): string | null {
  if (process.env.ENFORCE_CANONICAL_HOST !== 'true') return null

  try {
    const url = new URL(process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || '')
    // Redirecting everything to localhost would strand a real deployment.
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return null
    return url.host
  } catch {
    return null
  }
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // --- Canonical host ----------------------------------------------------
  // Apex and www serving the same pages splits ranking signals between two
  // addresses. One 308 to the chosen host consolidates them. The health probe
  // is exempt so an uptime check against an internal hostname still answers.
  const canonical = canonicalHost()
  if (canonical && request.headers.get('host') !== canonical && pathname !== '/api/health') {
    const url = request.nextUrl.clone()
    url.host = canonical
    url.protocol = 'https:'
    url.port = ''
    return NextResponse.redirect(url, 308)
  }

  // --- Admin -------------------------------------------------------------
  if (pathname.startsWith('/admin')) {
    const isAuthRoute = pathname === '/admin/login'
    const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value)

    if (!hasSession && !isAuthRoute) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      url.search = `?next=${encodeURIComponent(pathname + search)}`
      return NextResponse.redirect(url)
    }

    if (hasSession && isAuthRoute) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin'
      url.search = ''
      return NextResponse.redirect(url)
    }

    return NextResponse.next()
  }

  if (BYPASS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return NextResponse.next()
  }

  // Files with an extension are static assets in /public.
  if (/\.[a-zA-Z0-9]+$/.test(pathname)) return NextResponse.next()

  // --- Locale ------------------------------------------------------------
  if (hasLocalePrefix(pathname)) {
    const locale = pathname.split('/')[1]
    const response = NextResponse.next()

    // Remember the choice so the next bare-path visit lands in the same
    // language. `lax` keeps it out of cross-site requests; it holds no secrets.
    if (request.cookies.get(LOCALE_COOKIE)?.value !== locale) {
      response.cookies.set(LOCALE_COOKIE, locale, {
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
        sameSite: 'lax',
      })
    }

    return response
  }

  const remembered = request.cookies.get(LOCALE_COOKIE)?.value
  const locale =
    remembered && (LOCALES as readonly string[]).includes(remembered)
      ? remembered
      : negotiateLocale(request.headers.get('accept-language'))

  const url = request.nextUrl.clone()
  url.pathname = `/${locale || DEFAULT_LOCALE}${pathname === '/' ? '' : pathname}`

  return NextResponse.redirect(url)
}

export const config = {
  // Everything except Next internals and files with an extension. The handler
  // repeats the check because this matcher cannot express the /admin carve-out.
  matcher: ['/((?!_next/static|_next/image).*)'],
}
