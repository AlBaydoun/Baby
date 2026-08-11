import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { NewsletterForm } from '@/components/forms/newsletter-form'
import { Icon } from '@/components/icons'
import { PageHero } from '@/components/sections/page-hero'
import { getDictionary } from '@/lib/i18n'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { buildMetadata } from '@/lib/seo/metadata'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const dict = getDictionary(raw)

  return buildMetadata({
    title: dict.newsletter.title,
    description: dict.home.newsletterLead,
    path: '/newsletter',
    locale: raw,
  })
}

const STATUS_MESSAGES: Record<string, Record<Locale, { title: string; body: string }>> = {
  confirmed: {
    en: { title: 'Subscription confirmed', body: 'You will receive our field notes at the start of each month.' },
    ar: { title: 'تم تأكيد الاشتراك', body: 'ستصلك رسالتنا الميدانية في مطلع كل شهر.' },
    fr: { title: 'Abonnement confirmé', body: 'Vous recevrez nos notes de terrain au début de chaque mois.' },
  },
  already: {
    en: { title: 'Already subscribed', body: 'This address is already on our list — nothing more to do.' },
    ar: { title: 'مشترك بالفعل', body: 'هذا العنوان مسجّل لدينا — لا حاجة لأي إجراء.' },
    fr: { title: 'Déjà abonné', body: 'Cette adresse figure déjà sur notre liste.' },
  },
  unsubscribed: {
    en: { title: 'Unsubscribed', body: 'You will not receive further emails from us. You can re-subscribe any time.' },
    ar: { title: 'تم إلغاء الاشتراك', body: 'لن تصلك رسائل أخرى منا. يمكنك إعادة الاشتراك في أي وقت.' },
    fr: { title: 'Désabonné', body: 'Vous ne recevrez plus nos courriels. Vous pouvez vous réabonner à tout moment.' },
  },
  invalid: {
    en: { title: 'That link is no longer valid', body: 'Confirmation links expire once used. Subscribe again below.' },
    ar: { title: 'هذا الرابط لم يعد صالحاً', body: 'تنتهي صلاحية روابط التأكيد بعد استخدامها. اشترك مجدداً أدناه.' },
    fr: { title: 'Ce lien n’est plus valide', body: 'Les liens de confirmation expirent après usage. Réabonnez-vous ci-dessous.' },
  },
}

/** Landing page for confirmation and unsubscribe links sent by email. */
export default async function NewsletterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()

  const locale = raw as Locale
  const dict = getDictionary(locale)
  const query = await searchParams

  const statusKey = Array.isArray(query.status) ? query.status[0] : query.status
  const status = statusKey ? STATUS_MESSAGES[statusKey]?.[locale] : undefined
  const isError = statusKey === 'invalid'

  return (
    <>
      <PageHero
        eyebrow={dict.nav.media}
        title={dict.newsletter.title}
        lead={dict.home.newsletterLead}
        locale={locale}
        align="center"
        breadcrumbs={[{ name: dict.newsletter.title }]}
      />

      <section className="container-page py-16 lg:py-24">
        <div className="mx-auto max-w-xl space-y-8">
          {status ? (
            <div
              role="status"
              className={`flex items-start gap-4 rounded-3xl border p-6 ${
                isError
                  ? 'border-ember-300 bg-ember-50 dark:border-ember-800 dark:bg-ember-900/20'
                  : 'border-cedar-300 bg-cedar-50 dark:border-cedar-700 dark:bg-cedar-900/30'
              }`}
            >
              <Icon
                name={isError ? 'alert' : 'check'}
                size={22}
                className={isError ? 'mt-0.5 shrink-0 text-ember-600' : 'mt-0.5 shrink-0 text-cedar-600'}
              />
              <div>
                <p className="font-display text-lg text-content">{status.title}</p>
                <p className="mt-1 leading-relaxed text-content-muted">{status.body}</p>
              </div>
            </div>
          ) : null}

          {statusKey !== 'confirmed' && statusKey !== 'already' ? (
            <div className="rounded-3xl border border-line bg-surface-raised p-8">
              <NewsletterForm locale={locale} />
            </div>
          ) : null}
        </div>
      </section>
    </>
  )
}
