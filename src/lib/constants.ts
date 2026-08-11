/**
 * Single source of truth for every "enum-like" column in the schema.
 *
 * Prisma enums are unavailable on SQLite, so these constants are what the Zod
 * schemas, the admin forms and the seed script all validate against. Adding a
 * value here immediately makes it selectable in the admin UI.
 */

import type { LocalizedString } from './i18n/localized'

export type Option<T extends string = string> = {
  value: T
  label: string
  /** Optional tone used by status badges in the admin tables. */
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info'
  description?: string
}

const options = <T extends string>(list: readonly Option<T>[]) => list

// --- Access control --------------------------------------------------------

export const ROLES = ['OWNER', 'ADMIN', 'EDITOR', 'AUTHOR', 'MODERATOR', 'VIEWER'] as const
export type Role = (typeof ROLES)[number]

export const ROLE_OPTIONS = options<Role>([
  { value: 'OWNER', label: 'Owner', description: 'Unrestricted access, including user management and settings.' },
  { value: 'ADMIN', label: 'Administrator', description: 'Manages all content, submissions, users and settings.' },
  { value: 'EDITOR', label: 'Editor', description: 'Creates and publishes any content; cannot manage users.' },
  { value: 'AUTHOR', label: 'Author', description: 'Writes and edits their own content; cannot publish.' },
  { value: 'MODERATOR', label: 'Moderator', description: 'Handles inbox, applications and donations only.' },
  { value: 'VIEWER', label: 'Viewer', description: 'Read-only access to the dashboard.' },
])

/** Higher number wins. Used for "can this user act on that user" checks. */
export const ROLE_RANK: Record<Role, number> = {
  OWNER: 60,
  ADMIN: 50,
  EDITOR: 40,
  AUTHOR: 30,
  MODERATOR: 20,
  VIEWER: 10,
}

// --- Content lifecycle -----------------------------------------------------

