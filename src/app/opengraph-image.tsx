import { ImageResponse } from 'next/og'

import { t } from '@/lib/i18n/localized'
import { getSettings, readSetting } from '@/lib/settings'

export const runtime = 'nodejs'
export const alt = "Human's Duty Association"
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/**
 * Default social share card.
 *
 * Generated rather than uploaded so it always reflects the current organisation
 * name and tagline from settings. Drawn with system fonts and flat colour —
 * `ImageResponse` renders on every cold start, and a card that needs a webfont
 * download is a card that sometimes fails to render at all.
 */
export default async function Image() {
  const settings = await getSettings().catch(() => ({}) as Record<string, unknown>)

  const name = t(readSetting(settings, 'site.name'), 'en') || "Human's Duty Association"
  const tagline =
    t(readSetting(settings, 'site.tagline'), 'en') || 'Dignity is not charity. It is duty.'

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 80,
          backgroundColor: '#0B1A14',
          backgroundImage:
            'radial-gradient(circle at 12% 8%, rgba(63,127,98,0.55), transparent 55%), radial-gradient(circle at 92% 88%, rgba(212,98,42,0.4), transparent 50%)',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {/* The cedar mark is drawn as a path rather than typed as a glyph:
              a non-Latin character sends the renderer looking for a font it
              does not have, which means an outbound request on every render
              and a broken mark whenever that request fails. */}
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              backgroundColor: '#FBF9F5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="38" height="38" viewBox="0 0 24 24" fill="#0B1A14">
              <path d="M12 2.5 8.4 8h2L7.2 13h2.6L6 18.5h5.1V22h1.8v-3.5H18L14.2 13h2.6L13.6 8h2L12 2.5Z" />
            </svg>
          </div>
          <div
            style={{
              fontSize: 22,
              letterSpacing: 6,
              textTransform: 'uppercase',
              color: '#EBA47C',
            }}
          >
            Lebanon · Est. 2011
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 82, lineHeight: 1.02, color: '#FBF9F5', letterSpacing: -2 }}>
            {name}
          </div>
          <div style={{ marginTop: 28, fontSize: 34, color: '#D9CFBC', maxWidth: 900 }}>
            {tagline}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            fontSize: 24,
            color: '#9E8E77',
          }}
        >
          <span>Emergency relief · Education · Health · Shelter · Livelihoods</span>
          <span style={{ color: '#EBA47C' }}>humansduty.com</span>
        </div>
      </div>
    ),
    size,
  )
}
