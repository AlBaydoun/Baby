import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { TeamCard } from '@/components/cards'
import { PageHero } from '@/components/sections/page-hero'
import { EmptyState, JsonLd } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { DEPARTMENT_OPTIONS } from '@/lib/constants'
import { getTeamMembers } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd, personJsonLd } from '@/lib/seo/structured-data'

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
    title: dict.about.teamTitle,
    description: dict.about.teamLead,
    path: '/about/team',
    locale: raw,
  })
}

export default async function TeamPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const members = await getTeamMembers()

  // Grouped by department, in the order the constants declare — board first,
  // then leadership, then the rest.
  const groups = DEPARTMENT_OPTIONS.map((department) => ({
    key: department.value,
    label: department.label,
    members: members.filter((member) => member.department === department.value),
  })).filter((group) => group.members.length > 0)

  return (
    <>
      <PageHero
        eyebrow={dict.nav.about}
        title={dict.about.teamTitle}
        lead={dict.about.teamLead}
        locale={locale}
        breadcrumbs={[{ name: dict.about.title, path: '/about' }, { name: dict.about.teamTitle }]}
      />

      <JsonLd
        data={[
          breadcrumbJsonLd(
            [
              { name: dict.common.home, path: '/' },
              { name: dict.about.title, path: '/about' },
              { name: dict.about.teamTitle, path: '/about/team' },
            ],
            locale,
          ),
          ...members.slice(0, 20).map((member) =>
            personJsonLd({
              name: t(member.name, locale),
              jobTitle: t(member.role, locale),
              description: member.bio ? t(member.bio, locale) : undefined,
              image: member.photo?.url,
              email: member.email,
              sameAs: member.linkedin ? [member.linkedin] : undefined,
            }),
          ),
        ]}
      />

      <section className="container-page space-y-20 py-16 lg:space-y-28 lg:py-24">
        {groups.length === 0 ? (
          <EmptyState icon="users" title={dict.common.noResults} />
        ) : (
          groups.map((group) => (
            <div key={group.key}>
              <h2 className="font-display text-title text-content">{group.label}</h2>
              <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                {group.members.map((member, index) => (
                  <Reveal key={member.id} delay={(index % 4) * 80}>
                    <TeamCard
                      locale={locale}
                      member={{
                        slug: member.slug,
                        name: t(member.name, locale),
                        role: t(member.role, locale),
                        bio: member.bio ? t(member.bio, locale) : null,
                        email: member.email,
                        linkedin: member.linkedin,
                        photo: member.photo,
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