export const CONTENT_STATUSES = ['DRAFT', 'REVIEW', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'] as const
export type ContentStatus = (typeof CONTENT_STATUSES)[number]

export const CONTENT_STATUS_OPTIONS = options<ContentStatus>([
  { value: 'DRAFT', label: 'Draft', tone: 'neutral' },
  { value: 'REVIEW', label: 'In review', tone: 'warning' },
  { value: 'SCHEDULED', label: 'Scheduled', tone: 'info' },
  { value: 'PUBLISHED', label: 'Published', tone: 'success' },
  { value: 'ARCHIVED', label: 'Archived', tone: 'neutral' },
])

/** Simplified lifecycle for records that are either live or hidden. */
export const SIMPLE_STATUSES = ['PUBLISHED', 'DRAFT', 'ARCHIVED'] as const
export const SIMPLE_STATUS_OPTIONS = options([
  { value: 'PUBLISHED', label: 'Published', tone: 'success' as const },
  { value: 'DRAFT', label: 'Hidden', tone: 'neutral' as const },
  { value: 'ARCHIVED', label: 'Archived', tone: 'neutral' as const },
])

// --- Editorial -------------------------------------------------------------

export const POST_KINDS = ['NEWS', 'STORY', 'BLOG', 'PRESS'] as const
export type PostKind = (typeof POST_KINDS)[number]

export const POST_KIND_OPTIONS = options<PostKind>([
  { value: 'NEWS', label: 'News', description: 'Organisational updates and field reports.' },
  { value: 'STORY', label: 'Impact story', description: 'First-person accounts from the communities we serve.' },
  { value: 'BLOG', label: 'Analysis', description: 'Opinion and technical commentary from our teams.' },
  { value: 'PRESS', label: 'Press release', description: 'Statements issued to media outlets.' },
])

export const CATEGORY_KINDS = ['POST', 'PROJECT', 'RESOURCE', 'EVENT'] as const
export type CategoryKind = (typeof CATEGORY_KINDS)[number]

// --- Projects --------------------------------------------------------------

export const PROJECT_PHASES = ['PLANNED', 'ONGOING', 'COMPLETED', 'SUSPENDED'] as const
export type ProjectPhase = (typeof PROJECT_PHASES)[number]

export const PROJECT_PHASE_OPTIONS = options<ProjectPhase>([
  { value: 'PLANNED', label: 'Planned', tone: 'info' },
  { value: 'ONGOING', label: 'Ongoing', tone: 'success' },
  { value: 'COMPLETED', label: 'Completed', tone: 'neutral' },
  { value: 'SUSPENDED', label: 'Suspended', tone: 'warning' },
])

// --- Events ----------------------------------------------------------------

export const EVENT_KINDS = [
  'FORUM',
  'TRAINING',
  'FUNDRAISER',
  'CAMPAIGN',
  'VOLUNTEER_DAY',
  'CONFERENCE',
  'DISTRIBUTION',
] as const
export type EventKind = (typeof EVENT_KINDS)[number]

export const EVENT_KIND_OPTIONS = options<EventKind>([
  { value: 'FORUM', label: 'Community forum' },
  { value: 'TRAINING', label: 'Training' },
  { value: 'FUNDRAISER', label: 'Fundraiser' },
  { value: 'CAMPAIGN', label: 'Campaign' },
  { value: 'VOLUNTEER_DAY', label: 'Volunteer day' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'DISTRIBUTION', label: 'Aid distribution' },
])

export const REGISTRATION_STATUSES = ['NEW', 'CONFIRMED', 'WAITLIST', 'CANCELLED', 'ATTENDED'] as const

// --- People ----------------------------------------------------------------

export const DEPARTMENTS = [
  'LEADERSHIP',
  'BOARD',
  'PROGRAMS',
  'OPERATIONS',
  'FINANCE',
  'COMMUNICATIONS',
  'FIELD',
  'ADVISORY',
] as const
export type Department = (typeof DEPARTMENTS)[number]

export const DEPARTMENT_OPTIONS = options<Department>([
  { value: 'BOARD', label: 'Board of Trustees' },
  { value: 'LEADERSHIP', label: 'Executive leadership' },
  { value: 'PROGRAMS', label: 'Programmes' },
  { value: 'OPERATIONS', label: 'Operations & logistics' },
  { value: 'FINANCE', label: 'Finance & compliance' },
  { value: 'COMMUNICATIONS', label: 'Communications' },
  { value: 'FIELD', label: 'Field teams' },
  { value: 'ADVISORY', label: 'Advisory council' },
])

export const PARTNER_KINDS = [
  'DONOR',
  'UN_AGENCY',
  'INSTITUTIONAL',
  'IMPLEMENTING',
  'CORPORATE',
  'ACADEMIC',
  'NETWORK',
] as const
export type PartnerKind = (typeof PARTNER_KINDS)[number]

export const PARTNER_KIND_OPTIONS = options<PartnerKind>([
  { value: 'DONOR', label: 'Institutional donor' },
  { value: 'UN_AGENCY', label: 'UN agency' },
  { value: 'INSTITUTIONAL', label: 'Government & institutional' },
  { value: 'IMPLEMENTING', label: 'Implementing partner' },
  { value: 'CORPORATE', label: 'Corporate supporter' },
  { value: 'ACADEMIC', label: 'Academic & research' },
  { value: 'NETWORK', label: 'Network & coalition' },
])

// --- Resources -------------------------------------------------------------

export const RESOURCE_KINDS = [
  'ANNUAL_REPORT',
  'FINANCIAL',
  'POLICY',
  'RESEARCH',
  'NEWSLETTER',
  'FACTSHEET',
  'MEDIA_KIT',
] as const
export type ResourceKind = (typeof RESOURCE_KINDS)[number]

export const RESOURCE_KIND_OPTIONS = options<ResourceKind>([
  { value: 'ANNUAL_REPORT', label: 'Annual report' },
  { value: 'FINANCIAL', label: 'Audited financials' },
  { value: 'POLICY', label: 'Policy & safeguarding' },
  { value: 'RESEARCH', label: 'Research & assessment' },
  { value: 'NEWSLETTER', label: 'Newsletter' },
  { value: 'FACTSHEET', label: 'Factsheet' },
  { value: 'MEDIA_KIT', label: 'Media kit' },
])

// --- Careers ---------------------------------------------------------------

export const EMPLOYMENT_TYPES = [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'CONSULTANCY',
  'INTERNSHIP',
  'VOLUNTEER',
] as const
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number]

export const EMPLOYMENT_TYPE_OPTIONS = options<EmploymentType>([
  { value: 'FULL_TIME', label: 'Full time' },
  { value: 'PART_TIME', label: 'Part time' },
  { value: 'CONTRACT', label: 'Fixed-term contract' },
  { value: 'CONSULTANCY', label: 'Consultancy' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'VOLUNTEER', label: 'Volunteer role' },
])

