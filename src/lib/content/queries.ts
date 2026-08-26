import { unstable_cache } from 'next/cache'

import { prisma, type Prisma } from '@/lib/db'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'
import type { NavLocation } from '@/lib/constants'

/**
 * Read-side data access for the public site.
 *
 * Two rules hold everywhere in this file:
 *
 *  1. Nothing unpublished ever leaves — `livePost()` and friends are the only
 *     `where` clauses the public pages use, so a draft cannot leak through a
 *     forgotten filter on some new page.
 *  2. Results are cached with tags. Admin mutations call `revalidateContent()`
 *     for the tags they touch, which is what lets the site be statically served
 *     while still updating the moment an editor hits save.
 */

export const CACHE_TAGS = {
  navigation: 'navigation',
  announcement: 'announcement',
  posts: 'posts',
  programs: 'programs',
  projects: 'projects',
  events: 'events',
  albums: 'albums',
  videos: 'videos',
  beforeAfter: 'before-after',
  team: 'team',
  partners: 'partners',
  testimonials: 'testimonials',
  milestones: 'milestones',
  metrics: 'metrics',
  faqs: 'faqs',
  resources: 'resources',
  jobs: 'jobs',
  pages: 'pages',
  categories: 'categories',
  settings: 'settings',
} as const

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS]

const REVALIDATE_SECONDS = 300

/**
 * Wraps a query with Next's data cache under one or more tags.
 *
 * `T` is inferred from the function passed in rather than from separate
 * parameter/return type variables — that keeps optional arguments and, more
 * importantly, the exact Prisma payload type produced by each `include` intact.
 */
function cached<T extends (...args: never[]) => Promise<unknown>>(
  fn: T,
  keyParts: string[],
  tags: CacheTag[],
): T {
  // `unstable_cache` declares its callback as `(...args: any[])`; the cast
  // bridges that to the precisely-typed function while keeping `T` intact for
  // every caller.
  const callback = fn as unknown as (...args: unknown[]) => Promise<unknown>
  return unstable_cache(callback, keyParts, { tags, revalidate: REVALIDATE_SECONDS }) as unknown as T
}

// --- Visibility filters ----------------------------------------------------

/** Published, and not scheduled for a future date. */
export function livePost(): Prisma.PostWhereInput {
  return { status: 'PUBLISHED', OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] }
}

export const livePublished = { status: 'PUBLISHED' } as const

// --- Navigation & chrome ---------------------------------------------------

export const getNavigation = cached(
  async (location: NavLocation) => {
    const items = await prisma.navigationItem.findMany({
      where: { location, visible: true, parentId: null },
      orderBy: { order: 'asc' },
      include: {
        children: { where: { visible: true }, orderBy: { order: 'asc' } },
      },
    })
    return items
  },
  ['navigation'],
  [CACHE_TAGS.navigation],
)

export const getActiveAnnouncement = cached(
  async () => {
    const now = new Date()
    return prisma.announcement.findFirst({
      where: {
        active: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: { createdAt: 'desc' },
    })
  },
  ['announcement'],
  [CACHE_TAGS.announcement],
)

// --- Programmes ------------------------------------------------------------

export const getPrograms = cached(
  async () =>
    prisma.program.findMany({
      where: livePublished,
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      include: { cover: true, _count: { select: { projects: true } } },
    }),
  ['programs'],
  [CACHE_TAGS.programs],
)

export const getFeaturedPrograms = cached(
  async (limit = 6) =>
    prisma.program.findMany({
      where: livePublished,
      orderBy: [{ featured: 'desc' }, { order: 'asc' }],
      take: limit,
      include: { cover: true, _count: { select: { projects: true } } },
    }),
  ['programs-featured'],
  [CACHE_TAGS.programs],
)

export const getProgramBySlug = cached(
  async (slug: string) =>
    prisma.program.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: {
        cover: true,
        projects: {
          where: livePublished,
          orderBy: [{ featured: 'desc' }, { startDate: 'desc' }],
          include: { cover: true },
        },
        testimonials: { where: livePublished, orderBy: { order: 'asc' }, include: { photo: true } },
      },
    }),
  ['program-by-slug'],
  [CACHE_TAGS.programs, CACHE_TAGS.projects],
)

export const getProgramSlugs = cached(
  async () => prisma.program.findMany({ where: livePublished, select: { slug: true, updatedAt: true } }),
  ['program-slugs'],
  [CACHE_TAGS.programs],
)

// --- Projects --------------------------------------------------------------

export type ProjectFilters = {
  program?: string
  governorate?: string
  phase?: string
  page?: number
  perPage?: number
}

