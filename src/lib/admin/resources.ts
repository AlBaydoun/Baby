import {
  APPLICATION_STATUS_OPTIONS,
  AVAILABILITY_OPTIONS,
  CONTENT_STATUS_OPTIONS,
  CURRENCIES,
  DEPARTMENT_OPTIONS,
  DONATION_FREQUENCY_OPTIONS,
  DONATION_METHOD_OPTIONS,
  DONATION_STATUS_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  EVENT_KIND_OPTIONS,
  GOVERNORATES,
  MEDIA_FOLDERS,
  MESSAGE_STATUS_OPTIONS,
  MESSAGE_TOPIC_OPTIONS,
  NAV_LOCATION_OPTIONS,
  PARTNER_KIND_OPTIONS,
  POST_KIND_OPTIONS,
  PROJECT_PHASE_OPTIONS,
  RESOURCE_KIND_OPTIONS,
  ROLE_OPTIONS,
  SIMPLE_STATUS_OPTIONS,
  SUBSCRIBER_STATUS_OPTIONS,
  VOLUNTEER_INTEREST_OPTIONS,
  VOLUNTEER_STATUS_OPTIONS,
  WORK_MODE_OPTIONS,
  type Option,
} from '@/lib/constants'
import type { Domain } from '@/lib/auth/rbac'
import { CACHE_TAGS, type CacheTag } from '@/lib/content/queries'

/**
 * The admin is config-driven.
 *
 * Every managed model is described once, here: which fields it has, how they
 * are edited, which columns the list view shows, what the API accepts. The
 * generic list/form screens and the generic REST handlers both read this
 * registry, so adding a model to the CMS means adding an entry below — not
 * writing another five files that drift out of sync with each other.
 */

export type FieldType =
  | 'text'
  | 'textarea'
  | 'richtext'
  | 'slug'
  | 'number'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'select'
  | 'multiselect'
  | 'relation'
  | 'media'
  | 'mediaList'
  | 'localized'
  | 'localizedText'
  | 'localizedRichtext'
  | 'json'
  | 'email'
  | 'url'
  | 'color'
  | 'password'
  | 'list'

export type FieldGroup = 'content' | 'details' | 'media' | 'meta' | 'seo' | 'internal'

export type FieldConfig = {
  name: string
  label: string
  type: FieldType
  help?: string
  placeholder?: string
  required?: boolean
  options?: readonly Option[]
  /** For `relation`: the resource whose records populate the picker. */
  relationTo?: string
  /** Source field for auto-generated slugs. */
  slugFrom?: string
  group?: FieldGroup
  /** 1 = half width, 2 = full width. */
  span?: 1 | 2
  min?: number
  max?: number
  step?: number
  rows?: number
  defaultValue?: unknown
  /** Hidden from the form but still returned by the API. */
  readOnly?: boolean
  /** Only shown to users who can perform this action. */
  requires?: `${Domain}:${string}`
}

export type ColumnConfig = {
  field: string
  label: string
  type?: 'text' | 'localized' | 'badge' | 'date' | 'datetime' | 'boolean' | 'number' | 'media' | 'currency' | 'email'
  options?: readonly Option[]
  /** Column is the row's link to the edit screen. */
  primary?: boolean
  width?: string
  hideOnMobile?: boolean
}

export type FilterConfig = {
  field: string
  label: string
  options?: readonly Option[]
  relationTo?: string
}

export type ResourceConfig = {
  /** URL segment: /admin/<name> and /api/admin/<name>. */
  name: string
  /** Prisma delegate key, e.g. `post` for `prisma.post`. */
  model: string
  label: string
  labelPlural: string
  description?: string
  icon: string
  group: 'Content' | 'People' | 'Engagement' | 'Site'
  domain: Domain
  /** Field rendered as the row title. */
  titleField: string
  titleIsLocalized?: boolean
  defaultSort: { field: string; direction: 'asc' | 'desc' }
  /** Columns matched with `contains` by the list search box. */
  searchFields: string[]
  listColumns: ColumnConfig[]
  filters?: FilterConfig[]
  fields: FieldConfig[]
  cacheTags: CacheTag[]
  /** Public URL for the "view on site" link. */
  publicPath?: (record: Record<string, unknown>) => string | null
  /** Submissions arrive from the public site and are never created in admin. */
  disableCreate?: boolean
  disableDelete?: boolean
  /** Ownership column used to scope AUTHOR-role access. */
  ownerField?: string
  /** Save a JSON snapshot to the Revision table on every update. */
  revisions?: boolean
  perPage?: number
}

// --- Reusable field groups -------------------------------------------------

const statusField = (options = CONTENT_STATUS_OPTIONS): FieldConfig => ({
  name: 'status',
  label: 'Status',
  type: 'select',
  options,
  required: true,
  defaultValue: 'DRAFT',
  group: 'meta',
  span: 1,
  requires: 'content:publish',
})

const simpleStatusField: FieldConfig = {
  name: 'status',
  label: 'Visibility',
  type: 'select',
  options: SIMPLE_STATUS_OPTIONS,
  required: true,
  defaultValue: 'PUBLISHED',
  group: 'meta',
  span: 1,
}

const orderField: FieldConfig = {
  name: 'order',
  label: 'Display order',
  type: 'number',
  help: 'Lower numbers appear first.',
  defaultValue: 0,
  group: 'meta',
  span: 1,
}

const featuredField: FieldConfig = {
  name: 'featured',
  label: 'Feature on the homepage',
  type: 'boolean',
  defaultValue: false,
  group: 'meta',
  span: 1,
}

const seoFields = (localized = false): FieldConfig[] => [
  {
    name: 'metaTitle',
    label: 'Meta title',
    type: localized ? 'localized' : 'text',
    help: 'Overrides the page title in search results. Aim for 50–60 characters.',
    group: 'seo',
    span: 2,
  },
  {
    name: 'metaDescription',
    label: 'Meta description',
    type: localized ? 'localizedText' : 'textarea',
    help: '150–160 characters. This is the snippet people read before clicking.',
    rows: 3,
    group: 'seo',
    span: 2,
  },
  {
    name: 'noindex',
    label: 'Hide from search engines',
    type: 'boolean',
    defaultValue: false,
    group: 'seo',
    span: 1,
  },
]

const governorateOptions: Option[] = GOVERNORATES.map((entry) => ({
  value: entry.key,
  label: entry.name.en ?? entry.key,
}))

const currencyOptions: Option[] = CURRENCIES.map((code) => ({ value: code, label: code }))

const mediaFolderOptions: Option[] = MEDIA_FOLDERS.map((folder) => ({
  value: folder,
  label: folder.charAt(0).toUpperCase() + folder.slice(1),
}))

// --- The registry ----------------------------------------------------------

