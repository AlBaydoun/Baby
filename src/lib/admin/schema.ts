import { z } from 'zod'

import { prisma } from '@/lib/db'
import { LOCALES } from '@/lib/i18n/config'
import { parseList, parseLocalized, serializeLocalized } from '@/lib/i18n/localized'
import { slugify } from '@/lib/utils'
import type { FieldConfig, ResourceConfig } from './resources'

/**
 * Turns a resource definition into a Zod schema, a Prisma payload and a
 * form-ready record.
 *
 * The schemas produced here output *storage* representations directly:
 * localized fields come out as JSON strings, dates as `Date`, lists as JSON
 * arrays-in-strings. That means a validated body can be handed to Prisma with
 * no further massaging, and there is exactly one place where the encoding of a
 * column is decided.
 */

// --- Prisma delegate access -----------------------------------------------

type Delegate = {
  findMany: (args?: unknown) => Promise<unknown[]>
  findUnique: (args: unknown) => Promise<unknown>
  findFirst: (args: unknown) => Promise<unknown>
  create: (args: unknown) => Promise<unknown>
  update: (args: unknown) => Promise<unknown>
  delete: (args: unknown) => Promise<unknown>
  count: (args?: unknown) => Promise<number>
}

/**
 * Resolves `prisma.<model>` from the string in the registry.
 *
 * The cast is contained here rather than spread through the route handlers, and
 * the guard means an unknown model name fails loudly at the boundary instead of
 * producing `undefined.findMany is not a function` three frames deeper.
 */
export function getDelegate(model: string): Delegate {
  const delegate = (prisma as unknown as Record<string, Delegate | undefined>)[model]
  if (!delegate || typeof delegate.findMany !== 'function') {
    throw new Error(`Unknown Prisma model "${model}"`)
  }
  return delegate
}

// --- Primitive coercions ---------------------------------------------------

const emptyToNull = (value: unknown) =>
  value === '' || value === undefined ? null : value

const booleanSchema = z.preprocess((value) => {
  if (typeof value === 'boolean') return value
  if (value === 'true' || value === 'on' || value === 1 || value === '1') return true
  if (value === 'false' || value === 'off' || value === 0 || value === '0') return false
  return value
}, z.boolean())

const dateSchema = z.preprocess((value) => {
  if (value === '' || value === null || value === undefined) return null
  if (value instanceof Date) return value
  const date = new Date(String(value))
  return Number.isNaN(date.getTime()) ? null : date
}, z.date().nullable())

/**
 * Accepts either a plain string or a `{ en, ar, fr }` object and always stores
 * the JSON form, so content entered before a language existed keeps working.
 */
const localizedSchema = (required: boolean) =>
  z.preprocess(
    (value) => {
      if (value === null || value === undefined) return {}
      if (typeof value === 'string') {
        const trimmed = value.trim()
        if (!trimmed) return {}
        return trimmed.startsWith('{') ? parseLocalized(trimmed) : { en: value }
      }
      return value
    },
    z
      .object(Object.fromEntries(LOCALES.map((locale) => [locale, z.string().optional()])))
      .partial()
      .refine(
        (value) => !required || LOCALES.some((locale) => (value as Record<string, string>)[locale]?.trim()),
        { message: 'Provide this in at least one language' },
      )
      .transform((value) => serializeLocalized(value as Record<string, string>)),
  )

/** Comma-separated text or a real array; stored as a JSON array string. */
const listSchema = z.preprocess(
  (value) => {
    if (Array.isArray(value)) return value
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (!trimmed) return []
      if (trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed)
          if (Array.isArray(parsed)) return parsed
        } catch {
          /* fall through to splitting */
        }
      }
      return trimmed.split(',').map((entry) => entry.trim()).filter(Boolean)
    }
    return []
  },
  z.array(z.union([z.string(), z.number()])).transform((value) => JSON.stringify(value)),
)