export async function getProjects(filters: ProjectFilters = {}) {
  const perPage = Math.min(filters.perPage ?? 12, 48)
  const page = Math.max(1, filters.page ?? 1)

  const where: Prisma.ProjectWhereInput = {
    status: 'PUBLISHED',
    ...(filters.program ? { program: { slug: filters.program } } : {}),
    ...(filters.governorate ? { governorate: filters.governorate } : {}),
    ...(filters.phase ? { phase: filters.phase } : {}),
  }

  const [items, total] = await Promise.all([
    prisma.project.findMany({
      where,
      orderBy: [{ featured: 'desc' }, { order: 'asc' }, { startDate: 'desc' }],
      skip: (page - 1) * perPage,
      take: perPage,
      include: { cover: true, program: true },
    }),
    prisma.project.count({ where }),
  ])

  return { items, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) }
}

export const getFeaturedProjects = cached(
  async (limit = 3) =>
    prisma.project.findMany({
      where: livePublished,
      orderBy: [{ featured: 'desc' }, { startDate: 'desc' }],
      take: limit,
      include: { cover: true, program: true },
    }),
  ['projects-featured'],
  [CACHE_TAGS.projects],
)

export const getProjectBySlug = cached(
  async (slug: string) =>
    prisma.project.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: { cover: true, program: true },
    }),
  ['project-by-slug'],
  [CACHE_TAGS.projects],
)

export const getProjectSlugs = cached(
  async () => prisma.project.findMany({ where: livePublished, select: { slug: true, updatedAt: true } }),
  ['project-slugs'],
  [CACHE_TAGS.projects],
)

/** Project counts per governorate — powers the coverage map. */
export const getProjectsByGovernorate = cached(
  async () => {
    const rows = await prisma.project.groupBy({
      by: ['governorate'],
      where: { status: 'PUBLISHED', governorate: { not: null } },
      _count: { _all: true },
      _sum: { beneficiaries: true },
    })
    return rows.map((row) => ({
      governorate: row.governorate as string,
      projects: row._count._all,
      beneficiaries: row._sum.beneficiaries ?? 0,
    }))
  },
  ['projects-by-governorate'],
  [CACHE_TAGS.projects],
)

// --- Editorial -------------------------------------------------------------

export type PostFilters = {
  kind?: string
  category?: string
  tag?: string
  page?: number
  perPage?: number
}

export async function getPosts(filters: PostFilters = {}) {
  const perPage = Math.min(filters.perPage ?? 9, 48)
  const page = Math.max(1, filters.page ?? 1)

  const where: Prisma.PostWhereInput = {
    ...livePost(),
    ...(filters.kind ? { kind: filters.kind } : {}),
    ...(filters.category ? { category: { slug: filters.category } } : {}),
    ...(filters.tag ? { tags: { some: { tag: { slug: filters.tag } } } } : {}),
  }

  const [items, total] = await Promise.all([
    prisma.post.findMany({
      where,
      orderBy: [{ pinned: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }],
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        cover: true,
        category: true,
        author: { select: { id: true, name: true, avatar: true } },
        tags: { include: { tag: true } },
      },
    }),
    prisma.post.count({ where }),
  ])

  return { items, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) }
}

export const getLatestPosts = cached(
  async (limit = 3, kind?: string) =>
    prisma.post.findMany({
      where: { ...livePost(), ...(kind ? { kind } : {}) },
      orderBy: [{ publishedAt: 'desc' }],
      take: limit,
      include: { cover: true, category: true, author: { select: { name: true, avatar: true } } },
    }),
  ['posts-latest'],
  [CACHE_TAGS.posts],
)

export const getFeaturedPosts = cached(
  async (limit = 2) =>
    prisma.post.findMany({
      where: { ...livePost(), featured: true },
      orderBy: [{ publishedAt: 'desc' }],
      take: limit,
      include: { cover: true, category: true, author: { select: { name: true, avatar: true } } },
    }),
  ['posts-featured'],
  [CACHE_TAGS.posts],
)

export const getPostBySlug = cached(
  async (slug: string) =>
    prisma.post.findFirst({
      where: { slug, ...livePost() },
      include: {
        cover: true,
        category: true,
        author: { select: { id: true, name: true, jobTitle: true, bio: true, avatar: true } },
        tags: { include: { tag: true } },
      },
    }),
  ['post-by-slug'],
  [CACHE_TAGS.posts],
)

export const getRelatedPosts = cached(
  async (postId: string, categoryId: string | null, limit = 3) =>
    prisma.post.findMany({
      where: {
        ...livePost(),
        id: { not: postId },
        ...(categoryId ? { categoryId } : {}),
      },
      orderBy: { publishedAt: 'desc' },
      take: limit,
      include: { cover: true, category: true },
    }),
  ['posts-related'],
  [CACHE_TAGS.posts],
)

