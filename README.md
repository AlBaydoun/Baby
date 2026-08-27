# Human's Duty Association — website & content platform

The public website and content management system for **Human's Duty Association**
(جمعية واجب الإنسان), a Lebanese NGO in the Bint Jbeil region working in
education, youth development and community awareness. Its centre on Saf Al Hawa
street was destroyed in November 2024; the photographs of it, before and after,
are part of what this site exists to keep.

Everything the public site shows is editable from the admin — programmes,
projects, the newsroom, events, the gallery, staff, partners, publications,
vacancies, navigation, and the organisation's own contact and governance
details. There is no hard-coded content to redeploy when something changes.

---

## Contents

- [Quick start](#quick-start)
- [What is in the box](#what-is-in-the-box)
- [Architecture](#architecture)
- [The admin](#the-admin)
- [Adding a new content type](#adding-a-new-content-type)
- [Internationalisation](#internationalisation)
- [SEO](#seo)
- [Security](#security)
- [API reference](#api-reference)
- [Deployment](#deployment)
- [Project layout](#project-layout)

---

## Quick start

Requires Node 20 or newer.

```bash
npm install
cp .env.example .env          # then edit AUTH_SECRET at minimum
npm run setup                 # generate client, create the database, seed it
npm run dev
```

Open <http://localhost:3000>. The admin is at
<http://localhost:3000/admin/login>.

`npm run setup` also runs `npm run db:import-archive`, which pushes the
photographs in `content/archive/` through the same pipeline an editor's upload
goes through and builds the four gallery albums, the three before/after
comparisons and the two videos out of them. It is keyed on the SHA-256 of each
file, so re-running it reuses what it already produced rather than filling
`public/uploads` with copies.

The seed creates an owner account from `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD` (defaults `admin@humansduty.com` / `ChangeMe!2024`). It is
flagged **must change password**, so the first sign-in sends you straight to the
account screen to set your own.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (runs `prisma generate` first) |
| `npm run start` | Serve the production build |
| `npm run typecheck` | TypeScript, no emit |
| `npm run db:push` | Apply the schema to the database |
| `npm run db:seed` | Seed content (idempotent — safe to re-run) |
| `npm run db:import-archive` | Import the Bint Jbeil photographs, albums, comparisons and videos |
| `npm run db:reset` | Drop, recreate, re-seed and re-import |
| `npm run db:studio` | Prisma Studio |

---

## What is in the box

**Public site** — 30+ routes in three languages:

- Home, about, our story (timeline), our people, governance & accountability,
  partners & donors
- Programmes (index + detail), projects (filterable by programme, governorate
  and phase, + detail), coverage map
- Impact figures, reports & publications
- Newsroom (news, impact stories, analysis, press releases), events with
  registration, photo gallery with a keyboard-operable lightbox
- Get involved: volunteer application, careers with job applications, partner
  enquiries, donations
- Contact with a map, FAQ, site search, newsletter opt-in
- CMS-driven pages for policies and anything else, with a redirect table so
  renaming a page never breaks an existing link

**Admin** — a config-driven CMS covering 20+ models:

- Dashboard ordered by what needs a decision
- Generic list/create/edit screens with search, filters, sorting and pagination
- Media library with drag-and-drop upload, automatic WebP variants, blur
  placeholders and per-language alt text
- Inbox, volunteer applications, job applications, event registrations,
  donations, newsletter subscribers
- Settings, navigation builder, announcement bar, redirects
- Full activity log of every change, with diffs

---

## Architecture

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, React 19, server components) |
| Language | TypeScript, strict |
| Database | Prisma 6 — SQLite by default, PostgreSQL-ready |
| Styling | Tailwind CSS 3 with a token-based design system |
| Auth | Database-backed opaque sessions, bcrypt, CSRF double-submit |
| Validation | Zod, at every API boundary |
| Images | sharp — WebP variants + blur placeholders on upload |

Three decisions shape most of the code:

**Portable columns.** Translatable text is stored as a JSON object keyed by
locale (`{"en":…,"ar":…,"fr":…}`) in a `String` column, and list values as JSON
arrays in the same way. Prisma enums and `Json` columns are unavailable on
SQLite, so the schema avoids both and runs unchanged on SQLite, MySQL and
PostgreSQL. Read localized values through `t()` in
`src/lib/i18n/localized.ts` — never parse them inline.

**One registry drives the admin.** `src/lib/admin/resources.ts` describes every
managed model: its fields, how each is edited, the list columns, the filters,
which permission domain it belongs to and which cache tags it invalidates. The
generic screens and the generic REST handlers both read it, so the UI and the
API cannot drift apart.

**Cache by tag, invalidate on write.** Public reads go through
`src/lib/content/queries.ts`, wrapped in Next's data cache under named tags.
Admin mutations call `revalidateContent()` for the tags they touched, so the
site is served statically but updates the moment an editor saves.

---

## The admin

### Roles

| Role | Can do |
| --- | --- |
| `OWNER` | Everything, including managing other owners |
| `ADMIN` | All content, submissions, donations, settings, users below owner |
| `EDITOR` | All content and media; publishes; no user or settings changes |
| `AUTHOR` | Writes and edits **their own** content; cannot publish |
| `MODERATOR` | Inbox, applications, registrations, subscribers, donations |
| `VIEWER` | Read-only |

Permissions are `domain:action` pairs with wildcard support, declared in
`src/lib/auth/rbac.ts`. Every admin API route passes through
`requirePermission()`, which checks authentication, same-origin, the CSRF token
and the permission in that order.

Author restrictions are enforced server-side, not just hidden in the UI: an
author's list queries are scoped to their own records, and a `PUBLISHED` status
in their payload is rewritten to `REVIEW`.

### Media

Uploads land in `public/uploads/<year>/<month>/`. Raster images are re-encoded
to WebP at three widths plus a 16px inline blur placeholder; EXIF orientation is
applied and then stripped. Uploads are checked against an allow-list on **both**
declared MIME type and file extension. Deleting a file that is still referenced
returns a 409 naming how many places use it, and can be overridden with
`?force=true`.

To move to object storage, replace the `persist` step in
`src/lib/media/upload.ts` — nothing else touches the filesystem.

---

## Adding a new content type

1. Add the model to `prisma/schema.prisma` (localized text as `String`, holding
   JSON; status columns as `String`).
2. Run `npm run db:push`.
3. Add an entry to `RESOURCES` in `src/lib/admin/resources.ts`.

That is the whole process. The admin list, create and edit screens, the REST
endpoints, validation, auditing, revisions and cache invalidation all follow
from the registry entry.

---

## Internationalisation

English, Arabic and French, at `/en`, `/ar` and `/fr`. Arabic renders
right-to-left with its own typeface and looser line height; layout uses CSS
logical properties, so there is no mirrored stylesheet to maintain.

- Interface strings live in `src/lib/i18n/dictionaries/`. The Arabic and French
  files are typed against the English one, so adding a key fails the build until
  every language supplies a translation.
- Content strings live in the database as localized JSON and are edited per
  language in the admin, with a tab strip and a filled/empty indicator per
  locale.
- `hreflang` alternates are emitted only for locales that genuinely have a
  translation — advertising a fallback as a translation is a self-inflicted
  duplicate-content problem.

---

## SEO

- Per-page `generateMetadata` with canonical URLs, `hreflang` alternates and
  `x-default`, Open Graph and Twitter cards
- JSON-LD throughout: `NGO`/`Organization` and `WebSite` (with `SearchAction`)
  on every page, plus `Article`/`NewsArticle`, `Event`, `JobPosting`, `FAQPage`,
  `BreadcrumbList`, `Person`, `ItemList`, `CollectionPage` and `DonateAction`
  where they apply. Articles, events and jobs reference the organisation by
  `@id` rather than restating it.
- Multilingual `sitemap.xml` with per-URL alternates, `robots.txt`, and an RSS
  feed per language at `/rss.xml?locale=ar`
- Generated Open Graph image at `/opengraph-image`
- Set `NEXT_PUBLIC_ALLOW_INDEXING=false` on staging: it emits a site-wide
  `noindex` and a blanket `Disallow: /`
- Filter states are real URLs, so a filtered project list is shareable and
  crawlable; search results are deliberately `noindex`

---

## Security

- **Sessions** are opaque random tokens; only their SHA-256 digest is stored, so
  a database leak does not hand over live sessions. Revocation is a row update.
- **Passwords** are bcrypt (cost 12) with a published strength policy shared
  between client and server. A failed login for an unknown address performs a
  throwaway comparison so response timing does not reveal which addresses exist.
- **Lockout** after 6 failed attempts for 15 minutes, with rate limits applied
  per IP *and* per account.
- **CSRF**: double-submit token plus an `Origin` check on every mutation.
- **Rate limiting**: two-tier — in-process for burst absorption, database-backed
  so limits survive restarts and hold across instances.
- **Spam**: honeypot field plus a form-render timestamp; submissions that arrive
  impossibly fast are accepted-and-discarded rather than rejected, so nothing is
  taught to whoever wrote the bot.
- **Headers**: CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`, `X-Frame-Options` (see `next.config.mjs`).
- **Audit log** for every mutation with redacted diffs, plus revision snapshots
  for the models that carry them.
- Password hashes never leave the API, even for administrators.

---

## API reference

All responses share one envelope:

```jsonc
{ "ok": true,  "data": …, "meta": { "page": 1, "total": 42 } }
{ "ok": false, "error": { "code": "VALIDATION_ERROR", "message": "…",
                          "fields": { "email": ["Enter a valid email address"] } } }
```

### Public

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/search?q=&locale=` | Cross-entity search |
| `POST` | `/api/contact` | Contact form |
| `POST` | `/api/newsletter` | Newsletter opt-in (double opt-in) |
| `GET` | `/api/newsletter/confirm?token=` | Confirm a subscription |
| `GET`/`POST` | `/api/newsletter/unsubscribe?email=` | One-click unsubscribe |
| `POST` | `/api/volunteer` | Volunteer application |
| `POST` | `/api/careers/apply` | Job application |
| `POST` | `/api/events/register` | Event registration |
| `POST` | `/api/donate` | Record a donation |
| `GET` | `/api/health` | Liveness + database latency |

### Admin (authenticated)

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/admin/auth/login` \| `/logout` \| `/password` | Session lifecycle |
| `GET`/`POST` | `/api/admin/<resource>` | List / create any registered model |
| `GET`/`PATCH`/`DELETE` | `/api/admin/<resource>/<id>` | Read / update / delete |
| `GET`/`POST` | `/api/admin/media` | Media library, multipart upload |
| `PATCH`/`DELETE` | `/api/admin/media/<id>` | Metadata / removal |
| `GET`/`PUT` | `/api/admin/settings` | Site settings |
| `GET` | `/api/admin/stats` | Dashboard counters |

`<resource>` is any `name` in the registry: `posts`, `programs`, `projects`,
`events`, `pages`, `albums`, `resources`, `faqs`, `milestones`, `metrics`,
`testimonials`, `team`, `partners`, `users`, `messages`, `volunteers`, `jobs`,
`applications`, `registrations`, `donations`, `subscribers`, `navigation`,
`announcements`, `categories`, `redirects`.

Mutations require the `x-csrf-token` header matching the `hda_csrf` cookie.

---

## Deployment

### Hostinger

Step-by-step instructions, including which Hostinger plan is required (a VPS —
their Web Hosting plans cannot run a Node process), live in
[`docs/DEPLOY-HOSTINGER.md`](docs/DEPLOY-HOSTINGER.md). The supporting files are
in [`deploy/`](deploy): an Nginx site config, a PM2 process definition and a
one-command deploy script.

### PostgreSQL

1. In `prisma/schema.prisma`, change the datasource provider to `postgresql`.
2. Point `DATABASE_URL` at the cluster.
3. `npx prisma migrate deploy && npm run db:seed && npm run db:import-archive`

No model changes are needed — the schema avoids every SQLite-only construct.

### Domain

The site's domain is **humansduty.com**. It is not hard-coded anywhere — it
comes from the environment and drives canonical tags, `hreflang` alternates, the
sitemap, JSON-LD and absolute links in the RSS feed. Set it once per environment
and everything follows.

**Set `SITE_URL` in the build environment as well as the runtime one.** Most of
the SEO output — canonical tags, `hreflang`, `robots.txt`, the sitemap, Open
Graph URLs — is generated during `next build` and written into static files. A
value supplied only at `next start` arrives too late to change any of it:

```bash
SITE_URL=https://humansduty.com npm run build
SITE_URL=https://humansduty.com npm run start
```

`SITE_URL` is preferred over `NEXT_PUBLIC_SITE_URL` because it is a server-only
variable, so the middleware and dynamic routes (the RSS feed, API handlers) read
it fresh on every request. A `NEXT_PUBLIC_` value is inlined into the bundle at
compile time and cannot be corrected afterwards at all. `SITE_URL` wins when
both are set; `NEXT_PUBLIC_SITE_URL` remains the fallback and is fine for local
development.

**Pick apex or www and redirect the other.** Serving `humansduty.com` and
`www.humansduty.com` as separate addresses splits ranking signals between them.
Two ways to fix it, and doing both is fine:

1. At the DNS/CDN layer, which is the cheapest — most registrars and hosts offer
   a redirect record.
2. In the app, by setting `ENFORCE_CANONICAL_HOST=true`. The middleware then
   308-redirects any other hostname to the host in `NEXT_PUBLIC_SITE_URL`,
   preserving the path and query. `/api/health` is exempt so uptime checks
   against an internal hostname still answer.

Leave `ENFORCE_CANONICAL_HOST` off until DNS is pointed and the site loads over
HTTPS on the real domain. If your platform passes an internal hostname through
the `Host` header, turning it on early produces a redirect loop.

### Environment

Set at minimum:

```bash
DATABASE_URL=…
SITE_URL=https://humansduty.com   # no trailing slash; read at runtime
AUTH_SECRET=…                     # openssl rand -base64 48
NEXT_PUBLIC_ALLOW_INDEXING=true   # false on staging
ENFORCE_CANONICAL_HOST=true       # once DNS is live
```

See `.env.example` for the full list, including optional SMTP and donation
gateway settings.

### After changing the domain

Contact addresses live in the database, not in code. A **fresh** database picks
up the new defaults automatically. A database that was already seeded keeps
whatever it has, because the seed never overwrites a value an editor may have
changed. Either re-seed (`npm run db:reset`, which drops the data) or open
**Settings → Contact details** and update the three email addresses there.

### Uploads

`public/uploads` must be a persistent volume. On a platform with an ephemeral
filesystem, move media to object storage first (see
[The admin → Media](#media)).

### Email

With no SMTP configured, outbound mail is written to the server log instead of
being sent, so contact forms, opt-ins and notifications work end to end in
development. Implement `deliver()` in `src/lib/mail.ts` to wire a real provider.

---

## Project layout

```
deploy/                  Nginx config, PM2 definition, deploy script
docs/
  DEPLOY-HOSTINGER.md    Production deployment walkthrough
content/
  archive/               The association's own photographs, as source files
prisma/
  schema.prisma          Data model, heavily commented
  seed.ts                Trilingual seed content
  import-archive.ts      Pushes content/archive through the media pipeline
  archive/
    manifest.ts          Trilingual alt text and captions, one per photograph
    records.ts           The albums, comparisons and videos they make up
src/
  app/
    [locale]/            Public site (en | ar | fr)
    admin/
      login/             Sign-in, outside the auth gate
      (app)/             Everything behind the auth gate
    api/
      admin/             Authenticated API, incl. the generic resource routes
      …                  Public endpoints
    sitemap.ts robots.ts rss.xml/ opengraph-image.tsx manifest.ts
  components/
    admin/               Resource form, field renderer, media picker, editor
    forms/               Public forms + shared submit handling
    layout/              Header, footer, announcement bar, search, switcher
    sections/            Page hero, stat tiles, coverage map, partner marquee
    ui/                  Primitives: links, badges, pagination, images, reveal
    cards.tsx icons.tsx
  lib/
    admin/               Resource registry, schema builder, guards, relations
    auth/                Sessions, passwords, RBAC
    content/             Public queries + cache invalidation
    forms/               Zod schemas for public forms
    http/                Responses, request helpers, rate limiting
    i18n/                Locale config, dictionaries, localized helpers
    media/               Upload pipeline
    seo/                 Metadata builder, JSON-LD builders
    constants.ts settings.ts db.ts utils.ts audit.ts mail.ts
  middleware.ts          Locale routing + admin gate
```

---

## Notes for whoever maintains this next

- Figures on the impact and homepage sections come from the `ImpactMetric`
  table, not from live sums. That is deliberate: published numbers should be the
  audited ones, changed by a person, not whatever a query returns today.
- The donation module records pledges and is designed around a bank transfer
  with a quoted reference. `DONATION_PROVIDER` is the seam for a real gateway;
  the record and every admin screen stay the same either way.
- CVs are submitted as links rather than uploads. Accepting arbitrary documents
  from anonymous visitors onto the same disk that serves the public site is a
  risk a link avoids; HR can attach a file from the admin after screening.
- The coverage map is a schematic, not a real map. An interactive map means a
  tile provider and a third-party connection on every page load, for eight rows
  of counts.