/** schema.org employmentType values, mapped for JobPosting structured data. */
export const SCHEMA_EMPLOYMENT_TYPE: Record<EmploymentType, string> = {
  FULL_TIME: 'FULL_TIME',
  PART_TIME: 'PART_TIME',
  CONTRACT: 'CONTRACTOR',
  CONSULTANCY: 'CONTRACTOR',
  INTERNSHIP: 'INTERN',
  VOLUNTEER: 'VOLUNTEER',
}

export const WORK_MODES = ['ON_SITE', 'HYBRID', 'REMOTE'] as const
export const WORK_MODE_OPTIONS = options([
  { value: 'ON_SITE', label: 'On site' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'REMOTE', label: 'Remote' },
])

export const APPLICATION_STATUSES = [
  'NEW',
  'SCREENING',
  'INTERVIEW',
  'OFFER',
  'HIRED',
  'REJECTED',
  'WITHDRAWN',
] as const

export const APPLICATION_STATUS_OPTIONS = options([
  { value: 'NEW', label: 'New', tone: 'info' as const },
  { value: 'SCREENING', label: 'Screening', tone: 'warning' as const },
  { value: 'INTERVIEW', label: 'Interview', tone: 'warning' as const },
  { value: 'OFFER', label: 'Offer', tone: 'success' as const },
  { value: 'HIRED', label: 'Hired', tone: 'success' as const },
  { value: 'REJECTED', label: 'Not selected', tone: 'neutral' as const },
  { value: 'WITHDRAWN', label: 'Withdrawn', tone: 'neutral' as const },
])

export const VOLUNTEER_STATUSES = [
  'NEW',
  'REVIEWING',
  'INTERVIEW',
  'ACCEPTED',
  'ACTIVE',
  'DECLINED',
  'INACTIVE',
] as const

export const VOLUNTEER_STATUS_OPTIONS = options([
  { value: 'NEW', label: 'New', tone: 'info' as const },
  { value: 'REVIEWING', label: 'Reviewing', tone: 'warning' as const },
  { value: 'INTERVIEW', label: 'Interview', tone: 'warning' as const },
  { value: 'ACCEPTED', label: 'Accepted', tone: 'success' as const },
  { value: 'ACTIVE', label: 'Active volunteer', tone: 'success' as const },
  { value: 'DECLINED', label: 'Declined', tone: 'neutral' as const },
  { value: 'INACTIVE', label: 'Inactive', tone: 'neutral' as const },
])

export const VOLUNTEER_INTERESTS = [
  'EMERGENCY_RESPONSE',
  'EDUCATION',
  'HEALTH',
  'FOOD_SECURITY',
  'SHELTER',
  'PSYCHOSOCIAL',
  'LOGISTICS',
  'TRANSLATION',
  'FUNDRAISING',
  'COMMUNICATIONS',
  'DATA',
  'LEGAL',
] as const

export const VOLUNTEER_INTEREST_OPTIONS = options([
  { value: 'EMERGENCY_RESPONSE', label: 'Emergency response' },
  { value: 'EDUCATION', label: 'Education & tutoring' },
  { value: 'HEALTH', label: 'Health & first aid' },
  { value: 'FOOD_SECURITY', label: 'Food security' },
  { value: 'SHELTER', label: 'Shelter & rehabilitation' },
  { value: 'PSYCHOSOCIAL', label: 'Psychosocial support' },
  { value: 'LOGISTICS', label: 'Logistics & warehousing' },
  { value: 'TRANSLATION', label: 'Translation & interpretation' },
  { value: 'FUNDRAISING', label: 'Fundraising' },
  { value: 'COMMUNICATIONS', label: 'Media & communications' },
  { value: 'DATA', label: 'Data & monitoring' },
  { value: 'LEGAL', label: 'Legal aid' },
])

export const AVAILABILITY_OPTIONS = options([
  { value: 'WEEKDAYS', label: 'Weekdays' },
  { value: 'WEEKENDS', label: 'Weekends' },
  { value: 'EVENINGS', label: 'Evenings' },
  { value: 'ON_CALL', label: 'On call (emergencies)' },
  { value: 'REMOTE_ONLY', label: 'Remote only' },
])

// --- Inbox -----------------------------------------------------------------

export const MESSAGE_TOPICS = [
  'GENERAL',
  'PARTNERSHIP',
  'MEDIA',
  'DONATION',
  'VOLUNTEER',
  'COMPLAINT',
  'OTHER',
] as const