export const getPostSlugs = cached(
  async () =>
    prisma.post.findMany({
      where: livePost(),
      select: { slug: true, updatedAt: true, publishedAt: true },
    }),
  ['post-slugs'],
  [CACHE_TAGS.posts],
)

export const getCategories = cached(
  async (kind = 'POST') =>
    prisma.category.findMany({
      where: { kind },
      orderBy: { order: 'asc' },
      include: { _count: { select: { posts: true } } },
    }),
  ['categories'],
  [CACHE_TAGS.categories],
)

// --- Events ----------------------------------------------------------------

export const getUpcomingEvents = cached(
  async (limit = 6) =>
    prisma.event.findMany({
      where: { status: 'PUBLISHED', startAt: { gte: new Date() } },
      orderBy: { startAt: 'asc' },
      take: limit,
      include: { cover: true, _count: { select: { registrations: true } } },
    }),
  ['events-upcoming'],
  [CACHE_TAGS.events],
)

export const getPastEvents = cached(
  async (limit = 12) =>
    prisma.event.findMany({
      where: { status: 'PUBLISHED', startAt: { lt: new Date() } },
      orderBy: { startAt: 'desc' },
      take: limit,
      include: { cover: true },
    }),
  ['events-past'],
  [CACHE_TAGS.events],
)

export const getEventBySlug = cached(
  async (slug: string) =>
    prisma.event.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: { cover: true, _count: { select: { registrations: true } } },
    }),
  ['event-by-slug'],
  [CACHE_TAGS.events],
)

export const getEventSlugs = cached(
  async () => prisma.event.findMany({ where: livePublished, select: { slug: true, updatedAt: true } }),
  ['event-slugs'],
  [CACHE_TAGS.events],
)

// --- Video and before/after ------------------------------------------------

export const getVideos = cached(
  async (limit?: number) =>
    prisma.video.findMany({
      where: livePublished,
      orderBy: [{ featured: 'desc' }, { order: 'asc' }, { recordedOn: 'desc' }],
      ...(limit ? { take: limit } : {}),
      include: { poster: true, project: true, program: true },
    }),
  ['videos'],
  [CACHE_TAGS.videos],
)

export const getVideosForProject = cached(
  async (projectId: string) =>
    prisma.video.findMany({
      where: { ...livePublished, projectId },
      orderBy: [{ order: 'asc' }, { recordedOn: 'desc' }],
      include: { poster: true },
    }),
  ['videos-for-project'],
  [CACHE_TAGS.videos],
)

export const getBeforeAfters = cached(
  async (limit?: number) =>
    prisma.beforeAfter.findMany({
      // A comparison with only one of its two images is unusable, so it is
      // filtered out here rather than rendering as a broken slider.
      where: { ...livePublished, beforeId: { not: null }, afterId: { not: null } },
      orderBy: [{ featured: 'desc' }, { order: 'asc' }],
      ...(limit ? { take: limit } : {}),
      include: { before: true, after: true, project: true },
    }),
  ['before-afters'],
  [CACHE_TAGS.beforeAfter],
)

export const getBeforeAftersForProject = cached(
  async (projectId: string) =>
    prisma.beforeAfter.findMany({
      where: { ...livePublished, projectId, beforeId: { not: null }, afterId: { not: null } },
      orderBy: { order: 'asc' },
      include: { before: true, after: true },
    }),
  ['before-afters-for-project'],
  [CACHE_TAGS.beforeAfter],
)

// --- Gallery ---------------------------------------------------------------

export const getAlbums = cached(
  async () =>
    prisma.album.findMany({
      where: livePublished,
      orderBy: [{ featured: 'desc' }, { order: 'asc' }, { createdAt: 'desc' }],
      include: { cover: true, _count: { select: { images: true } } },
    }),
  ['albums'],
  [CACHE_TAGS.albums],
)

export const getAlbumBySlug = cached(
  async (slug: string) =>
    prisma.album.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: {
        cover: true,
        images: { orderBy: { order: 'asc' }, include: { media: true } },
      },
    }),
  ['album-by-slug'],
  [CACHE_TAGS.albums],
)

export const getAlbumSlugs = cached(
  async () => prisma.album.findMany({ where: livePublished, select: { slug: true, updatedAt: true } }),
  ['album-slugs'],
  [CACHE_TAGS.albums],
)

// --- People ----------------------------------------------------------------