/** Free-form JSON columns: accept an object/array or a JSON string. */
const jsonSchema = z.preprocess(
  (value) => {
    if (value === '' || value === null || value === undefined) return null
    if (typeof value === 'string') {
      try {
        return JSON.parse(value)
      } catch {
        return Symbol.for('invalid-json')
      }
    }
    return value
  },
  z
    .unknown()
    .refine((value) => value !== Symbol.for('invalid-json'), { message: 'Not valid JSON' })
    .transform((value) => (value === null ? null : JSON.stringify(value))),
)

function enumSchema(field: FieldConfig) {
  const values = (field.options ?? []).map((option) => option.value)
  if (values.length === 0) return z.string()
  return z.enum(values as [string, ...string[]])
}

// --- Field → schema --------------------------------------------------------

function fieldSchema(field: FieldConfig): z.ZodTypeAny {
  const required = field.required === true

  switch (field.type) {
    case 'localized':
    case 'localizedText':
    case 'localizedRichtext':
      return localizedSchema(required)

    case 'number': {
      let schema = z.coerce.number()
      if (field.min !== undefined) schema = schema.min(field.min)
      if (field.max !== undefined) schema = schema.max(field.max)
      return required ? schema : z.preprocess(emptyToNull, schema.nullable())
    }

    case 'boolean':
      return booleanSchema.default(Boolean(field.defaultValue))

    case 'date':
    case 'datetime':
      return required ? dateSchema.refine((value) => value !== null, { message: 'Required' }) : dateSchema

    case 'select':
      return required
        ? enumSchema(field)
        : z.preprocess(emptyToNull, enumSchema(field).nullable())

    case 'multiselect':
    case 'mediaList':
    case 'list':
      return listSchema

    case 'json':
      return jsonSchema

    case 'email': {
      const schema = z.string().email('Enter a valid email address').max(320)
      return required ? schema : z.preprocess(emptyToNull, schema.nullable())
    }

    case 'url': {
      const schema = z.string().url('Enter a valid URL').max(2048)
      return required ? schema : z.preprocess(emptyToNull, schema.nullable())
    }

    case 'slug': {
      const schema = z
        .string()
        .min(1, 'Required')
        .max(96)
        .transform((value) => slugify(value))
        .refine((value) => value.length > 0, { message: 'Could not build a slug from that' })
      return required ? schema : z.preprocess(emptyToNull, schema.nullable())
    }

    case 'media':
    case 'relation':
      // Foreign keys are opaque ids; existence is checked by the database.
      return z.preprocess(emptyToNull, z.string().min(1).max(64).nullable())

    case 'color': {
      const schema = z.string().regex(/^#[0-9a-fA-F]{3,8}$/, 'Use a hex colour like #0E3B2E')
      return required ? schema : z.preprocess(emptyToNull, schema.nullable())
    }

    case 'password':
      return z.preprocess(emptyToNull, z.string().min(10, 'Use at least 10 characters').nullable())

    case 'textarea':
    case 'richtext':
    case 'text':
    default: {
      const schema = z.string().max(field.type === 'text' ? 500 : 200_000)
      return required
        ? schema.min(1, 'Required')
        : z.preprocess(emptyToNull, schema.nullable())
    }
  }
}

/** Full schema for a create request. */
export function createSchema(config: ResourceConfig) {
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const field of config.fields) {
    shape[field.name] = field.required ? fieldSchema(field) : fieldSchema(field).optional()
  }
  return z.object(shape).strip()
}

/** Every field optional — a PATCH body only carries what changed. */
export function updateSchema(config: ResourceConfig) {
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const field of config.fields) {
    shape[field.name] = fieldSchema(field).optional()
  }
  return z.object(shape).strip()
}

// --- Record → form ---------------------------------------------------------

/**
 * Converts a database row into the shape the admin form expects: localized
 * JSON strings become objects, list columns become arrays, dates become
 * `YYYY-MM-DD` / ISO strings.
 */
