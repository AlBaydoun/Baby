import Link from 'next/link'

import { Icon, SocialIcon } from '@/components/icons'
import { NewsletterForm } from '@/components/forms/newsletter-form'
import { getNavigation } from '@/lib/content/queries'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import { getSettings, readSetting, socialLinks } from '@/lib/settings'
import { href } from '@/lib/utils'

/**
 * Site footer.
 *
 * Doubles as the accountability panel: registration number, auditor and the
 * expenditure split are printed here on every page rather than buried on an
 * "about" screen, because those are the facts a first-time donor looks for.
 */
export async function SiteFooter({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale)

  const [programsNav, aboutNav, engageNav, legalNav, settings] = await Promise.all([
    getNavigation('FOOTER_PROGRAMS'),
    getNavigation('FOOTER_ABOUT'),
    getNavigation('FOOTER_ENGAGE'),
    getNavigation('LEGAL'),
    getSettings(),
  ])

  const siteName = t(readSetting(settings, 'site.name'), locale)
  const address = t(readSetting(settings, 'contact.address'), locale)
  const email = readSetting<string>(settings, 'contact.email', '')
  const phone = readSetting<string>(settings, 'contact.phone', '')
  const registration = readSetting<string>(settings, 'org.registrationNumber', '')
  const auditor = readSetting<string>(settings, 'org.auditor', '')
  const socials = socialLinks(settings)
  const year = new Date().getFullYear()

  const columns = [
    { title: dict.footer.ourWork, items: programsNav },
    { title: dict.footer.aboutUs, items: aboutNav },
    { title: dict.footer.engage, items: engageNav },
  ].filter((column) => column.items.length > 0)

  return (
    <footer className="relative mt-32 overflow-hidden bg-cedar-950 text-sand-200">
      <div className="grain absolute inset-0" aria-hidden />

      {/* Newsletter */}
      <div className="relative border-b border-white/10">
        <div className="container-page py-16 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-20">
            <div>
              <p className="text-2xs font-semibold uppercase tracking-[0.18em] text-ember-300">
                {dict.newsletter.title}
              </p>
              <h2 className="mt-4 font-display text-4xl leading-tight text-sand-50 md:text-5xl">
                {dict.home.newsletterTitle}
              </h2>
              <p className="mt-4 max-w-lg leading-relaxed text-sand-300">
                {dict.home.newsletterLead}
              </p>
            </div>
            <NewsletterForm locale={locale} variant="footer" />
          </div>
        </div>
      </div>

      {/* Links */}
      <div className="relative container-page py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Link href={href('/', locale)} className="inline-flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sand-50 text-cedar-950">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
                  <path d="M12 2.5 8.4 8h2L7.2 13h2.6L6 18.5h5.1V22h1.8v-3.5H18L14.2 13h2.6L13.6 8h2L12 2.5Z" />
                </svg>
              </span>
              <span className="font-display text-xl font-semibold text-sand-50">{siteName}</span>
            </Link>

            <p className="mt-6 max-w-sm leading-relaxed text-sand-300">{dict.footer.aboutBlurb}</p>

            <address className="mt-8 space-y-3 not-italic text-sm text-sand-300">
              {address ? (
                <span className="flex items-start gap-3">
                  <Icon name="pin" size={17} className="mt-0.5 shrink-0 text-ember-300" />
                  <span className="whitespace-pre-line">{address}</span>
                </span>
              ) : null}
              {phone ? (
                <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-center gap-3 hover:text-sand-50">
                  <Icon name="phone" size={17} className="shrink-0 text-ember-300" />
                  <span dir="ltr">{phone}</span>
                </a>
              ) : null}
              {email ? (
                <a href={`mailto:${email}`} className="flex items-center gap-3 hover:text-sand-50">
                  <Icon name="mail" size={17} className="shrink-0 text-ember-300" />
                  {email}
                </a>
              ) : null}
            </address>

            {socials.length > 0 ? (
              <div className="mt-8">
                <p className="mb-3 text-2xs font-semibold uppercase tracking-[0.18em] text-sand-400">
                  {dict.footer.followUs}
                </p>
                <ul className="flex gap-2">
                  {socials.map((social) => (
                    <li key={social.key}>
                      <a
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={social.label}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-sand-200 transition-all hover:-translate-y-0.5 hover:border-ember-400 hover:bg-ember-500 hover:text-white"
                      >
                        <SocialIcon platform={social.key} />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <nav aria-label={dict.a11y.footerNavigation}>
            <div className="grid gap-10 sm:grid-cols-3">
              {columns.length > 0 ? (
                columns.map((column) => (
                  <div key={column.title}>
                    <h3 className="mb-5 text-2xs font-semibold uppercase tracking-[0.18em] text-sand-400">
                      {column.title}
                    </h3>
                    <ul className="space-y-3">
                      {column.items.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={href(item.href, locale)}
                            className="text-sm text-sand-200 transition-colors hover:text-ember-300"
                          >
                            {t(item.label, locale)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              ) : (
                <FallbackFooterLinks locale={locale} />
              )}
            </div>

            {/* Accountability block */}
            <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <h3 className="mb-4 text-2xs font-semibold uppercase tracking-[0.18em] text-sand-400">
                {dict.about.governanceTitle}
              </h3>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                {registration ? (
                  <div>
                    <dt className="text-sand-400">{dict.footer.registrationNumber}</dt>
                    <dd className="mt-1 font-medium text-sand-100" dir="ltr">{registration}</dd>
                  </div>
                ) : null}
                {auditor ? (
                  <div>
                    <dt className="text-sand-400">{dict.about.auditLabel}</dt>
                    <dd className="mt-1 font-medium text-sand-100">{auditor}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </nav>
        </div>
      </div>

      {/* Legal strip */}
      <div className="relative border-t border-white/10">
        <div className="container-page flex flex-col gap-4 py-6 text-sm text-sand-400 md:flex-row md:items-center md:justify-between">
          <p>
            {t(readSetting(settings, 'legal.copyright'), locale)} {year}. {dict.footer.rights}
          </p>

          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {legalNav.length > 0
              ? legalNav.map((item) => (
                  <li key={item.id}>
                    <Link href={href(item.href, locale)} className="hover:text-sand-100">
                      {t(item.label, locale)}
                    </Link>
                  </li>
                ))
              : (
                  [
                    { label: dict.footer.privacy, path: '/privacy-policy' },
                    { label: dict.footer.terms, path: '/terms-of-use' },
                    { label: dict.footer.safeguarding, path: '/safeguarding-policy' },
                  ] as const
                ).map((item) => (
                  <li key={item.path}>
                    <Link href={href(item.path, locale)} className="hover:text-sand-100">
                      {item.label}
                    </Link>
                  </li>
                ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}

/** Used before any footer navigation has been configured in the admin. */
function FallbackFooterLinks({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale)

  const groups = [
    {
      title: dict.footer.ourWork,
      links: [
        { label: dict.nav.allPrograms, path: '/programs' },
        { label: dict.nav.projects, path: '/projects' },
        { label: dict.nav.impact, path: '/impact' },
        { label: dict.nav.reports, path: '/reports' },
      ],
    },
    {
      title: dict.footer.aboutUs,
      links: [
        { label: dict.nav.whoWeAre, path: '/about' },
        { label: dict.nav.team, path: '/about/team' },
        { label: dict.nav.governance, path: '/about/governance' },
        { label: dict.nav.partners, path: '/about/partners' },
      ],
    },
    {
      title: dict.footer.engage,
      links: [
        { label: dict.nav.donate, path: '/donate' },
        { label: dict.nav.volunteer, path: '/get-involved/volunteer' },
        { label: dict.nav.careers, path: '/get-involved/careers' },
        { label: dict.nav.contact, path: '/contact' },
      ],
    },
  ]

  return (
    <>
      {groups.map((group) => (
        <div key={group.title}>
          <h3 className="mb-5 text-2xs font-semibold uppercase tracking-[0.18em] text-sand-400">
            {group.title}
          </h3>
          <ul className="space-y-3">
            {group.links.map((link) => (
              <li key={link.path}>
                <Link
                  href={href(link.path, locale)}
                  className="text-sm text-sand-200 transition-colors hover:text-ember-300"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}
