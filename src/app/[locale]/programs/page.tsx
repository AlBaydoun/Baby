import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ProgramCard } from '@/components/cards'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getPrograms } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, collectionPageJsonLd, itemListJsonLd } from '@/lib/seo/structured-data'

export const revalidate = 600

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const dict = getDictionary(raw)

  return buildMetadata({
    title: dict.programs.title,
    description: dict.programs.lead,
    path: '/programs',
    locale: raw,
  })
}

export default async function ProgramsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const programs = await getPrograms()

  return (
    <>
      <PageHero
        eyebrow={dict.nav.programs}
        title={dict.programs.title}
        lead={dict.programs.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.programs.title }]}
      />

      <JsonLd
        data={[
          collectionPageJsonLd({
            name: dict.programs.title,
            description: dict.programs.lead,
            path: '/programs',
            locale,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.programs.title, path: '/programs' },
            ],
            locale,
          ),
          itemListJsonLd({
            name: dict.programs.title,
            path: '/programs',
            locale,
            items: programs.map((program) => ({
              name: t(program.title, locale),
              path: `/programs/${program.slug}`,
            })),
          }),
        ]}
      />

      <section className="container-page py-20 lg:py-28">
        {programs.length === 0 ? (
          <EmptyState icon="layers" title={dict.programs.noPrograms} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {programs.map((program, index) => (
              <Reveal key={program.id} delay={(index % 3) * 100}>
                <ProgramCard
                  locale={locale}
                  index={index}
                  program={{
                    slug: program.slug,
                    title: t(program.title, locale),
                    tagline: t(program.tagline, locale),
                    summary: t(program.summary, locale),
                    icon: program.icon,
                    color: program.color,
                    cover: program.cover,
                    projectCount: program._count.projects,
                  }}
                />
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