export function toFormValues(
  config: ResourceConfig,
  record: Record<string, unknown> | null,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}

  for (const field of config.fields) {
    const raw = record?.[field.name]

    switch (field.type) {
      case 'localized':
      case 'localizedText':
      case 'localizedRichtext':
        out[field.name] = parseLocalized(raw)
        break

      case 'multiselect':
      case 'mediaList':
      case 'list':
        out[field.name] = parseList(raw)
        break

      case 'json':
        out[field.name] =
          typeof raw === 'string' && raw
            ? (() => {
                try {
                  return JSON.parse(raw)
                } catch {
                  return raw
                }
              })()
            : (raw ?? null)
        break

      case 'date':
        out[field.name] = raw instanceof Date ? raw.toISOString().slice(0, 10) : (raw ?? '')
        break

      case 'datetime':
        // `datetime-local` inputs want `YYYY-MM-DDTHH:mm` with no zone suffix.
        out[field.name] = raw instanceof Date ? raw.toISOString().slice(0, 16) : (raw ?? '')
        break

      case 'boolean':
        out[field.name] = raw === true || raw === 1
        break

      case 'password':
        out[field.name] = ''
        break

      default:
        out[field.name] = raw ?? (field.defaultValue ?? '')
    }
  }

  if (record?.id) out.id = record.id
  return out
}

/** Values a fresh "new record" form starts from. */
export function defaultFormValues(config: ResourceConfig): Record<string, unknown> {
  const out: Record<string, unknown> = {}

  for (const field of config.fields) {
    switch (field.type) {
      case 'localized':
      case 'localizedText':
      case 'localizedRichtext':
        out[field.name] = {}
        break
      case 'multiselect':
      case 'mediaList':
      case 'list':
        out[field.name] = []
        break
      case 'boolean':
        out[field.name] = Boolean(field.defaultValue)
        break
      case 'json':
        out[field.name] = field.defaultValue ?? null
        break
      default:
        out[field.name] = field.defaultValue ?? ''
    }
  }

  return out
}

// --- Listing ---------------------------------------------------------------

export type ListParams = {
  page?: number
  perPage?: number
  q?: string
  sort?: string
  direction?: 'asc' | 'desc'
  filters?: Record<string, string>
}

/** Builds the `where` clause for a list request: search box plus filters. */
export function buildListWhere(config: ResourceConfig, params: ListParams): Record<string, unknown> {
  const where: Record<string, unknown> = {}

  const term = params.q?.trim()
  if (term && config.searchFields.length > 0) {
    // Localized columns store every language in one JSON string, so a single
    // `contains` finds a match regardless of the language it was typed in.
    where.OR = config.searchFields.flatMap((field) => [
      { [field]: { contains: term } },
      { [field]: { contains: term.toLowerCase() } },
    ])
  }

  for (const [key, value] of Object.entries(params.filters ?? {})) {
    if (!value) continue
    const allowed = config.filters?.some((filter) => filter.field === key)
    if (!allowed) continue
    where[key] = value
  }

  return where
}

export function buildListOrderBy(
  config: ResourceConfig,
  params: ListParams,
): Record<string, 'asc' | 'desc'> {
  const sortable = new Set([
    ...config.listColumns.map((column) => column.field),
    config.defaultSort.field,
    'createdAt',
    'updatedAt',
  ])

  const field = params.sort && sortable.has(params.sort) ? params.sort : config.defaultSort.field
  const direction = params.direction ?? config.defaultSort.direction

  return { [field]: direction }
}

/**
 * Relations to include in list queries so the table can show a related record's
 * name rather than its id.
 */
export function listInclude(config: ResourceConfig): Record<string, unknown> | undefined {
  const include: Record<string, unknown> = {}

  if (config.model === 'post') include.category = true
  if (config.model === 'project') include.program = true
  if (config.model === 'jobApplication') include.job = true
  if (config.model === 'eventRegistration') include.event = true
  if (config.model === 'donation') include.program = true

  return Object.keys(include).length > 0 ? include : undefined
}