export const MESSAGE_TOPIC_OPTIONS = options([
  { value: 'GENERAL', label: 'General enquiry' },
  { value: 'PARTNERSHIP', label: 'Partnership proposal' },
  { value: 'MEDIA', label: 'Media & press' },
  { value: 'DONATION', label: 'Donations' },
  { value: 'VOLUNTEER', label: 'Volunteering' },
  { value: 'COMPLAINT', label: 'Complaint or safeguarding concern' },
  { value: 'OTHER', label: 'Something else' },
])

export const MESSAGE_STATUSES = ['NEW', 'READ', 'IN_PROGRESS', 'ANSWERED', 'SPAM', 'CLOSED'] as const

export const MESSAGE_STATUS_OPTIONS = options([
  { value: 'NEW', label: 'New', tone: 'info' as const },
  { value: 'READ', label: 'Read', tone: 'neutral' as const },
  { value: 'IN_PROGRESS', label: 'In progress', tone: 'warning' as const },
  { value: 'ANSWERED', label: 'Answered', tone: 'success' as const },
  { value: 'SPAM', label: 'Spam', tone: 'danger' as const },
  { value: 'CLOSED', label: 'Closed', tone: 'neutral' as const },
])

export const SUBSCRIBER_STATUSES = ['PENDING', 'ACTIVE', 'UNSUBSCRIBED', 'BOUNCED'] as const

export const SUBSCRIBER_STATUS_OPTIONS = options([
  { value: 'PENDING', label: 'Pending confirmation', tone: 'warning' as const },
  { value: 'ACTIVE', label: 'Subscribed', tone: 'success' as const },
  { value: 'UNSUBSCRIBED', label: 'Unsubscribed', tone: 'neutral' as const },
  { value: 'BOUNCED', label: 'Bounced', tone: 'danger' as const },
])

// --- Fundraising -----------------------------------------------------------

export const DONATION_STATUSES = [
  'PLEDGED',
  'PENDING',
  'COMPLETED',
  'FAILED',
  'REFUNDED',
  'CANCELLED',
] as const

export const DONATION_STATUS_OPTIONS = options([
  { value: 'PLEDGED', label: 'Pledged', tone: 'info' as const },
  { value: 'PENDING', label: 'Awaiting transfer', tone: 'warning' as const },
  { value: 'COMPLETED', label: 'Received', tone: 'success' as const },
  { value: 'FAILED', label: 'Failed', tone: 'danger' as const },
  { value: 'REFUNDED', label: 'Refunded', tone: 'neutral' as const },
  { value: 'CANCELLED', label: 'Cancelled', tone: 'neutral' as const },
])

export const DONATION_FREQUENCIES = ['ONE_TIME', 'MONTHLY', 'QUARTERLY', 'ANNUAL'] as const

export const DONATION_FREQUENCY_OPTIONS = options([
  { value: 'ONE_TIME', label: 'One-off gift' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'QUARTERLY', label: 'Quarterly' },
  { value: 'ANNUAL', label: 'Annual' },
])

export const DONATION_METHODS = [
  'CARD',
  'BANK_TRANSFER',
  'WHISH',
  'OMT',
  'CASH',
  'IN_KIND',
  'OTHER',
] as const

export const DONATION_METHOD_OPTIONS = options([
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'CARD', label: 'Debit / credit card' },
  { value: 'WHISH', label: 'Whish Money' },
  { value: 'OMT', label: 'OMT' },
  { value: 'CASH', label: 'Cash at our offices' },
  { value: 'IN_KIND', label: 'In-kind contribution' },
  { value: 'OTHER', label: 'Other' },
])

export const CURRENCIES = ['USD', 'LBP', 'EUR', 'GBP'] as const

// --- Navigation ------------------------------------------------------------

export const NAV_LOCATIONS = [
  'HEADER',
  'FOOTER_PROGRAMS',
  'FOOTER_ABOUT',
  'FOOTER_ENGAGE',
  'LEGAL',
  'TOPBAR',
] as const
export type NavLocation = (typeof NAV_LOCATIONS)[number]

export const NAV_LOCATION_OPTIONS = options<NavLocation>([
  { value: 'HEADER', label: 'Main navigation' },
  { value: 'TOPBAR', label: 'Utility bar' },
  { value: 'FOOTER_PROGRAMS', label: 'Footer — Our work' },
  { value: 'FOOTER_ABOUT', label: 'Footer — About' },
  { value: 'FOOTER_ENGAGE', label: 'Footer — Get involved' },
  { value: 'LEGAL', label: 'Footer — Legal' },
])

