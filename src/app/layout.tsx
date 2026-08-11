import type { Metadata, Viewport } from 'next'
import { Fraunces, IBM_Plex_Sans_Arabic, Manrope } from 'next/font/google'

import { siteUrl } from '@/lib/utils'

import './globals.css'

/**
 * Root layout.
 *
 * Deliberately thin: it owns the fonts, the theme bootstrap and the document
 * shell. Everything locale-dependent — `lang`, `dir`, navigation, metadata —
 * belongs to `app/[locale]/layout.tsx`, because the admin area lives outside
 * the locale tree and must not inherit any of it.
 */

const display = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  axes: ['SOFT', 'WONK', 'opsz'],
})

const sans = Manrope({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Human's Duty Association — Lebanese NGO",
    template: "%s | Human's Duty Association",
  },
  description:
    "Human's Duty Association is a Lebanese NGO delivering emergency relief, food security, education, healthcare, shelter and livelihoods across all eight governorates.",
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/icon.svg' }],
  },
  formatDetection: { telephone: false, address: false, email: false },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION
      ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF9F5' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0F0D' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light dark',
}

/**
 * Applies the stored theme before first paint.
 *
 * This has to be a blocking inline script: reading the preference in React
 * would leave a flash of the wrong theme on every page load. It also removes
 * the `no-js` class, which is what reveals scroll-animated content for anyone
 * whose JavaScript never arrives.
 */
const themeBootstrap = `
(function () {
  try {
    document.documentElement.classList.remove('no-js');
    var stored = localStorage.getItem('hda-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (stored !== 'light' && prefersDark)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`no-js ${display.variable} ${sans.variable} ${arabic.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body className="min-h-dvh bg-surface text-content antialiased">{children}</body>
    </html>
  )
}
