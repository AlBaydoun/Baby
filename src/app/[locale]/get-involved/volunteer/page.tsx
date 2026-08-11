import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { VolunteerForm } from '@/components/forms/volunteer-form'
import { Icon } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { JsonLd } from '@/components/ui/primitives'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { buildMetadata } from '@/lib/seo/metadata'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'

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
    title: dict.volunteer.title,
    description: dict.volunteer.lead,
    path: '/get-involved/volunteer',
    locale: raw,
  })
}

const EXPECTATIONS: Record<Locale, string[]> = {
  en: [
    'A commitment of at least four hours a week for three months.',
    'Attendance at a half-day induction covering safeguarding and data protection.',
    'Signing our code of conduct — the same one every staff member signs.',
    'Working under a field coordinator, never independently in a community.',
  ],
  ar: [
    'التزام لا يقل عن أربع ساعات أسبوعياً لمدة ثلاثة أشهر.',
    'حضور جلسة تعريفية لنصف يوم تشمل الحماية وحماية البيانات.',
    'توقيع مدونة السلوك — ذاتها التي يوقّعها كل موظف لدينا.',
    'العمل تحت إشراف منسّق ميداني، لا بشكل منفرد داخل المجتمعات.',
  ],
  fr: [
    'Un engagement d’au moins quatre heures par semaine pendant trois mois.',
    'La participation à une demi-journée d’intégration sur la sauvegarde et la protection des données.',
    'La signature de notre code de conduite — celui que signe chaque salarié.',
    'Le travail sous la responsabilité d’un coordinateur de terrain, jamais seul en communauté.',
  ],
}

export default async function VolunteerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)

  return (
    <>
      <PageHero
        eyebrow={dict.nav.getInvolved}
        title={dict.volunteer.title}
        lead={dict.volunteer.lead}
        locale={locale}
        breadcrumbs={[
          { name: dict.getInvolved.title, path: '/get-involved' },
          { name: dict.nav.volunteer },
        ]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.getInvolved.title, path: '/get-involved' },
            { name: dict.nav.volunteer, path: '/get-involved/volunteer' },
          ],
          locale,
        )}
      />

      <section className="container-page py-16 lg:py-24">
        <div className="grid gap-16 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
          <div className="rounded-3xl border border-line bg-surface-raised p-8 lg:p-12">
            <h2 className="font-display text-title text-content">{dict.volunteer.formTitle}</h2>
            <p className="mt-3 text-content-muted">{dict.volunteer.formLead}</p>
            <div className="mt-10">
              <VolunteerForm locale={locale} />
            </div>
          </div>

          <aside className="space-y-8">
            <div className="rounded-3xl border border-line bg-surface-sunken p-8">
              <h2 className="font-display text-xl text-content">
                {dict.volunteer.requirementsTitle}
              </h2>
              <ul className="mt-6 space-y-4">
                {EXPECTATIONS[locale].map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-relaxed text-content-muted">
                    <Icon name="check" size={17} className="mt-0.5 shrink-0 text-cedar-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl bg-cedar-950 p-8 text-sand-100">
              <Icon name="quote" size={26} className="text-ember-300" />
              <p className="mt-4 font-display text-lg leading-relaxed">
                {locale === 'ar'
                  ? 'المتطوعون ليسوا أيدي عاملة مجانية. هم أول من يعرف ما تحتاجه أحياؤهم، وآخر من يغادر حين ينتهي التمويل.'
                  : locale === 'fr'
                    ? "Les bénévoles ne sont pas de la main-d'œuvre gratuite. Ils savent avant tout le monde ce dont leur quartier a besoin, et restent quand le financement s'arrête."
                    : 'Volunteers are not free labour. They are the first to know what their neighbourhood needs, and the last to leave when the funding stops.'}
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  )
}