// --- Lebanon geography -----------------------------------------------------

export type Governorate = {
  key: string
  name: LocalizedString
  /** Approximate centroid, used for the map marker fallback. */
  lat: number
  lng: number
}

export const GOVERNORATES: Governorate[] = [
  { key: 'BEIRUT', name: { en: 'Beirut', ar: 'بيروت', fr: 'Beyrouth' }, lat: 33.8938, lng: 35.5018 },
  { key: 'MOUNT_LEBANON', name: { en: 'Mount Lebanon', ar: 'جبل لبنان', fr: 'Mont-Liban' }, lat: 33.8, lng: 35.6 },
  { key: 'NORTH', name: { en: 'North Lebanon', ar: 'لبنان الشمالي', fr: 'Liban-Nord' }, lat: 34.4367, lng: 35.8497 },
  { key: 'AKKAR', name: { en: 'Akkar', ar: 'عكار', fr: 'Akkar' }, lat: 34.5386, lng: 36.0806 },
  { key: 'BEKAA', name: { en: 'Beqaa', ar: 'البقاع', fr: 'Békaa' }, lat: 33.8463, lng: 35.9019 },
  { key: 'BAALBEK_HERMEL', name: { en: 'Baalbek-Hermel', ar: 'بعلبك الهرمل', fr: 'Baalbek-Hermel' }, lat: 34.0058, lng: 36.2181 },
  { key: 'SOUTH', name: { en: 'South Lebanon', ar: 'لبنان الجنوبي', fr: 'Liban-Sud' }, lat: 33.2704, lng: 35.2038 },
  { key: 'NABATIEH', name: { en: 'Nabatieh', ar: 'النبطية', fr: 'Nabatieh' }, lat: 33.3789, lng: 35.4839 },
]

export const GOVERNORATE_KEYS = GOVERNORATES.map((g) => g.key)

export function governorateByKey(key: string | null | undefined): Governorate | undefined {
  if (!key) return undefined
  return GOVERNORATES.find((g) => g.key === key)
}

// --- UN Sustainable Development Goals --------------------------------------

export const SDGS: Record<number, { label: string; color: string }> = {
  1: { label: 'No poverty', color: '#E5243B' },
  2: { label: 'Zero hunger', color: '#DDA63A' },
  3: { label: 'Good health and well-being', color: '#4C9F38' },
  4: { label: 'Quality education', color: '#C5192D' },
  5: { label: 'Gender equality', color: '#FF3A21' },
  6: { label: 'Clean water and sanitation', color: '#26BDE2' },
  7: { label: 'Affordable and clean energy', color: '#FCC30B' },
  8: { label: 'Decent work and economic growth', color: '#A21942' },
  9: { label: 'Industry, innovation and infrastructure', color: '#FD6925' },
  10: { label: 'Reduced inequalities', color: '#DD1367' },
  11: { label: 'Sustainable cities and communities', color: '#FD9D24' },
  12: { label: 'Responsible consumption and production', color: '#BF8B2E' },
  13: { label: 'Climate action', color: '#3F7E44' },
  14: { label: 'Life below water', color: '#0A97D9' },
  15: { label: 'Life on land', color: '#56C02B' },
  16: { label: 'Peace, justice and strong institutions', color: '#00689D' },
  17: { label: 'Partnerships for the goals', color: '#19486A' },
}

// --- Misc ------------------------------------------------------------------

export const SETTING_GROUPS = [
  'general',
  'contact',
  'social',
  'seo',
  'donation',
  'appearance',
  'legal',
] as const

export const MEDIA_FOLDERS = [
  'general',
  'programs',
  'projects',
  'news',
  'events',
  'team',
  'partners',
  'gallery',
  'documents',
  'branding',
] as const

/** Extensions accepted by the upload endpoint, mapped to their MIME types. */
export const ALLOWED_UPLOAD_TYPES: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/avif': ['.avif'],
  'image/gif': ['.gif'],
  'image/svg+xml': ['.svg'],
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
}

export function labelFor(list: readonly Option[], value: string | null | undefined): string {
  if (!value) return '—'
  return list.find((option) => option.value === value)?.label ?? value
}

export function toneFor(list: readonly Option[], value: string | null | undefined): Option['tone'] {
  return list.find((option) => option.value === value)?.tone ?? 'neutral'
}
