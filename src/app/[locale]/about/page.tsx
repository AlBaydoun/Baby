import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Icon, type IconName } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { StatTiles, toMetricProps } from '@/components/sections/stat-tiles'
import { ArrowLink, JsonLd, SectionHeader, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { getImpactMetrics, getMilestones, getTeamMembers } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'
import { getSettings, readSetting } from '@/lib/settings'
import { formatNumber } from '@/lib/utils'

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
    title: dict.about.title,
    description: dict.about.lead,
    path: '/about',
    locale: raw,
  })
}

/**
 * Values shown on the about page. These are editorial constants rather than
 * CMS content: they are the organisation's charter, and changing one should be
 * a deliberate code change that goes through review.
 */
const VALUES: Array<{ icon: IconName; en: string; ar: string; fr: string; body: Record<Locale, string> }> = [
  {
    icon: 'shield',
    en: 'Impartiality',
    ar: 'الحياد',
    fr: 'Impartialité',
    body: {
      en: 'We allocate aid by assessed need alone — never by sect, nationality, politics or family name.',
      ar: 'نوزّع المساعدة وفق الحاجة المقيَّمة وحدها — لا وفق الطائفة أو الجنسية أو السياسة أو اسم العائلة.',
      fr: "L'aide est allouée selon le seul besoin évalué — jamais selon la confession, la nationalité, la politique ou le nom de famille.",
    },
  },
  {
    icon: 'eye',
    en: 'Transparency',
    ar: 'الشفافية',
    fr: 'Transparence',
    body: {
      en: 'Every budget, every donor and every audited account is published in full. Ask us anything.',
      ar: 'تُنشر كل ميزانية وكل جهة مانحة وكل حساب مدقق بالكامل. اسألونا عن أي شيء.',
      fr: 'Chaque budget, chaque bailleur et chaque compte audité est publié intégralement. Posez-nous vos questions.',
    },
  },
  {
    icon: 'users',
    en: 'Community first',
    ar: 'المجتمع أولاً',
    fr: 'La communauté d’abord',
    body: {
      en: 'Programmes are designed with the people they serve and delivered by teams from the same streets.',
      ar: 'تُصمَّم البرامج مع الناس الذين تخدمهم وينفّذها فريق من الأحياء نفسها.',
      fr: 'Les programmes sont conçus avec les personnes concernées et mis en œuvre par des équipes du même quartier.',
    },
  },
  {
    icon: 'protection',
    en: 'Safeguarding',
    ar: 'الحماية',
    fr: 'Sauvegarde',
    body: {
      en: 'A zero-tolerance policy on exploitation and abuse, with a reporting line open to anyone, at any hour.',
      ar: 'سياسة عدم تسامح مطلق مع الاستغلال والإساءة، مع خط إبلاغ مفتوح للجميع في أي ساعة.',
      fr: 'Tolérance zéro pour l’exploitation et les abus, avec une ligne de signalement ouverte à tous, à toute heure.',
    },
  },
]

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  const [metrics, team, milestones, settings] = await Promise.all([
    getImpactMetrics('HEADLINE'),
    getTeamMembers(),
    getMilestones(),
    getSettings(),
  ])

  const leadership = team.filter((member) => member.department === 'LEADERSHIP').slice(0, 4)
  const founded = readSetting<number>(settings, 'org.founded', 2011)

  return (
    <>
      <PageHero
        eyebrow={dict.nav.about}
        title={dict.about.title}
        lead={dict.about.lead}
        locale={locale}
        breadcrumbs={[{ name: dict.about.title }]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.about.title, path: '/about' },
          ],
          locale,
        )}
      />

      {/* Mission & vision */}
      <section className="container-page py-20 lg:py-28">
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <p className="eyebrow">{dict.about.missionTitle}</p>
            <p className="mt-6 font-display text-3xl leading-snug text-content md:text-4xl">
              {dict.home.missionTitle}
            </p>
            <p className="mt-6 leading-relaxed text-content-muted">{dict.home.missionBody}</p>
          </Reveal>

          <Reveal delay={120}>
            <p className="eyebrow">{dict.about.visionTitle}</p>
            <p className="mt-6 font-display text-3xl leading-snug text-content md:text-4xl">
              {locale === 'ar'
                ? 'لبنان لا تُترك فيه عائلة تواجه الأزمة وحدها.'
                : locale === 'fr'
                  ? 'Un Liban où aucune famille n’affronte seule la crise.'
                  : 'A Lebanon where no family faces a crisis alone.'}
            </p>
            <p className="mt-6 leading-relaxed text-content-muted">
              {locale === 'ar'
                ? 'نعمل من أجل يوم لا تعود فيه الحاجة إلى منظمة مثلنا قائمة — ومن أجل ذلك نبني قدرات محلية بدل أن نستبدلها، ونسلّم البرامج إلى المجتمعات كلما استطاعت أن تديرها.'
                : locale === 'fr'
                  ? "Nous travaillons pour le jour où une organisation comme la nôtre ne sera plus nécessaire : en renforçant les capacités locales plutôt qu'en les remplaçant, et en transférant les programmes aux communautés dès qu'elles peuvent les porter."
                  : 'We work toward the day an organisation like ours is no longer needed — building local capacity rather than replacing it, and handing programmes to communities as soon as they can carry them.'}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Facts */}
      <section className="border-y border-line bg-surface-sunken py-16">
        <div className="container-page">
          <dl className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: dict.about.foundedLabel, value: String(founded) },
              {
                label: dict.about.registrationLabel,
                value: readSetting<string>(settings, 'org.registrationNumber', ''),
              },
              {
                label: dict.about.headquartersLabel,
                // The second line of the address is the town.
                value: t(readSetting(settings, 'contact.address'), locale).split('\n')[1] ?? '',
              },
              {
                label: dict.about.staffCountLabel,
                value: team.length > 0 ? `${formatNumber(team.length, locale)}+` : '',
              },
              // Any fact the settings do not carry is dropped rather than
              // rendered as a dash under its own heading.
            ]
              .filter((fact) => fact.value.trim().length > 0)
              .map((fact) => (
                <div key={fact.label}>
                  <dt className="text-2xs font-semibold uppercase tracking-widest text-content-subtle">
                    {fact.label}
                  </dt>
                  <dd className="mt-2 font-display text-2xl text-content" dir="auto">
                    {fact.value}
                  </dd>
                </div>
              ))}
          </dl>
        </div>
      </section>

      {/* Values */}
      <section className="container-page py-20 lg:py-28">
        <SectionHeader eyebrow={dict.about.valuesTitle} title={dict.about.approachTitle} />

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {VALUES.map((value, index) => (
            <Reveal key={value.en} delay={(index % 2) * 100}>
              <div className="flex h-full gap-5 rounded-3xl border border-line p-8">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cedar-50 text-cedar-800 dark:bg-cedar-900/50 dark:text-cedar-200">
                  <Icon name={value.icon} size={22} />
                </span>
                <div>
                  <h3 className="font-display text-xl text-content">
                    {locale === 'ar' ? value.ar : locale === 'fr' ? value.fr : value.en}
                  </h3>
                  <p className="mt-3 leading-relaxed text-content-muted">{value.body[locale]}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Metrics */}
      {metrics.length > 0 ? (
        <section className="container-page pb-20 lg:pb-28">
          <StatTiles metrics={toMetricProps(metrics, locale)} locale={locale} />
        </section>
      ) : null}

      {/* Story preview */}
      {milestones.length > 0 ? (
        <section className="border-y border-line bg-surface-sunken py-20 lg:py-28">
          <div className="container-page">
            <SectionHeader
              eyebrow={dict.about.historyTitle}
              title={dict.about.historyLead}
              action={<ArrowLink to="/about/story" locale={locale}>{dict.about.historyTitle}</ArrowLink>}
            />

            <ol className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {milestones.slice(0, 4).map((milestone, index) => (
                <Reveal key={milestone.id} delay={index * 90} as="li">
                  <div className="h-full border-t-2 border-ember-500 pt-6">
                    <p className="font-display text-4xl text-content">{milestone.year}</p>
                    <h3 className="mt-3 font-semibold text-content">{t(milestone.title, locale)}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-content-muted">
                      {t(milestone.description, locale)}
                    </p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {/* Team preview */}
      {leadership.length > 0 ? (
        <section className="container-page py-20 lg:py-28">
          <SectionHeader
            eyebrow={dict.about.teamTitle}
            title={dict.about.staffTitle}
            lead={dict.about.teamLead}
            action={
              <SmartLink to="/about/team" locale={locale} className="btn-outline">
                {dict.about.teamTitle}
              </SmartLink>
            }
          />

          <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {leadership.map((member, index) => (
              <Reveal key={member.id} delay={index * 80}>
                <div>
                  <p className="font-display text-lg text-content">{t(member.name, locale)}</p>
                  <p className="mt-1 text-sm text-ember-600 dark:text-ember-400">
                    {t(member.role, locale)}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}
    </>
  )
}
