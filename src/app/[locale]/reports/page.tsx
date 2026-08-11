import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ResourceCard } from '@/components/cards'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { RESOURCE_KIND_OPTIONS } from '@/lib/constants'
import { getResources } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, collectionPageJsonLd } from '@/lib/seo/structured-data'

export const revalidate = 900

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const dict = getDictionary(raw)

  return buildMetadata({
    title: dict.impact.reportsTitle,
    description: dict.impact.reportsLead,
    path: '/reports',
    locale: raw,
  })
}

export default async function ReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const resources = await getResources()

  const groups = RESOURCE_KIND_OPTIONS.map((kind) => ({
    key: kind.value,
    label: kind.label,
    items: resources.filter((resource) => resource.kind === kind.value),
  })).filter((group) => group.items.length > 0)

  return (
    <>
      <PageHero
        eyebrow={dict.nav.impact}
        title={dict.impact.reportsTitle}
        lead={dict.impact.reportsLead}
        locale={locale}
        breadcrumbs={[{ name: dict.impact.reportsTitle }]}
      />

      <JsonLd
        data={[
          collectionPageJsonLd({
            name: dict.impact.reportsTitle,
            description: dict.impact.reportsLead,
            path: '/reports',
            locale,
          }),
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.impact.reportsTitle, path: '/reports' },
            ],
            locale,
          ),
        ]}
      />

      <section className="container-page space-y-16 py-16 lg:py-24">
        {groups.length === 0 ? (
          <EmptyState icon="download" title={dict.impact.noReports} />
        ) : (
          groups.map((group) => (
            <div key={group.key}>
              <h2 className="font-display text-title text-content">{group.label}</h2>
              <div className="mt-8 grid gap-5 lg:grid-cols-2">
                {group.items.map((resource, index) => (
                  <Reveal key={resource.id} delay={(index % 2) * 80}>
                    <ResourceCard
                      locale={locale}
                      resource={{
                        slug: resource.slug,
                        title: t(resource.title, locale),
                        description: resource.description ? t(resource.description, locale) : null,
                        kind: resource.kind,
                        year: resource.year,
                        downloads: resource.downloads,
                        file: resource.file,
                        externalUrl: resource.externalUrl,
                        cover: resource.cover,
                      }}
                    />
                  </Reveal>
                ))}
              </div>
            </div>
          ))
        )}
      </section>
    </>
  )
}