export const getTeamMembers = cached(
  async () =>
    prisma.teamMember.findMany({
      where: livePublished,
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      include: { photo: true },
    }),
  ['team'],
  [CACHE_TAGS.team],
)

export const getPartners = cached(
  async () =>
    prisma.partner.findMany({
      where: livePublished,
      orderBy: [{ featured: 'desc' }, { order: 'asc' }],
      include: { logo: true },
    }),
  ['partners'],
  [CACHE_TAGS.partners],
)

export const getTestimonials = cached(
  async (limit = 6) =>
    prisma.testimonial.findMany({
      where: livePublished,
      orderBy: [{ featured: 'desc' }, { order: 'asc' }],
      take: limit,
      include: { photo: true, program: true },
    }),
  ['testimonials'],
  [CACHE_TAGS.testimonials],
)

export const getMilestones = cached(
  async () =>
    prisma.milestone.findMany({
      where: livePublished,
      orderBy: [{ year: 'asc' }, { order: 'asc' }],
      include: { image: true },
    }),
  ['milestones'],
  [CACHE_TAGS.milestones],
)

export const getImpactMetrics = cached(
  async (group?: string) =>
    prisma.impactMetric.findMany({
      where: { status: 'PUBLISHED', ...(group ? { group } : {}) },
      orderBy: [{ group: 'asc' }, { order: 'asc' }],
    }),
  ['metrics'],
  [CACHE_TAGS.metrics],
)

// --- Pages, FAQs, resources, jobs -----------------------------------------

export const getPageBySlug = cached(
  async (slug: string) =>
    prisma.page.findFirst({ where: { slug, status: 'PUBLISHED' }, include: { cover: true } }),
  ['page-by-slug'],
  [CACHE_TAGS.pages],
)

export const getPageSlugs = cached(
  async () =>
    prisma.page.findMany({
      where: livePublished,
      select: { slug: true, updatedAt: true, changefreq: true, priority: true },
    }),
  ['page-slugs'],
  [CACHE_TAGS.pages],
)

export const getFaqs = cached(
  async (topic?: string) =>
    prisma.faq.findMany({
      where: { status: 'PUBLISHED', ...(topic ? { topic } : {}) },
      orderBy: [{ topic: 'asc' }, { order: 'asc' }],
    }),
  ['faqs'],
  [CACHE_TAGS.faqs],
)

export const getResources = cached(
  async (kind?: string) =>
    prisma.resource.findMany({
      where: { status: 'PUBLISHED', ...(kind ? { kind } : {}) },
      orderBy: [{ featured: 'desc' }, { year: 'desc' }, { order: 'asc' }],
      include: { file: true, cover: true, category: true },
    }),
  ['resources'],
  [CACHE_TAGS.resources],
)

export const getOpenJobs = cached(
  async () =>
    prisma.job.findMany({
      where: {
        status: 'PUBLISHED',
        OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
      },
      orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
    }),
  ['jobs-open'],
  [CACHE_TAGS.jobs],
)

export const getJobBySlug = cached(
  async (slug: string) => prisma.job.findFirst({ where: { slug, status: 'PUBLISHED' } }),
  ['job-by-slug'],
  [CACHE_TAGS.jobs],
)

export const getJobSlugs = cached(
  async () => prisma.job.findMany({ where: livePublished, select: { slug: true, updatedAt: true } }),
  ['job-slugs'],
  [CACHE_TAGS.jobs],
)

// --- Homepage bundle -------------------------------------------------------

/**
 * One call for the whole homepage. Issuing the queries together lets the
 * database pipeline them instead of paying a round-trip per section.
 */
export async function getHomepageData() {
  const [
    programs,
    projects,
    posts,
    stories,
    events,
    partners,
    testimonials,
    metrics,
    announcement,
  ] = await Promise.all([
    getFeaturedPrograms(6),
    getFeaturedProjects(3),
    getLatestPosts(3, 'NEWS'),
    getLatestPosts(2, 'STORY'),
    getUpcomingEvents(3),
    getPartners(),
    getTestimonials(4),
    getImpactMetrics('HEADLINE'),
    getActiveAnnouncement(),
  ])

  return { programs, projects, posts, stories, events, partners, testimonials, metrics, announcement }
}

// --- Search ----------------------------------------------------------------

export type SearchResult = {
  id: string
  kind: 'page' | 'post' | 'program' | 'project' | 'event' | 'resource' | 'job' | 'album'
  title: string
  excerpt: string
  path: string
  date?: Date | null
  image?: string | null
}