export const RESOURCES: ResourceConfig[] = [
  // =========================================================== Content ======
  {
    name: 'posts',
    model: 'post',
    label: 'Article',
    labelPlural: 'News & stories',
    description: 'News, impact stories, analysis and press releases.',
    icon: 'newspaper',
    group: 'Content',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'publishedAt', direction: 'desc' },
    searchFields: ['title', 'excerpt', 'body', 'slug'],
    ownerField: 'authorId',
    revisions: true,
    cacheTags: [CACHE_TAGS.posts],
    publicPath: (record) => `/news/${record.slug}`,
    listColumns: [
      { field: 'title', label: 'Title', type: 'localized', primary: true },
      { field: 'kind', label: 'Type', type: 'badge', options: POST_KIND_OPTIONS, hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: CONTENT_STATUS_OPTIONS },
      { field: 'publishedAt', label: 'Published', type: 'date', hideOnMobile: true },
      { field: 'views', label: 'Views', type: 'number', hideOnMobile: true },
    ],
    filters: [
      { field: 'kind', label: 'Type', options: POST_KIND_OPTIONS },
      { field: 'status', label: 'Status', options: CONTENT_STATUS_OPTIONS },
      { field: 'categoryId', label: 'Category', relationTo: 'categories' },
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', required: true, group: 'content', span: 2 },
      { name: 'kind', label: 'Type', type: 'select', options: POST_KIND_OPTIONS, required: true, defaultValue: 'NEWS', group: 'content', span: 1 },
      { name: 'categoryId', label: 'Category', type: 'relation', relationTo: 'categories', group: 'content', span: 1 },
      { name: 'excerpt', label: 'Summary', type: 'localizedText', required: true, rows: 3, help: 'Shown in listings and used as the fallback meta description.', group: 'content', span: 2 },
      { name: 'body', label: 'Article', type: 'localizedRichtext', required: true, group: 'content', span: 2 },
      { name: 'coverId', label: 'Cover image', type: 'media', group: 'media', span: 2 },
      { name: 'authorId', label: 'Author', type: 'relation', relationTo: 'users', group: 'meta', span: 1 },
      { name: 'bylineOverride', label: 'Byline override', type: 'text', help: 'Use when the author is not a system user.', group: 'meta', span: 1 },
      statusField(),
      { name: 'publishedAt', label: 'Publish date', type: 'datetime', group: 'meta', span: 1 },
      featuredField,
      { name: 'pinned', label: 'Pin to top of listings', type: 'boolean', defaultValue: false, group: 'meta', span: 1 },
      { name: 'location', label: 'Dateline', type: 'text', placeholder: 'Tripoli, Lebanon', group: 'meta', span: 1 },
      { name: 'readingMinutes', label: 'Reading time (minutes)', type: 'number', min: 1, max: 90, defaultValue: 3, group: 'meta', span: 1 },
      ...seoFields(true),
      { name: 'canonicalUrl', label: 'Canonical URL', type: 'url', help: 'Set when this article was first published elsewhere.', group: 'seo', span: 2 },
    ],
  },

  {
    name: 'programs',
    model: 'program',
    label: 'Programme',
    labelPlural: 'Programmes',
    description: 'The thematic pillars all projects belong to.',
    icon: 'layers',
    group: 'Content',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['title', 'summary', 'slug'],
    revisions: true,
    cacheTags: [CACHE_TAGS.programs],
    publicPath: (record) => `/programs/${record.slug}`,
    listColumns: [
      { field: 'title', label: 'Programme', type: 'localized', primary: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
      { field: 'order', label: 'Order', type: 'number', hideOnMobile: true },
      { field: 'featured', label: 'Featured', type: 'boolean', hideOnMobile: true },
    ],
    filters: [{ field: 'status', label: 'Status', options: SIMPLE_STATUS_OPTIONS }],
    fields: [
      { name: 'title', label: 'Title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', required: true, group: 'content', span: 2 },
      { name: 'tagline', label: 'Tagline', type: 'localized', required: true, help: 'One line, shown under the title.', group: 'content', span: 2 },
      { name: 'summary', label: 'Summary', type: 'localizedText', required: true, rows: 3, group: 'content', span: 2 },
      { name: 'body', label: 'Full description', type: 'localizedRichtext', required: true, group: 'content', span: 2 },
      { name: 'icon', label: 'Icon', type: 'select', options: [
        { value: 'hands', label: 'Helping hands' },
        { value: 'relief', label: 'Emergency relief' },
        { value: 'food', label: 'Food security' },
        { value: 'education', label: 'Education' },
        { value: 'health', label: 'Health' },
        { value: 'shelter', label: 'Shelter' },
        { value: 'water', label: 'Water & sanitation' },
        { value: 'livelihood', label: 'Livelihoods' },
        { value: 'protection', label: 'Protection' },
      ], defaultValue: 'hands', group: 'details', span: 1 },
      { name: 'color', label: 'Accent colour', type: 'color', defaultValue: '#0E3B2E', group: 'details', span: 1 },
      { name: 'coverId', label: 'Cover image', type: 'media', group: 'media', span: 2 },
      { name: 'highlights', label: 'Key figures', type: 'json', help: 'Array of { label: { en, ar, fr }, value, unit }.', group: 'details', span: 2 },
      { name: 'sdgs', label: 'SDG numbers', type: 'list', help: 'Comma-separated, e.g. 1, 2, 6.', group: 'details', span: 1 },
      simpleStatusField,
      orderField,
      featuredField,
      ...seoFields(),
    ],
  },

  {
    name: 'projects',
    model: 'project',
    label: 'Project',
    labelPlural: 'Projects',
    description: 'Individual interventions, with budgets, locations and results.',
    icon: 'map-pin',
    group: 'Content',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'startDate', direction: 'desc' },
    searchFields: ['title', 'summary', 'slug', 'district'],
    revisions: true,
    cacheTags: [CACHE_TAGS.projects, CACHE_TAGS.programs],
    publicPath: (record) => `/projects/${record.slug}`,
    listColumns: [
      { field: 'title', label: 'Project', type: 'localized', primary: true },
      { field: 'phase', label: 'Phase', type: 'badge', options: PROJECT_PHASE_OPTIONS },
      { field: 'governorate', label: 'Governorate', type: 'badge', options: governorateOptions, hideOnMobile: true },
      { field: 'beneficiaries', label: 'Reached', type: 'number', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    filters: [
      { field: 'phase', label: 'Phase', options: PROJECT_PHASE_OPTIONS },
      { field: 'governorate', label: 'Governorate', options: governorateOptions },
      { field: 'programId', label: 'Programme', relationTo: 'programs' },
      { field: 'status', label: 'Status', options: SIMPLE_STATUS_OPTIONS },
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', required: true, group: 'content', span: 2 },
      { name: 'programId', label: 'Programme', type: 'relation', relationTo: 'programs', group: 'content', span: 1 },
      { name: 'phase', label: 'Phase', type: 'select', options: PROJECT_PHASE_OPTIONS, required: true, defaultValue: 'ONGOING', group: 'content', span: 1 },
      { name: 'summary', label: 'Summary', type: 'localizedText', required: true, rows: 3, group: 'content', span: 2 },
      { name: 'body', label: 'Full description', type: 'localizedRichtext', required: true, group: 'content', span: 2 },
      { name: 'coverId', label: 'Cover image', type: 'media', group: 'media', span: 2 },
      { name: 'galleryIds', label: 'Gallery', type: 'mediaList', group: 'media', span: 2 },
      { name: 'startDate', label: 'Start date', type: 'date', group: 'details', span: 1 },
      { name: 'endDate', label: 'End date', type: 'date', group: 'details', span: 1 },
      { name: 'budget', label: 'Budget', type: 'number', min: 0, step: 100, group: 'details', span: 1 },
      { name: 'currency', label: 'Currency', type: 'select', options: currencyOptions, defaultValue: 'USD', group: 'details', span: 1 },
      { name: 'beneficiaries', label: 'People reached', type: 'number', min: 0, defaultValue: 0, group: 'details', span: 1 },
      { name: 'governorate', label: 'Governorate', type: 'select', options: governorateOptions, group: 'details', span: 1 },
      { name: 'district', label: 'District / town', type: 'text', group: 'details', span: 1 },
      { name: 'locationLabel', label: 'Location label', type: 'localized', group: 'details', span: 1 },
      { name: 'latitude', label: 'Latitude', type: 'number', step: 0.0001, group: 'details', span: 1 },
      { name: 'longitude', label: 'Longitude', type: 'number', step: 0.0001, group: 'details', span: 1 },
      { name: 'donorNames', label: 'Donors', type: 'list', help: 'Comma-separated.', group: 'details', span: 2 },
      { name: 'sdgs', label: 'SDG numbers', type: 'list', group: 'details', span: 1 },
      { name: 'outcomes', label: 'Results', type: 'json', help: 'Array of { label: { en, ar, fr }, value }.', group: 'details', span: 2 },
      simpleStatusField,
      featuredField,
      orderField,
      ...seoFields(),
    ],
  },

  {
    name: 'events',
    model: 'event',
    label: 'Event',
    labelPlural: 'Events',
    icon: 'calendar',
    group: 'Content',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'startAt', direction: 'desc' },
    searchFields: ['title', 'summary', 'slug'],
    cacheTags: [CACHE_TAGS.events],
    publicPath: (record) => `/events/${record.slug}`,
    listColumns: [
      { field: 'title', label: 'Event', type: 'localized', primary: true },
      { field: 'startAt', label: 'Starts', type: 'datetime' },
      { field: 'kind', label: 'Type', type: 'badge', options: EVENT_KIND_OPTIONS, hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    filters: [
      { field: 'kind', label: 'Type', options: EVENT_KIND_OPTIONS },
      { field: 'status', label: 'Status', options: SIMPLE_STATUS_OPTIONS },
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', required: true, group: 'content', span: 2 },
      { name: 'kind', label: 'Type', type: 'select', options: EVENT_KIND_OPTIONS, required: true, defaultValue: 'CAMPAIGN', group: 'content', span: 1 },
      { name: 'summary', label: 'Summary', type: 'localizedText', required: true, rows: 3, group: 'content', span: 2 },
      { name: 'body', label: 'Details', type: 'localizedRichtext', required: true, group: 'content', span: 2 },
      { name: 'coverId', label: 'Cover image', type: 'media', group: 'media', span: 2 },
      { name: 'startAt', label: 'Starts at', type: 'datetime', required: true, group: 'details', span: 1 },
      { name: 'endAt', label: 'Ends at', type: 'datetime', group: 'details', span: 1 },
      { name: 'isOnline', label: 'Online event', type: 'boolean', defaultValue: false, group: 'details', span: 1 },
      { name: 'onlineUrl', label: 'Meeting link', type: 'url', group: 'details', span: 1 },
      { name: 'venueName', label: 'Venue', type: 'localized', group: 'details', span: 1 },
      { name: 'address', label: 'Address', type: 'localizedText', rows: 2, group: 'details', span: 1 },
      { name: 'governorate', label: 'Governorate', type: 'select', options: governorateOptions, group: 'details', span: 1 },
      { name: 'latitude', label: 'Latitude', type: 'number', step: 0.0001, group: 'details', span: 1 },
      { name: 'longitude', label: 'Longitude', type: 'number', step: 0.0001, group: 'details', span: 1 },
      { name: 'capacity', label: 'Capacity', type: 'number', min: 0, group: 'details', span: 1 },
      { name: 'registrationOpen', label: 'Registration open', type: 'boolean', defaultValue: true, group: 'details', span: 1 },
      { name: 'registrationUrl', label: 'External registration URL', type: 'url', help: 'Leave empty to use the built-in form.', group: 'details', span: 2 },
      { name: 'price', label: 'Price', type: 'number', min: 0, defaultValue: 0, group: 'details', span: 1 },
      { name: 'currency', label: 'Currency', type: 'select', options: currencyOptions, defaultValue: 'USD', group: 'details', span: 1 },
      simpleStatusField,
      featuredField,
      ...seoFields(),
    ],
  },

  {
    name: 'pages',
    model: 'page',
    label: 'Page',
    labelPlural: 'Pages',
    description: 'Free-form pages: charter, policies, legal notices.',
    icon: 'file-text',
    group: 'Content',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['title', 'slug', 'body'],
    revisions: true,
    cacheTags: [CACHE_TAGS.pages],
    publicPath: (record) => `/${record.slug}`,
    listColumns: [
      { field: 'title', label: 'Page', type: 'localized', primary: true },
      { field: 'slug', label: 'Slug', type: 'text', hideOnMobile: true },
      { field: 'template', label: 'Template', type: 'text', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    filters: [{ field: 'status', label: 'Status', options: SIMPLE_STATUS_OPTIONS }],
    fields: [
      { name: 'title', label: 'Title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', required: true, group: 'content', span: 2 },
      { name: 'lead', label: 'Intro', type: 'localizedText', rows: 3, group: 'content', span: 2 },
      { name: 'body', label: 'Content', type: 'localizedRichtext', required: true, group: 'content', span: 2 },
      { name: 'coverId', label: 'Header image', type: 'media', group: 'media', span: 2 },
      { name: 'template', label: 'Template', type: 'select', options: [
        { value: 'default', label: 'Default' },
        { value: 'legal', label: 'Legal / policy' },
        { value: 'wide', label: 'Full width' },
        { value: 'landing', label: 'Landing page' },
      ], defaultValue: 'default', group: 'meta', span: 1 },
      { name: 'parentId', label: 'Parent page', type: 'relation', relationTo: 'pages', group: 'meta', span: 1 },
      simpleStatusField,
      orderField,
      ...seoFields(true),
      { name: 'changefreq', label: 'Sitemap change frequency', type: 'select', options: [
        { value: 'always', label: 'Always' },
        { value: 'hourly', label: 'Hourly' },
        { value: 'daily', label: 'Daily' },
        { value: 'weekly', label: 'Weekly' },
        { value: 'monthly', label: 'Monthly' },
        { value: 'yearly', label: 'Yearly' },
      ], defaultValue: 'monthly', group: 'seo', span: 1 },
      { name: 'priority', label: 'Sitemap priority', type: 'number', min: 0, max: 1, step: 0.1, defaultValue: 0.5, group: 'seo', span: 1 },
    ],
  },

  {
    name: 'videos',
    model: 'video',
    label: 'Video',
    labelPlural: 'Videos',
    description: 'YouTube footage from the field, shown without loading anything from Google until a visitor presses play.',
    icon: 'eye',
    group: 'Content',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['title', 'description', 'slug', 'youtubeUrl'],
    cacheTags: [CACHE_TAGS.videos],
    publicPath: () => `/gallery/videos`,
    listColumns: [
      { field: 'title', label: 'Video', type: 'localized', primary: true },
      { field: 'recordedOn', label: 'Recorded', type: 'date', hideOnMobile: true },
      { field: 'featured', label: 'Featured', type: 'boolean', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    filters: [{ field: 'status', label: 'Status', options: SIMPLE_STATUS_OPTIONS }],
    fields: [
      { name: 'title', label: 'Title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', required: true, group: 'content', span: 2 },
      {
        name: 'youtubeUrl',
        label: 'YouTube link',
        type: 'text',
        required: true,
        placeholder: 'https://www.youtube.com/watch?v=…',
        help: 'Paste the link from YouTube’s share button. Any format works — watch, youtu.be, shorts or embed.',
        group: 'content',
        span: 2,
      },
      { name: 'description', label: 'Description', type: 'localizedText', rows: 3, group: 'content', span: 2 },
      { name: 'posterId', label: 'Poster image', type: 'media', help: 'Optional. Without one, YouTube’s own thumbnail is used.', group: 'media', span: 2 },
      { name: 'recordedOn', label: 'Date recorded', type: 'date', group: 'details', span: 1 },
      { name: 'durationLabel', label: 'Duration', type: 'text', placeholder: '4:12', group: 'details', span: 1 },
      { name: 'location', label: 'Location', type: 'localized', group: 'details', span: 2 },
      { name: 'projectId', label: 'Related project', type: 'relation', relationTo: 'projects', help: 'Shows the video on that project’s page.', group: 'details', span: 1 },
      { name: 'programId', label: 'Related programme', type: 'relation', relationTo: 'programs', group: 'details', span: 1 },
      simpleStatusField,
      featuredField,
      orderField,
    ],
  },

  {
    name: 'before-after',
    model: 'beforeAfter',
    label: 'Before / after',
    labelPlural: 'Before & after',
    description: 'Two photographs of the same place, shown behind a slider so the change is visible in one frame.',
    icon: 'image',
    group: 'Content',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['title', 'description', 'slug'],
    cacheTags: [CACHE_TAGS.beforeAfter],
    publicPath: () => `/gallery/before-after`,
    listColumns: [
      { field: 'title', label: 'Comparison', type: 'localized', primary: true },
      { field: 'afterDate', label: 'After', type: 'date', hideOnMobile: true },
      { field: 'featured', label: 'Featured', type: 'boolean', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    filters: [{ field: 'status', label: 'Status', options: SIMPLE_STATUS_OPTIONS }],
    fields: [
      { name: 'title', label: 'Title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', required: true, group: 'content', span: 2 },
      { name: 'description', label: 'Description', type: 'localizedText', rows: 4, group: 'content', span: 2 },
      {
        name: 'beforeId',
        label: 'Before — the earlier photograph',
        type: 'media',
        required: true,
        help: 'Shoot both from the same spot if you can. The comparison only works when the two frames line up.',
        group: 'media',
        span: 1,
      },
      { name: 'afterId', label: 'After — the later photograph', type: 'media', required: true, group: 'media', span: 1 },
      { name: 'beforeLabel', label: 'Caption on the “before” side', type: 'localized', help: 'Defaults to “Before”. A date or place often says more.', group: 'media', span: 1 },
      { name: 'afterLabel', label: 'Caption on the “after” side', type: 'localized', group: 'media', span: 1 },
      { name: 'beforeDate', label: 'Date of the “before” photo', type: 'date', group: 'details', span: 1 },
      { name: 'afterDate', label: 'Date of the “after” photo', type: 'date', group: 'details', span: 1 },
      { name: 'location', label: 'Location', type: 'localized', group: 'details', span: 2 },
      { name: 'projectId', label: 'Related project', type: 'relation', relationTo: 'projects', group: 'details', span: 2 },
      simpleStatusField,
      featuredField,
      orderField,
    ],
  },

  {
    name: 'albums',
    model: 'album',
    label: 'Album',
    labelPlural: 'Photo albums',
    icon: 'image',
    group: 'Content',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['title', 'slug'],
    cacheTags: [CACHE_TAGS.albums],
    publicPath: (record) => `/gallery/${record.slug}`,
    listColumns: [
      { field: 'title', label: 'Album', type: 'localized', primary: true },
      { field: 'takenOn', label: 'Taken', type: 'date', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', required: true, group: 'content', span: 2 },
      { name: 'description', label: 'Description', type: 'localizedText', rows: 3, group: 'content', span: 2 },
      { name: 'coverId', label: 'Cover image', type: 'media', group: 'media', span: 2 },
      { name: 'takenOn', label: 'Date taken', type: 'date', group: 'details', span: 1 },
      { name: 'location', label: 'Location', type: 'localized', group: 'details', span: 1 },
      simpleStatusField,
      featuredField,
      orderField,
      ...seoFields(),
    ],
  },

  {
    name: 'resources',
    model: 'resource',
    label: 'Publication',
    labelPlural: 'Reports & publications',
    icon: 'download',
    group: 'Content',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'year', direction: 'desc' },
    searchFields: ['title', 'description', 'slug'],
    cacheTags: [CACHE_TAGS.resources],
    listColumns: [
      { field: 'title', label: 'Publication', type: 'localized', primary: true },
      { field: 'kind', label: 'Type', type: 'badge', options: RESOURCE_KIND_OPTIONS },
      { field: 'year', label: 'Year', type: 'number', hideOnMobile: true },
      { field: 'downloads', label: 'Downloads', type: 'number', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    filters: [{ field: 'kind', label: 'Type', options: RESOURCE_KIND_OPTIONS }],
    fields: [
      { name: 'title', label: 'Title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', required: true, group: 'content', span: 2 },
      { name: 'description', label: 'Description', type: 'localizedText', rows: 3, group: 'content', span: 2 },
      { name: 'kind', label: 'Type', type: 'select', options: RESOURCE_KIND_OPTIONS, required: true, defaultValue: 'ANNUAL_REPORT', group: 'details', span: 1 },
      { name: 'year', label: 'Year', type: 'number', min: 2000, max: 2100, group: 'details', span: 1 },
      { name: 'fileId', label: 'File', type: 'media', help: 'Upload the PDF in the media library first.', group: 'media', span: 1 },
      { name: 'coverId', label: 'Cover image', type: 'media', group: 'media', span: 1 },
      { name: 'externalUrl', label: 'External link', type: 'url', help: 'Use instead of a file when the document is hosted elsewhere.', group: 'media', span: 2 },
      { name: 'language', label: 'Document language', type: 'select', options: [
        { value: 'en', label: 'English' },
        { value: 'ar', label: 'Arabic' },
        { value: 'fr', label: 'French' },
        { value: 'multi', label: 'Multilingual' },
      ], defaultValue: 'en', group: 'details', span: 1 },
      simpleStatusField,
      featuredField,
      orderField,
    ],
  },

  {
    name: 'faqs',
    model: 'faq',
    label: 'FAQ',
    labelPlural: 'FAQs',
    icon: 'help-circle',
    group: 'Content',
    domain: 'content',
    titleField: 'question',
    titleIsLocalized: true,
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['question', 'answer'],
    cacheTags: [CACHE_TAGS.faqs],
    listColumns: [
      { field: 'question', label: 'Question', type: 'localized', primary: true },
      { field: 'topic', label: 'Topic', type: 'badge' },
      { field: 'order', label: 'Order', type: 'number', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    fields: [
      { name: 'question', label: 'Question', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'answer', label: 'Answer', type: 'localizedRichtext', required: true, group: 'content', span: 2 },
      { name: 'topic', label: 'Topic', type: 'select', options: [
        { value: 'GENERAL', label: 'General' },
        { value: 'DONATIONS', label: 'Donations' },
        { value: 'VOLUNTEERING', label: 'Volunteering' },
        { value: 'PROGRAMS', label: 'Programmes' },
        { value: 'GOVERNANCE', label: 'Governance' },
      ], defaultValue: 'GENERAL', group: 'meta', span: 1 },
      simpleStatusField,
      orderField,
    ],
  },

  {
    name: 'milestones',
    model: 'milestone',
    label: 'Milestone',
    labelPlural: 'History timeline',
    icon: 'flag',
    group: 'Content',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'year', direction: 'asc' },
    searchFields: ['title', 'description'],
    cacheTags: [CACHE_TAGS.milestones],
    listColumns: [
      { field: 'year', label: 'Year', type: 'number' },
      { field: 'title', label: 'Milestone', type: 'localized', primary: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    fields: [
      { name: 'year', label: 'Year', type: 'number', required: true, min: 1900, max: 2100, group: 'content', span: 1 },
      { name: 'month', label: 'Month', type: 'number', min: 1, max: 12, group: 'content', span: 1 },
      { name: 'title', label: 'Title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'description', label: 'Description', type: 'localizedText', required: true, rows: 3, group: 'content', span: 2 },
      { name: 'imageId', label: 'Image', type: 'media', group: 'media', span: 2 },
      simpleStatusField,
      orderField,
    ],
  },

  {
    name: 'metrics',
    model: 'impactMetric',
    label: 'Impact figure',
    labelPlural: 'Impact figures',
    description: 'The numbers shown on the homepage and impact page.',
    icon: 'trending-up',
    group: 'Content',
    domain: 'content',
    titleField: 'label',
    titleIsLocalized: true,
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['key', 'label'],
    cacheTags: [CACHE_TAGS.metrics],
    listColumns: [
      { field: 'label', label: 'Figure', type: 'localized', primary: true },
      { field: 'value', label: 'Value', type: 'number' },
      { field: 'group', label: 'Group', type: 'badge', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    fields: [
      { name: 'key', label: 'Key', type: 'text', required: true, help: 'Unique identifier, e.g. people-reached.', group: 'content', span: 1 },
      { name: 'group', label: 'Group', type: 'select', options: [
        { value: 'HEADLINE', label: 'Headline (homepage)' },
        { value: 'PROGRAM', label: 'By programme' },
        { value: 'FINANCE', label: 'Finance' },
      ], defaultValue: 'HEADLINE', group: 'content', span: 1 },
      { name: 'label', label: 'Label', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'value', label: 'Value', type: 'number', required: true, group: 'content', span: 1 },
      { name: 'unit', label: 'Unit', type: 'text', placeholder: 'people', group: 'content', span: 1 },
      { name: 'prefix', label: 'Prefix', type: 'text', placeholder: '$', group: 'content', span: 1 },
      { name: 'suffix', label: 'Suffix', type: 'text', placeholder: '+', group: 'content', span: 1 },
      { name: 'year', label: 'Reporting year', type: 'number', min: 2000, max: 2100, group: 'meta', span: 1 },
      { name: 'note', label: 'Footnote', type: 'localizedText', rows: 2, group: 'meta', span: 2 },
      simpleStatusField,
      orderField,
    ],
  },

  {
    name: 'testimonials',
    model: 'testimonial',
    label: 'Testimonial',
    labelPlural: 'Testimonials',
    icon: 'quote',
    group: 'Content',
    domain: 'content',
    titleField: 'authorName',
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['authorName', 'quote'],
    cacheTags: [CACHE_TAGS.testimonials],
    listColumns: [
      { field: 'authorName', label: 'Person', type: 'text', primary: true },
      { field: 'quote', label: 'Quote', type: 'localized', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    fields: [
      { name: 'quote', label: 'Quote', type: 'localizedText', required: true, rows: 4, group: 'content', span: 2 },
      { name: 'authorName', label: 'Name', type: 'text', required: true, group: 'content', span: 1 },
      { name: 'authorRole', label: 'Role or description', type: 'localized', group: 'content', span: 1 },
      { name: 'photoId', label: 'Photo', type: 'media', group: 'media', span: 1 },
      { name: 'programId', label: 'Related programme', type: 'relation', relationTo: 'programs', group: 'meta', span: 1 },
      simpleStatusField,
      featuredField,
      orderField,
    ],
  },

  // ============================================================ People ======
  {
    name: 'team',
    model: 'teamMember',
    label: 'Team member',
    labelPlural: 'Team',
    icon: 'users',
    group: 'People',
    domain: 'content',
    titleField: 'name',
    titleIsLocalized: true,
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['name', 'role', 'slug', 'email'],
    cacheTags: [CACHE_TAGS.team],
    publicPath: () => `/about/team`,
    listColumns: [
      { field: 'name', label: 'Name', type: 'localized', primary: true },
      { field: 'role', label: 'Role', type: 'localized', hideOnMobile: true },
      { field: 'department', label: 'Department', type: 'badge', options: DEPARTMENT_OPTIONS },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    filters: [{ field: 'department', label: 'Department', options: DEPARTMENT_OPTIONS }],
    fields: [
      { name: 'name', label: 'Name', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'name', required: true, group: 'content', span: 2 },
      { name: 'role', label: 'Role', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'bio', label: 'Biography', type: 'localizedText', rows: 5, group: 'content', span: 2 },
      { name: 'photoId', label: 'Photograph', type: 'media', group: 'media', span: 2 },
      { name: 'department', label: 'Department', type: 'select', options: DEPARTMENT_OPTIONS, required: true, defaultValue: 'PROGRAMS', group: 'details', span: 1 },
      { name: 'isBoard', label: 'Board member', type: 'boolean', defaultValue: false, group: 'details', span: 1 },
      { name: 'email', label: 'Email', type: 'email', group: 'details', span: 1 },
      { name: 'phone', label: 'Phone', type: 'text', group: 'details', span: 1 },
      { name: 'linkedin', label: 'LinkedIn', type: 'url', group: 'details', span: 2 },
      simpleStatusField,
      orderField,
    ],
  },

  {
    name: 'partners',
    model: 'partner',
    label: 'Partner',
    labelPlural: 'Partners & donors',
    icon: 'handshake',
    group: 'People',
    domain: 'content',
    titleField: 'name',
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['name', 'slug'],
    cacheTags: [CACHE_TAGS.partners],
    listColumns: [
      { field: 'name', label: 'Partner', type: 'text', primary: true },
      { field: 'kind', label: 'Type', type: 'badge', options: PARTNER_KIND_OPTIONS },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    filters: [{ field: 'kind', label: 'Type', options: PARTNER_KIND_OPTIONS }],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'name', required: true, group: 'content', span: 2 },
      { name: 'description', label: 'Description', type: 'localizedText', rows: 3, group: 'content', span: 2 },
      { name: 'kind', label: 'Type', type: 'select', options: PARTNER_KIND_OPTIONS, required: true, defaultValue: 'IMPLEMENTING', group: 'details', span: 1 },
      { name: 'url', label: 'Website', type: 'url', group: 'details', span: 1 },
      { name: 'logoId', label: 'Logo', type: 'media', group: 'media', span: 2 },
      simpleStatusField,
      featuredField,
      orderField,
    ],
  },

  {
    name: 'users',
    model: 'user',
    label: 'User',
    labelPlural: 'Users',
    description: 'Accounts with access to this admin area.',
    icon: 'shield',
    group: 'People',
    domain: 'users',
    titleField: 'name',
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['name', 'email'],
    cacheTags: [],
    listColumns: [
      { field: 'name', label: 'Name', type: 'text', primary: true },
      { field: 'email', label: 'Email', type: 'email' },
      { field: 'role', label: 'Role', type: 'badge', options: ROLE_OPTIONS },
      { field: 'isActive', label: 'Active', type: 'boolean', hideOnMobile: true },
      { field: 'lastLoginAt', label: 'Last login', type: 'datetime', hideOnMobile: true },
    ],
    filters: [{ field: 'role', label: 'Role', options: ROLE_OPTIONS }],
    fields: [
      { name: 'name', label: 'Full name', type: 'text', required: true, group: 'content', span: 1 },
      { name: 'email', label: 'Email', type: 'email', required: true, group: 'content', span: 1 },
      { name: 'password', label: 'Password', type: 'password', help: 'Leave blank to keep the current password.', group: 'content', span: 2 },
      { name: 'role', label: 'Role', type: 'select', options: ROLE_OPTIONS, required: true, defaultValue: 'VIEWER', group: 'details', span: 1 },
      { name: 'isActive', label: 'Account active', type: 'boolean', defaultValue: true, group: 'details', span: 1 },
      { name: 'mustChangePassword', label: 'Require password change at next login', type: 'boolean', defaultValue: false, group: 'details', span: 2 },
      { name: 'jobTitle', label: 'Job title', type: 'localized', group: 'details', span: 2 },
      { name: 'bio', label: 'Biography', type: 'localizedText', rows: 4, group: 'details', span: 2 },
      { name: 'phone', label: 'Phone', type: 'text', group: 'details', span: 1 },
      { name: 'locale', label: 'Preferred language', type: 'select', options: [
        { value: 'en', label: 'English' },
        { value: 'ar', label: 'Arabic' },
        { value: 'fr', label: 'French' },
      ], defaultValue: 'en', group: 'details', span: 1 },
      { name: 'avatarId', label: 'Avatar', type: 'media', group: 'media', span: 2 },
    ],
  },

  // ======================================================== Engagement ======
  {
    name: 'messages',
    model: 'contactMessage',
    label: 'Message',
    labelPlural: 'Inbox',
    description: 'Enquiries sent through the contact form.',
    icon: 'inbox',
    group: 'Engagement',
    domain: 'submissions',
    titleField: 'subject',
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['name', 'email', 'subject', 'message'],
    disableCreate: true,
    cacheTags: [],
    listColumns: [
      { field: 'subject', label: 'Subject', type: 'text', primary: true },
      { field: 'name', label: 'From', type: 'text' },
      { field: 'topic', label: 'Topic', type: 'badge', options: MESSAGE_TOPIC_OPTIONS, hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: MESSAGE_STATUS_OPTIONS },
      { field: 'createdAt', label: 'Received', type: 'datetime', hideOnMobile: true },
    ],
    filters: [
      { field: 'status', label: 'Status', options: MESSAGE_STATUS_OPTIONS },
      { field: 'topic', label: 'Topic', options: MESSAGE_TOPIC_OPTIONS },
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'email', label: 'Email', type: 'email', readOnly: true, group: 'content', span: 1 },
      { name: 'phone', label: 'Phone', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'organization', label: 'Organisation', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'subject', label: 'Subject', type: 'text', readOnly: true, group: 'content', span: 2 },
      { name: 'message', label: 'Message', type: 'textarea', rows: 8, readOnly: true, group: 'content', span: 2 },
      { name: 'topic', label: 'Topic', type: 'select', options: MESSAGE_TOPIC_OPTIONS, group: 'meta', span: 1 },
      { name: 'status', label: 'Status', type: 'select', options: MESSAGE_STATUS_OPTIONS, required: true, defaultValue: 'NEW', group: 'meta', span: 1 },
      { name: 'handledById', label: 'Assigned to', type: 'relation', relationTo: 'users', group: 'meta', span: 1 },
      { name: 'internalNotes', label: 'Internal notes', type: 'textarea', rows: 4, help: 'Never shown to the sender.', group: 'internal', span: 2 },
    ],
  },

  {
    name: 'volunteers',
    model: 'volunteerApplication',
    label: 'Volunteer application',
    labelPlural: 'Volunteers',
    icon: 'heart',
    group: 'Engagement',
    domain: 'submissions',
    titleField: 'name',
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['name', 'email', 'phone', 'city'],
    disableCreate: true,
    cacheTags: [],
    listColumns: [
      { field: 'name', label: 'Name', type: 'text', primary: true },
      { field: 'email', label: 'Email', type: 'email', hideOnMobile: true },
      { field: 'governorate', label: 'Governorate', type: 'badge', options: governorateOptions, hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: VOLUNTEER_STATUS_OPTIONS },
      { field: 'createdAt', label: 'Applied', type: 'date', hideOnMobile: true },
    ],
    filters: [
      { field: 'status', label: 'Status', options: VOLUNTEER_STATUS_OPTIONS },
      { field: 'governorate', label: 'Governorate', options: governorateOptions },
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'email', label: 'Email', type: 'email', readOnly: true, group: 'content', span: 1 },
      { name: 'phone', label: 'Phone', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'dateOfBirth', label: 'Date of birth', type: 'date', readOnly: true, group: 'content', span: 1 },
      { name: 'governorate', label: 'Governorate', type: 'select', options: governorateOptions, readOnly: true, group: 'content', span: 1 },
      { name: 'city', label: 'City', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'occupation', label: 'Occupation', type: 'text', readOnly: true, group: 'content', span: 2 },
      { name: 'interests', label: 'Areas of interest', type: 'multiselect', options: VOLUNTEER_INTEREST_OPTIONS, readOnly: true, group: 'details', span: 2 },
      { name: 'availability', label: 'Availability', type: 'multiselect', options: AVAILABILITY_OPTIONS, readOnly: true, group: 'details', span: 2 },
      { name: 'skills', label: 'Skills', type: 'list', readOnly: true, group: 'details', span: 2 },
      { name: 'languages', label: 'Languages', type: 'list', readOnly: true, group: 'details', span: 2 },
      { name: 'motivation', label: 'Motivation', type: 'textarea', rows: 6, readOnly: true, group: 'details', span: 2 },
      { name: 'experienceNote', label: 'Previous experience', type: 'textarea', rows: 4, readOnly: true, group: 'details', span: 2 },
      { name: 'status', label: 'Status', type: 'select', options: VOLUNTEER_STATUS_OPTIONS, required: true, defaultValue: 'NEW', group: 'meta', span: 1 },
      { name: 'internalNotes', label: 'Internal notes', type: 'textarea', rows: 4, group: 'internal', span: 2 },
    ],
  },

  {
    name: 'jobs',
    model: 'job',
    label: 'Vacancy',
    labelPlural: 'Vacancies',
    icon: 'briefcase',
    group: 'Engagement',
    domain: 'content',
    titleField: 'title',
    titleIsLocalized: true,
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['title', 'department', 'slug'],
    cacheTags: [CACHE_TAGS.jobs],
    publicPath: (record) => `/get-involved/careers/${record.slug}`,
    listColumns: [
      { field: 'title', label: 'Position', type: 'localized', primary: true },
      { field: 'department', label: 'Department', type: 'text', hideOnMobile: true },
      { field: 'employment', label: 'Contract', type: 'badge', options: EMPLOYMENT_TYPE_OPTIONS, hideOnMobile: true },
      { field: 'deadline', label: 'Deadline', type: 'date' },
      { field: 'status', label: 'Status', type: 'badge', options: SIMPLE_STATUS_OPTIONS },
    ],
    filters: [
      { field: 'employment', label: 'Contract type', options: EMPLOYMENT_TYPE_OPTIONS },
      { field: 'status', label: 'Status', options: SIMPLE_STATUS_OPTIONS },
    ],
    fields: [
      { name: 'title', label: 'Position title', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', required: true, group: 'content', span: 2 },
      { name: 'department', label: 'Department', type: 'text', required: true, defaultValue: 'Programs', group: 'content', span: 1 },
      { name: 'employment', label: 'Contract type', type: 'select', options: EMPLOYMENT_TYPE_OPTIONS, required: true, defaultValue: 'FULL_TIME', group: 'content', span: 1 },
      { name: 'workMode', label: 'Work mode', type: 'select', options: WORK_MODE_OPTIONS, required: true, defaultValue: 'ON_SITE', group: 'content', span: 1 },
      { name: 'location', label: 'Location', type: 'localized', required: true, group: 'content', span: 1 },
      { name: 'governorate', label: 'Governorate', type: 'select', options: governorateOptions, group: 'content', span: 1 },
      { name: 'description', label: 'About the role', type: 'localizedRichtext', required: true, group: 'content', span: 2 },
      { name: 'responsibilities', label: 'Responsibilities', type: 'localizedRichtext', group: 'content', span: 2 },
      { name: 'requirements', label: 'Requirements', type: 'localizedRichtext', group: 'content', span: 2 },
      { name: 'benefits', label: 'What we offer', type: 'localizedRichtext', group: 'content', span: 2 },
      { name: 'salaryMin', label: 'Salary from', type: 'number', min: 0, group: 'details', span: 1 },
      { name: 'salaryMax', label: 'Salary to', type: 'number', min: 0, group: 'details', span: 1 },
      { name: 'currency', label: 'Currency', type: 'select', options: currencyOptions, defaultValue: 'USD', group: 'details', span: 1 },
      { name: 'salaryPeriod', label: 'Salary period', type: 'select', options: [
        { value: 'MONTH', label: 'Per month' },
        { value: 'YEAR', label: 'Per year' },
        { value: 'DAY', label: 'Per day' },
        { value: 'HOUR', label: 'Per hour' },
      ], defaultValue: 'MONTH', group: 'details', span: 1 },
      { name: 'deadline', label: 'Application deadline', type: 'date', group: 'details', span: 1 },
      { name: 'startDate', label: 'Expected start date', type: 'date', group: 'details', span: 1 },
      simpleStatusField,
      featuredField,
      ...seoFields(),
    ],
  },

  {
    name: 'applications',
    model: 'jobApplication',
    label: 'Job application',
    labelPlural: 'Job applications',
    icon: 'file-check',
    group: 'Engagement',
    domain: 'submissions',
    titleField: 'name',
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['name', 'email', 'phone'],
    disableCreate: true,
    cacheTags: [],
    listColumns: [
      { field: 'name', label: 'Applicant', type: 'text', primary: true },
      { field: 'email', label: 'Email', type: 'email', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: APPLICATION_STATUS_OPTIONS },
      { field: 'createdAt', label: 'Applied', type: 'date', hideOnMobile: true },
    ],
    filters: [
      { field: 'status', label: 'Status', options: APPLICATION_STATUS_OPTIONS },
      { field: 'jobId', label: 'Vacancy', relationTo: 'jobs' },
    ],
    fields: [
      { name: 'jobId', label: 'Vacancy', type: 'relation', relationTo: 'jobs', readOnly: true, group: 'content', span: 2 },
      { name: 'name', label: 'Name', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'email', label: 'Email', type: 'email', readOnly: true, group: 'content', span: 1 },
      { name: 'phone', label: 'Phone', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'portfolioUrl', label: 'Portfolio', type: 'url', readOnly: true, group: 'content', span: 1 },
      { name: 'cvUrl', label: 'CV', type: 'url', readOnly: true, group: 'media', span: 2 },
      { name: 'coverLetter', label: 'Cover letter', type: 'textarea', rows: 10, readOnly: true, group: 'content', span: 2 },
      { name: 'status', label: 'Status', type: 'select', options: APPLICATION_STATUS_OPTIONS, required: true, defaultValue: 'NEW', group: 'meta', span: 1 },
      { name: 'internalNotes', label: 'Internal notes', type: 'textarea', rows: 4, group: 'internal', span: 2 },
    ],
  },

  {
    name: 'registrations',
    model: 'eventRegistration',
    label: 'Event registration',
    labelPlural: 'Event registrations',
    icon: 'ticket',
    group: 'Engagement',
    domain: 'submissions',
    titleField: 'name',
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['name', 'email', 'organization'],
    disableCreate: true,
    cacheTags: [CACHE_TAGS.events],
    listColumns: [
      { field: 'name', label: 'Name', type: 'text', primary: true },
      { field: 'email', label: 'Email', type: 'email', hideOnMobile: true },
      { field: 'attendees', label: 'Seats', type: 'number' },
      { field: 'status', label: 'Status', type: 'badge' },
      { field: 'createdAt', label: 'Registered', type: 'date', hideOnMobile: true },
    ],
    filters: [{ field: 'eventId', label: 'Event', relationTo: 'events' }],
    fields: [
      { name: 'eventId', label: 'Event', type: 'relation', relationTo: 'events', readOnly: true, group: 'content', span: 2 },
      { name: 'name', label: 'Name', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'email', label: 'Email', type: 'email', readOnly: true, group: 'content', span: 1 },
      { name: 'phone', label: 'Phone', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'organization', label: 'Organisation', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'attendees', label: 'Number of seats', type: 'number', min: 1, group: 'content', span: 1 },
      { name: 'notes', label: 'Notes from registrant', type: 'textarea', rows: 3, readOnly: true, group: 'content', span: 2 },
      { name: 'status', label: 'Status', type: 'select', options: [
        { value: 'NEW', label: 'New' },
        { value: 'CONFIRMED', label: 'Confirmed' },
        { value: 'WAITLIST', label: 'Waiting list' },
        { value: 'CANCELLED', label: 'Cancelled' },
        { value: 'ATTENDED', label: 'Attended' },
      ], required: true, defaultValue: 'NEW', group: 'meta', span: 1 },
    ],
  },

  {
    name: 'donations',
    model: 'donation',
    label: 'Donation',
    labelPlural: 'Donations',
    icon: 'gift',
    group: 'Engagement',
    domain: 'donations',
    titleField: 'reference',
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['reference', 'donorName', 'email', 'receiptNo'],
    cacheTags: [],
    listColumns: [
      { field: 'reference', label: 'Reference', type: 'text', primary: true },
      { field: 'donorName', label: 'Donor', type: 'text' },
      { field: 'amount', label: 'Amount', type: 'currency' },
      { field: 'frequency', label: 'Frequency', type: 'badge', options: DONATION_FREQUENCY_OPTIONS, hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: DONATION_STATUS_OPTIONS },
      { field: 'createdAt', label: 'Date', type: 'date', hideOnMobile: true },
    ],
    filters: [
      { field: 'status', label: 'Status', options: DONATION_STATUS_OPTIONS },
      { field: 'method', label: 'Method', options: DONATION_METHOD_OPTIONS },
      { field: 'programId', label: 'Programme', relationTo: 'programs' },
    ],
    fields: [
      { name: 'reference', label: 'Reference', type: 'text', readOnly: true, group: 'content', span: 1 },
      { name: 'receiptNo', label: 'Receipt number', type: 'text', group: 'content', span: 1 },
      { name: 'donorName', label: 'Donor name', type: 'text', group: 'content', span: 1 },
      { name: 'email', label: 'Email', type: 'email', group: 'content', span: 1 },
      { name: 'phone', label: 'Phone', type: 'text', group: 'content', span: 1 },
      { name: 'country', label: 'Country', type: 'text', group: 'content', span: 1 },
      { name: 'amount', label: 'Amount', type: 'number', required: true, min: 0, step: 0.01, group: 'details', span: 1 },
      { name: 'currency', label: 'Currency', type: 'select', options: currencyOptions, defaultValue: 'USD', group: 'details', span: 1 },
      { name: 'frequency', label: 'Frequency', type: 'select', options: DONATION_FREQUENCY_OPTIONS, defaultValue: 'ONE_TIME', group: 'details', span: 1 },
      { name: 'method', label: 'Method', type: 'select', options: DONATION_METHOD_OPTIONS, defaultValue: 'BANK_TRANSFER', group: 'details', span: 1 },
      { name: 'programId', label: 'Designated programme', type: 'relation', relationTo: 'programs', group: 'details', span: 1 },
      { name: 'designation', label: 'Other designation', type: 'text', group: 'details', span: 1 },
      { name: 'status', label: 'Status', type: 'select', options: DONATION_STATUS_OPTIONS, required: true, defaultValue: 'PLEDGED', group: 'meta', span: 1 },
      { name: 'isAnonymous', label: 'Anonymous', type: 'boolean', defaultValue: false, group: 'meta', span: 1 },
      { name: 'wantsReceipt', label: 'Receipt requested', type: 'boolean', defaultValue: true, group: 'meta', span: 1 },
      { name: 'message', label: 'Donor message', type: 'textarea', rows: 3, readOnly: true, group: 'content', span: 2 },
      { name: 'internalNotes', label: 'Internal notes', type: 'textarea', rows: 4, group: 'internal', span: 2 },
    ],
  },

  {
    name: 'subscribers',
    model: 'subscriber',
    label: 'Subscriber',
    labelPlural: 'Newsletter',
    icon: 'mail',
    group: 'Engagement',
    domain: 'subscribers',
    titleField: 'email',
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['email', 'name'],
    cacheTags: [],
    listColumns: [
      { field: 'email', label: 'Email', type: 'email', primary: true },
      { field: 'name', label: 'Name', type: 'text', hideOnMobile: true },
      { field: 'locale', label: 'Language', type: 'badge', hideOnMobile: true },
      { field: 'status', label: 'Status', type: 'badge', options: SUBSCRIBER_STATUS_OPTIONS },
      { field: 'createdAt', label: 'Joined', type: 'date', hideOnMobile: true },
    ],
    filters: [{ field: 'status', label: 'Status', options: SUBSCRIBER_STATUS_OPTIONS }],
    fields: [
      { name: 'email', label: 'Email', type: 'email', required: true, group: 'content', span: 1 },
      { name: 'name', label: 'Name', type: 'text', group: 'content', span: 1 },
      { name: 'locale', label: 'Language', type: 'select', options: [
        { value: 'en', label: 'English' },
        { value: 'ar', label: 'Arabic' },
        { value: 'fr', label: 'French' },
      ], defaultValue: 'en', group: 'details', span: 1 },
      { name: 'status', label: 'Status', type: 'select', options: SUBSCRIBER_STATUS_OPTIONS, required: true, defaultValue: 'PENDING', group: 'meta', span: 1 },
      { name: 'source', label: 'Source', type: 'text', readOnly: true, group: 'meta', span: 1 },
    ],
  },

  // ============================================================== Site ======
  {
    name: 'navigation',
    model: 'navigationItem',
    label: 'Menu item',
    labelPlural: 'Navigation',
    description: 'Header, footer and utility menus.',
    icon: 'menu',
    group: 'Site',
    domain: 'navigation',
    titleField: 'label',
    titleIsLocalized: true,
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['href'],
    cacheTags: [CACHE_TAGS.navigation],
    perPage: 100,
    listColumns: [
      { field: 'label', label: 'Label', type: 'localized', primary: true },
      { field: 'href', label: 'Link', type: 'text' },
      { field: 'location', label: 'Menu', type: 'badge', options: NAV_LOCATION_OPTIONS },
      { field: 'order', label: 'Order', type: 'number', hideOnMobile: true },
      { field: 'visible', label: 'Visible', type: 'boolean', hideOnMobile: true },
    ],
    filters: [{ field: 'location', label: 'Menu', options: NAV_LOCATION_OPTIONS }],
    fields: [
      { name: 'label', label: 'Label', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'href', label: 'Link', type: 'text', required: true, help: 'Site-relative like /about, or a full URL.', group: 'content', span: 2 },
      { name: 'description', label: 'Description', type: 'localized', help: 'Shown in drop-down panels.', group: 'content', span: 2 },
      { name: 'location', label: 'Menu', type: 'select', options: NAV_LOCATION_OPTIONS, required: true, defaultValue: 'HEADER', group: 'meta', span: 1 },
      { name: 'parentId', label: 'Parent item', type: 'relation', relationTo: 'navigation', group: 'meta', span: 1 },
      orderField,
      { name: 'visible', label: 'Visible', type: 'boolean', defaultValue: true, group: 'meta', span: 1 },
      { name: 'newTab', label: 'Open in new tab', type: 'boolean', defaultValue: false, group: 'meta', span: 1 },
      { name: 'highlight', label: 'Highlight as a button', type: 'boolean', defaultValue: false, group: 'meta', span: 1 },
    ],
  },

  {
    name: 'announcements',
    model: 'announcement',
    label: 'Announcement',
    labelPlural: 'Announcement bar',
    icon: 'megaphone',
    group: 'Site',
    domain: 'content',
    titleField: 'message',
    titleIsLocalized: true,
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['href'],
    cacheTags: [CACHE_TAGS.announcement],
    listColumns: [
      { field: 'message', label: 'Message', type: 'localized', primary: true },
      { field: 'level', label: 'Level', type: 'badge' },
      { field: 'active', label: 'Active', type: 'boolean' },
      { field: 'endsAt', label: 'Ends', type: 'datetime', hideOnMobile: true },
    ],
    fields: [
      { name: 'message', label: 'Message', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'href', label: 'Link', type: 'text', group: 'content', span: 1 },
      { name: 'linkLabel', label: 'Link label', type: 'localized', group: 'content', span: 1 },
      { name: 'level', label: 'Level', type: 'select', options: [
        { value: 'info', label: 'Information' },
        { value: 'urgent', label: 'Urgent appeal' },
        { value: 'success', label: 'Good news' },
      ], defaultValue: 'info', group: 'meta', span: 1 },
      { name: 'active', label: 'Active', type: 'boolean', defaultValue: true, group: 'meta', span: 1 },
      { name: 'dismissible', label: 'Visitors can dismiss', type: 'boolean', defaultValue: true, group: 'meta', span: 1 },
      { name: 'startsAt', label: 'Show from', type: 'datetime', group: 'meta', span: 1 },
      { name: 'endsAt', label: 'Show until', type: 'datetime', group: 'meta', span: 1 },
    ],
  },

  {
    name: 'categories',
    model: 'category',
    label: 'Category',
    labelPlural: 'Categories',
    icon: 'folder',
    group: 'Site',
    domain: 'taxonomy',
    titleField: 'name',
    titleIsLocalized: true,
    defaultSort: { field: 'order', direction: 'asc' },
    searchFields: ['slug', 'name'],
    cacheTags: [CACHE_TAGS.categories, CACHE_TAGS.posts],
    listColumns: [
      { field: 'name', label: 'Category', type: 'localized', primary: true },
      { field: 'slug', label: 'Slug', type: 'text', hideOnMobile: true },
      { field: 'kind', label: 'Applies to', type: 'badge' },
      { field: 'order', label: 'Order', type: 'number', hideOnMobile: true },
    ],
    filters: [{ field: 'kind', label: 'Applies to', options: [
      { value: 'POST', label: 'Articles' },
      { value: 'PROJECT', label: 'Projects' },
      { value: 'RESOURCE', label: 'Publications' },
      { value: 'EVENT', label: 'Events' },
    ] }],
    fields: [
      { name: 'name', label: 'Name', type: 'localized', required: true, group: 'content', span: 2 },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'name', required: true, group: 'content', span: 2 },
      { name: 'description', label: 'Description', type: 'localizedText', rows: 3, group: 'content', span: 2 },
      { name: 'kind', label: 'Applies to', type: 'select', options: [
        { value: 'POST', label: 'Articles' },
        { value: 'PROJECT', label: 'Projects' },
        { value: 'RESOURCE', label: 'Publications' },
        { value: 'EVENT', label: 'Events' },
      ], required: true, defaultValue: 'POST', group: 'meta', span: 1 },
      { name: 'color', label: 'Colour', type: 'color', defaultValue: '#0E3B2E', group: 'meta', span: 1 },
      { name: 'parentId', label: 'Parent category', type: 'relation', relationTo: 'categories', group: 'meta', span: 1 },
      orderField,
      { name: 'metaTitle', label: 'Meta title', type: 'text', group: 'seo', span: 2 },
      { name: 'metaDescription', label: 'Meta description', type: 'textarea', rows: 3, group: 'seo', span: 2 },
    ],
  },

  {
    name: 'redirects',
    model: 'redirect',
    label: 'Redirect',
    labelPlural: 'Redirects',
    description: 'Keeps old URLs working after content is moved or renamed.',
    icon: 'shuffle',
    group: 'Site',
    domain: 'settings',
    titleField: 'source',
    defaultSort: { field: 'createdAt', direction: 'desc' },
    searchFields: ['source', 'destination'],
    cacheTags: [],
    listColumns: [
      { field: 'source', label: 'From', type: 'text', primary: true },
      { field: 'destination', label: 'To', type: 'text' },
      { field: 'permanent', label: '301', type: 'boolean', hideOnMobile: true },
      { field: 'hits', label: 'Hits', type: 'number', hideOnMobile: true },
    ],
    fields: [
      { name: 'source', label: 'From path', type: 'text', required: true, placeholder: '/old-page', group: 'content', span: 1 },
      { name: 'destination', label: 'To path or URL', type: 'text', required: true, placeholder: '/new-page', group: 'content', span: 1 },
      { name: 'permanent', label: 'Permanent (301)', type: 'boolean', defaultValue: true, help: 'Use 302 only for temporary moves.', group: 'meta', span: 1 },
      { name: 'note', label: 'Note', type: 'text', group: 'meta', span: 2 },
    ],
  },
]

const BY_NAME = new Map(RESOURCES.map((resource) => [resource.name, resource]))

export function getResource(name: string): ResourceConfig | undefined {
  return BY_NAME.get(name)
}

export function resourcesInGroup(group: ResourceConfig['group']): ResourceConfig[] {
  return RESOURCES.filter((resource) => resource.group === group)
}

export const RESOURCE_GROUPS: ResourceConfig['group'][] = ['Content', 'People', 'Engagement', 'Site']

/** Fields grouped for the tabbed form layout, in display order. */
export const FIELD_GROUP_LABELS: Record<FieldGroup, string> = {
  content: 'Content',
  details: 'Details',
  media: 'Media',
  meta: 'Publishing',
  seo: 'Search & sharing',
  internal: 'Internal',
}

export const FIELD_GROUP_ORDER: FieldGroup[] = ['content', 'details', 'media', 'meta', 'seo', 'internal']

export { mediaFolderOptions, governorateOptions }
