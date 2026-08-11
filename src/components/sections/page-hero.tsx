import { Breadcrumbs } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { SmartImage, type MediaLike } from '@/components/ui/smart-image'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'

import type { ReactNode } from 'react'

/**
 * The masthead every inner page opens with.
 *
 * Keeping it in one component is what makes twenty-odd pages feel like one
 * site: the same eyebrow → title → lead rhythm, the same breadcrumb position,
 * the same vertical spacing.
 */
export function PageHero({
  eyebrow,
  title,
  lead,
  locale,
  breadcrumbs,
  image,
  align = 'start',
  children,
  tone = 'default',
}: {
  eyebrow?: string
  title: string
  lead?: string
  locale: Locale
  breadcrumbs?: Array<{ name: string; path?: string }>
  image?: MediaLike
  align?: 'start' | 'center'
  children?: ReactNode
  tone?: 'default' | 'dark'
}) {
  const dict = getDictionary(locale)
  const dark = tone === 'dark'

  const crumbs = breadcrumbs
    ? [{ name: dict.common.home, path: '/' }, ...breadcrumbs]
    : undefined

  return (
    <section
      className={cn(
        'relative overflow-hidden',
        dark ? 'bg-cedar-950 text-sand-100' : 'glow-cedar border-b border-line',
      )}
    >
      <div className="grain absolute inset-0" aria-hidden />

      <div
        className={cn(
          'container-page relative',
          image ? 'pb-0 pt-12 lg:pt-16' : 'pb-16 pt-12 lg:pb-24 lg:pt-16',
        )}
      >
        {crumbs ? (
          <Reveal>
            <Breadcrumbs items={crumbs} locale={locale} className={cn('mb-8', dark && 'text-sand-400')} />
          </Reveal>
        ) : null}

        <div className={cn('max-w-3xl', align === 'center' && 'mx-auto text-center')}>
          {eyebrow ? (
            <Reveal>
              <p className={cn('eyebrow', dark && 'text-ember-300')}>{eyebrow}</p>
            </Reveal>
          ) : null}

          <Reveal delay={60}>
            <h1
              className={cn(
                'mt-5 font-display text-display',
                dark ? 'text-sand-50' : 'text-content',
              )}
            >
              {title}
            </h1>
          </Reveal>

          {lead ? (
            <Reveal delay={120}>
              <p
                className={cn(
                  'mt-6 text-lg leading-relaxed md:text-xl',
                  dark ? 'text-sand-300' : 'text-content-muted',
                )}
              >
                {lead}
              </p>
            </Reveal>
          ) : null}

          {children ? (
            <Reveal delay={180}>
              <div className="mt-10">{children}</div>
            </Reveal>
          ) : null}
        </div>

        {image ? (
          <Reveal delay={200}>
            <div className="relative mt-14 aspect-[21/9] overflow-hidden rounded-3xl bg-surface-sunken lg:mt-16">
              <SmartImage media={image} locale={locale} alt="" priority sizes="100vw" />
            </div>
          </Reveal>
        ) : null}
      </div>
    </section>
  )
}