/**
 * Cross-entity search.
 *
 * Localized columns hold JSON for every language, so a `contains` match on the
 * raw column finds a term in any language — which is what we want, since a user
 * browsing in English may well search for an Arabic place name. Results are
 * then rendered in the active locale. SQLite's `contains` is case-sensitive for
 * non-ASCII, so the query is matched against both the raw and lower-cased term.
 */
export async function searchContent(term: string, locale: Locale, limit = 40): Promise<SearchResult[]> {
  const query = term.trim()
  if (query.length < 2) return []

  const variants = Array.from(new Set([query, query.toLowerCase(), query.toUpperCase()]))

  // One `OR` clause reused across six models. Prisma types each model's
  // `WhereInput` separately, so this is built structurally and asserted at each
  // call site rather than being typed against one of them.
  const anyOf = (fields: string[]) =>
    ({
      OR: fields.flatMap((field) => variants.map((value) => ({ [field]: { contains: value } }))),
    }) as Prisma.PostWhereInput

  const [posts, programs, projects, events, pages, resources, jobs] = await Promise.all([
    prisma.post.findMany({
      where: { AND: [livePost(), anyOf(['title', 'excerpt', 'body'])] },
      take: limit,
      orderBy: { publishedAt: 'desc' },
      include: { cover: true },
    }),
    prisma.program.findMany({
      where: { AND: [livePublished, anyOf(['title', 'summary', 'body']) as Prisma.ProgramWhereInput] },
      take: limit,
      include: { cover: true },
    }),
    prisma.project.findMany({
      where: { AND: [livePublished, anyOf(['title', 'summary', 'body']) as Prisma.ProjectWhereInput] },
      take: limit,
      include: { cover: true },
    }),
    prisma.event.findMany({
      where: { AND: [livePublished, anyOf(['title', 'summary', 'body']) as Prisma.EventWhereInput] },
      take: limit,
      include: { cover: true },
    }),
    prisma.page.findMany({
      where: { AND: [livePublished, anyOf(['title', 'lead', 'body']) as Prisma.PageWhereInput] },
      take: limit,
      include: { cover: true },
    }),
    prisma.resource.findMany({
      where: { AND: [livePublished, anyOf(['title', 'description']) as Prisma.ResourceWhereInput] },
      take: limit,
      include: { cover: true },
    }),
    prisma.job.findMany({
      where: { AND: [livePublished, anyOf(['title', 'description']) as Prisma.JobWhereInput] },
      take: limit,
    }),
  ])

  const results: SearchResult[] = [
    ...posts.map((item) => ({
      id: item.id,
      kind: 'post' as const,
      title: t(item.title, locale),
      excerpt: t(item.excerpt, locale),
      path: `/news/${item.slug}`,
      date: item.publishedAt,
      image: item.cover?.url ?? null,
    })),
    ...programs.map((item) => ({
      id: item.id,
      kind: 'program' as const,
      title: t(item.title, locale),
      excerpt: t(item.summary, locale),
      path: `/programs/${item.slug}`,
      image: item.cover?.url ?? null,
    })),
    ...projects.map((item) => ({
      id: item.id,
      kind: 'project' as const,
      title: t(item.title, locale),
      excerpt: t(item.summary, locale),
      path: `/projects/${item.slug}`,
      date: item.startDate,
      image: item.cover?.url ?? null,
    })),
    ...events.map((item) => ({
      id: item.id,
      kind: 'event' as const,
      title: t(item.title, locale),
      excerpt: t(item.summary, locale),
      path: `/events/${item.slug}`,
      date: item.startAt,
      image: item.cover?.url ?? null,
    })),
    ...pages.map((item) => ({
      id: item.id,
      kind: 'page' as const,
      title: t(item.title, locale),
      excerpt: t(item.lead ?? item.body, locale),
      path: `/${item.slug}`,
      image: item.cover?.url ?? null,
    })),
    ...resources.map((item) => ({
      id: item.id,
      kind: 'resource' as const,
      title: t(item.title, locale),
      excerpt: t(item.description ?? '', locale),
      path: `/reports#${item.slug}`,
      image: item.cover?.url ?? null,
    })),
    ...jobs.map((item) => ({
      id: item.id,
      kind: 'job' as const,
      title: t(item.title, locale),
      excerpt: t(item.location, locale),
      path: `/get-involved/careers/${item.slug}`,
    })),
  ]

  // Exact title matches first, then the rest by recency.
  const needle = query.toLowerCase()
  return results
    .sort((a, b) => {
      const aExact = a.title.toLowerCase().includes(needle) ? 1 : 0
      const bExact = b.title.toLowerCase().includes(needle) ? 1 : 0
      if (aExact !== bExact) return bExact - aExact
      return (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0)
    })
    .slice(0, limit)
}
