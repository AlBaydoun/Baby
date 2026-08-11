import { CountUp } from '@/components/ui/count-up'
import { Reveal } from '@/components/ui/reveal'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { cn } from '@/lib/utils'

export type Metric = {
  id: string
  label: string
  value: number
  unit: string | null
  prefix: string | null
  suffix: string | null
  note: string | null
}

/**
 * The headline figures.
 *
 * Rendered as a bordered grid rather than separate cards: the numbers belong to
 * one statement about the organisation's reach, and boxing each one separately
 * fragments that.
 */
export function StatTiles({
  metrics,
  locale,
  tone = 'light',
  columns = 4,
}: {
  metrics: Array<{
    id: string
    label: string
    value: number
    unit?: string | null
    prefix?: string | null
    suffix?: string | null
    note?: string | null
  }>
  locale: Locale
  tone?: 'light' | 'dark'
  columns?: 2 | 3 | 4
}) {
  if (metrics.length === 0) return null

  const dark = tone === 'dark'

  return (
    <dl
      className={cn(
        'grid divide-y overflow-hidden rounded-3xl border',
        columns === 4 && 'sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4',
        columns === 3 && 'sm:grid-cols-3 sm:divide-y-0',
        columns === 2 && 'sm:grid-cols-2 sm:divide-y-0',
        dark
          ? 'divide-white/10 border-white/10 bg-white/[0.03] sm:divide-x sm:divide-white/10'
          : 'divide-line border-line bg-surface-raised sm:divide-x sm:divide-line',
      )}
    >
      {metrics.map((metric, index) => (
        <Reveal key={metric.id} delay={index * 80} className="p-8">
          <dt
            className={cn(
              'text-2xs font-semibold uppercase tracking-[0.14em]',
              dark ? 'text-sand-400' : 'text-content-subtle',
            )}
          >
            {metric.label}
          </dt>
          <dd
            className={cn(
              'mt-4 font-display text-5xl leading-none tracking-tight',
              dark ? 'text-sand-50' : 'text-content',
            )}
          >
            {metric.prefix ? <span className="text-3xl align-top">{metric.prefix}</span> : null}
            <CountUp value={metric.value} locale={locale} />
            {metric.suffix ? <span className="text-3xl align-top">{metric.suffix}</span> : null}
          </dd>
          {metric.unit ? (
            <p className={cn('mt-2 text-sm', dark ? 'text-sand-300' : 'text-content-muted')}>
              {metric.unit}
            </p>
          ) : null}
          {metric.note ? (
            <p className={cn('mt-3 text-xs leading-relaxed', dark ? 'text-sand-400' : 'text-content-subtle')}>
              {metric.note}
            </p>
          ) : null}
        </Reveal>
      ))}
    </dl>
  )
}

/** Maps database rows to the shape `StatTiles` expects. */
export function toMetricProps(
  rows: Array<{
    id: string
    label: string
    value: number
    unit: string | null
    prefix: string | null
    suffix: string | null
    note: string | null
  }>,
  locale: Locale,
) {
  return rows.map((row) => ({
    id: row.id,
    label: t(row.label, locale),
    value: row.value,
    unit: row.unit,
    prefix: row.prefix,
    suffix: row.suffix,
    note: row.note ? t(row.note, locale) : null,
  }))
}
