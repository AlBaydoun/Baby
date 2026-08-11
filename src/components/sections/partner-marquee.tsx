import { SmartImage, type MediaLike } from '@/components/ui/smart-image'
import type { Locale } from '@/lib/i18n/config'

type Partner = { id: string; name: string; url: string | null; logo?: MediaLike }

/**
 * Partner logos on a continuous loop.
 *
 * The list is duplicated once and the track translates by exactly -50%, which
 * makes the seam invisible without any JavaScript. It pauses on hover so a
 * visitor can actually read a logo they recognised, and the duplicate copy is
 * `aria-hidden` so screen readers hear each partner once.
 */
export function PartnerMarquee({ partners, locale }: { partners: Partner[]; locale: Locale }) {
  if (partners.length === 0) return null

  // Below ~6 logos a loop looks broken; show a static row instead.
  if (partners.length < 6) {
    return (
      <ul className="flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
        {partners.map((partner) => (
          <li key={partner.id}>
            <PartnerLogo partner={partner} locale={locale} />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="group relative overflow-hidden mask-fade-r">
      <ul className="flex w-max animate-marquee items-center gap-16 group-hover:[animation-play-state:paused]">
        {partners.map((partner) => (
          <li key={partner.id} className="shrink-0">
            <PartnerLogo partner={partner} locale={locale} />
          </li>
        ))}
        {partners.map((partner) => (
          <li key={`dup-${partner.id}`} className="shrink-0" aria-hidden>
            <PartnerLogo partner={partner} locale={locale} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function PartnerLogo({ partner, locale }: { partner: Partner; locale: Locale }) {
  const content = partner.logo?.url ? (
    <span className="relative block h-12 w-32 opacity-60 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0">
      <SmartImage
        media={partner.logo}
        locale={locale}
        alt={partner.name}
        sizes="128px"
        fallbackIcon={false}
        className="!object-contain"
      />
    </span>
  ) : (
    <span className="block whitespace-nowrap font-display text-xl text-content-subtle transition-colors hover:text-content">
      {partner.name}
    </span>
  )

  if (partner.url) {
    return (
      <a href={partner.url} target="_blank" rel="noopener noreferrer" aria-label={partner.name}>
        {content}
      </a>
    )
  }

  return content
}
