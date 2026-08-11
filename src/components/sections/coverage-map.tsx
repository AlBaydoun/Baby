import { Icon } from '@/components/icons'
import { SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { GOVERNORATES } from '@/lib/constants'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { cn, formatNumber } from '@/lib/utils'

export type CoverageRow = { governorate: string; projects: number; beneficiaries: number }

/**
 * Where we work.
 *
 * A schematic of Lebanon's eight governorates rather than a real map: an
 * interactive map would mean a tile provider, an external script and a
 * third-party connection on every page load, for information that is really
 * just eight rows of counts. The layout keeps the country's rough north-south
 * geography so it still reads as a place.
 */
export function CoverageMap({
  coverage,
  locale,
}: {
  coverage: CoverageRow[]
  locale: Locale
}) {
  const dict = getDictionary(locale)
  const byKey = new Map(coverage.map((row) => [row.governorate, row]))
  const maxProjects = Math.max(1, ...coverage.map((row) => row.projects))

  const totalProjects = coverage.reduce((sum, row) => sum + row.projects, 0)
  const totalBeneficiaries = coverage.reduce((sum, row) => sum + row.beneficiaries, 0)

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
      <div>
        <p className="eyebrow mb-4">{dict.projects.mapTitle}</p>
        <h2 className="font-display text-headline text-content">{dict.projects.mapLead}</h2>

        <dl className="mt-10 grid grid-cols-2 gap-8">
          <div>
            <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
              {dict.nav.projects}
            </dt>
            <dd className="mt-2 font-display text-4xl text-content">
              {formatNumber(totalProjects, locale)}
            </dd>
          </div>
          <div>
            <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
              {dict.projects.beneficiaries}
            </dt>
            <dd className="mt-2 font-display text-4xl text-content">
              {formatNumber(totalBeneficiaries, locale)}
            </dd>
          </div>
        </dl>

        <SmartLink to="/projects" locale={locale} className="btn-outline mt-10">
          {dict.common.seeAllProjects}
          <Icon name="arrowRight" size={16} className="rtl:rotate-180" />
        </SmartLink>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {GOVERNORATES.map((governorate, index) => {
          const row = byKey.get(governorate.key)
          const projects = row?.projects ?? 0
          const intensity = projects / maxProjects

          return (
            <Reveal key={governorate.key} delay={index * 50} as="li">
              <SmartLink
                to={`/projects?governorate=${governorate.key}`}
                locale={locale}
                className={cn(
                  'group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-all duration-300',
                  projects > 0
                    ? 'border-line hover:-translate-y-0.5 hover:border-cedar-600 hover:shadow-soft'
                    : 'border-dashed border-line opacity-60',
                )}
              >
                {/* Fill depth tracks project density, so the eye reads the
                    concentration of work without needing to compare numbers. */}
                <span
                  className="absolute inset-x-0 bottom-0 transition-all duration-500 group-hover:opacity-90"
                  style={{
                    height: `${Math.max(6, intensity * 100)}%`,
                    background: `linear-gradient(to top, rgb(var(--cedar-600) / ${0.1 + intensity * 0.22}), transparent)`,
                  }}
                  aria-hidden
                />

                <span className="relative">
                  <span className="block font-display text-lg text-content">
                    {t(governorate.name, locale)}
                  </span>
                  <span className="mt-1 block text-sm text-content-subtle">
                    {projects > 0
                      ? `${formatNumber(projects, locale)} ${dict.nav.projects.toLowerCase()}`
                      : dict.projects.planned}
                  </span>
                </span>

                {row && row.beneficiaries > 0 ? (
                  <span className="relative mt-6 text-2xs font-semibold uppercase tracking-wider text-cedar-700 dark:text-cedar-300">
                    {formatNumber(row.beneficiaries, locale)} {dict.projects.beneficiaries.toLowerCase()}
                  </span>
                ) : null}
              </SmartLink>
            </Reveal>
          )
        })}
      </ul>
    </div>
  )
}
