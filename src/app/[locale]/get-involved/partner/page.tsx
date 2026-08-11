import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContactForm } from '@/components/forms/contact-form'
import { Icon, type IconName } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { JsonLd, SmartLink } from '@/components/ui/primitives'
import { Reveal } from '@/components/ui/reveal'
import { PartnerMarquee } from '@/components/sections/partner-marquee'
import { getPartners } from '@/lib/content/queries'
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
    title: dict.getInvolved.partnerTitle,
    description: dict.about.partnersLead,
    path: '/get-involved/partner',
    locale: raw,
  })
}

const MODELS: Array<{
  icon: IconName
  title: Record<Locale, string>
  body: Record<Locale, string>
}> = [
  {
    icon: 'gift',
    title: {
      en: 'Institutional funding',
      ar: 'التمويل المؤسسي',
      fr: 'Financement institutionnel',
    },
    body: {
      en: 'Multi-year grants for a programme or a governorate, with quarterly narrative and financial reporting to your template.',
      ar: 'منح متعددة السنوات لبرنامج أو محافظة، مع تقارير سردية ومالية فصلية وفق نموذجكم.',
      fr: 'Subventions pluriannuelles pour un programme ou un gouvernorat, avec rapports narratifs et financiers trimestriels selon votre modèle.',
    },
  },
  {
    icon: 'handshake',
    title: {
      en: 'Implementing partnership',
      ar: 'شراكة تنفيذية',
      fr: 'Partenariat de mise en œuvre',
    },
    body: {
      en: 'You bring the mandate and the funding, we bring the field teams, warehouses and community access.',
      ar: 'أنتم تقدّمون التفويض والتمويل، ونحن نقدّم الفرق الميدانية والمستودعات والوصول إلى المجتمعات.',
      fr: 'Vous apportez le mandat et le financement, nous apportons les équipes de terrain, les entrepôts et l’accès communautaire.',
    },
  },
  {
    icon: 'briefcase',
    title: {
      en: 'Corporate support',
      ar: 'دعم الشركات',
      fr: 'Soutien des entreprises',
    },
    body: {
      en: 'In-kind goods, matched giving, employee volunteering days and pro-bono professional services.',
      ar: 'مساهمات عينية، ومطابقة تبرعات الموظفين، وأيام تطوع، وخدمات مهنية مجانية.',
      fr: 'Dons en nature, abondement des dons des salariés, journées de bénévolat et services professionnels pro bono.',
    },
  },
  {
    icon: 'education',
    title: {
      en: 'Academic collaboration',
      ar: 'تعاون أكاديمي',
      fr: 'Collaboration académique',
    },
    body: {
      en: 'Joint needs assessments, evaluation design and student placements with Lebanese universities.',
      ar: 'تقييمات احتياجات مشتركة وتصميم التقييم وتدريب الطلاب بالتعاون مع الجامعات اللبنانية.',
      fr: 'Évaluations conjointes des besoins, conception d’évaluations et stages étudiants avec les universités libanaises.',
    },
  },
]

export default async function PartnerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const partners = await getPartners()

  return (
    <>
      <PageHero
        eyebrow={dict.nav.getInvolved}
        title={dict.getInvolved.partnerTitle}
        lead={dict.about.partnersLead}
        locale={locale}
        breadcrumbs={[
          { name: dict.getInvolved.title, path: '/get-involved' },
          { name: dict.nav.partnerWithUs },
        ]}
      />

      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: dict.common.home, path: '/' },
            { name: dict.getInvolved.title, path: '/get-involved' },
            { name: dict.nav.partnerWithUs, path: '/get-involved/partner' },
          ],
          locale,
        )}
      />

      <section className="container-page py-16 lg:py-24">
        <div className="grid gap-6 md:grid-cols-2">
          {MODELS.map((model, index) => (
            <Reveal key={model.title.en} delay={(index % 2) * 90}>
              <div className="flex h-full gap-5 rounded-3xl border border-line p-8">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cedar-50 text-cedar-800 dark:bg-cedar-900/50 dark:text-cedar-200">
                  <Icon name={model.icon} size={22} />
                </span>
                <div>
                  <h2 className="font-display text-xl text-content">{model.title[locale]}</h2>
                  <p className="mt-3 leading-relaxed text-content-muted">{model.body[locale]}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {partners.length > 0 ? (
        <section className="border-y border-line bg-surface-sunken py-16">
          <div className="container-page">
            <p className="mb-10 text-center text-2xs font-semibold uppercase tracking-[0.18em] text-content-subtle">
              {dict.home.partnersTitle}
            </p>
            <PartnerMarquee
              locale={locale}
              partners={partners.map((partner) => ({
                id: partner.id,
                name: partner.name,
                url: partner.url,
                logo: partner.logo,
              }))}
            />
            <div className="mt-10 text-center">
              <SmartLink to="/about/partners" locale={locale} className="btn-outline btn-sm">
                {dict.about.partnersTitle}
              </SmartLink>
            </div>
          </div>
        </section>
      ) : null}

      <section className="container-page py-16 lg:py-24">
        <div className="mx-auto max-w-3xl rounded-3xl border border-line bg-surface-raised p-8 lg:p-12">
          <h2 className="font-display text-title text-content">{dict.contact.formTitle}</h2>
          <p className="mt-3 text-content-muted">
            {locale === 'ar'
              ? 'اكتب لنا بما تودّون دعمه، وسيتواصل معكم فريق الشراكات خلال يومَي عمل.'
              : locale === 'fr'
                ? 'Décrivez ce que vous souhaitez soutenir ; notre équipe partenariats vous répond sous deux jours ouvrés.'
                : 'Tell us what you would like to support and our partnerships team will reply within two working days.'}
          </p>
          <div className="mt-10">
            <ContactForm locale={locale} />
          </div>
        </div>
      </section>
    </>
  )
}
