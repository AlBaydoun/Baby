import { NextResponse } from 'next/server'
import { ZodError } from 'zod'

/**
 * A single response shape for the whole API.
 *
 * Success: `{ ok: true, data, meta? }`
 * Failure: `{ ok: false, error: { code, message, fields? } }`
 *
 * Consistency here is what lets the admin client have one fetch wrapper and one
 * error renderer instead of per-endpoint special cases.
 */

export type ApiMeta = {
  page?: number
  perPage?: number
  total?: number
  totalPages?: number
  [key: string]: unknown
}

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'INTERNAL_ERROR'

const STATUS_FOR: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  VALIDATION_ERROR: 422,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  INTERNAL_ERROR: 500,
}

export class ApiError extends Error {
  code: ApiErrorCode
  fields?: Record<string, string[]>
  headers?: Record<string, string>

  constructor(
    code: ApiErrorCode,
    message: string,
    options: { fields?: Record<string, string[]>; headers?: Record<string, string> } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.fields = options.fields
    this.headers = options.headers
  }

  get status(): number {
    return STATUS_FOR[this.code]
  }
}

export function ok<T>(data: T, meta?: ApiMeta, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, data, ...(meta ? { meta } : {}) }, init)
}

export function created<T>(data: T, meta?: ApiMeta): NextResponse {
  return ok(data, meta, { status: 201 })
}

export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204 }) as NextResponse
}

export function fail(
  code: ApiErrorCode,
  message: string,
  options: { fields?: Record<string, string[]>; headers?: Record<string, string> } = {},
): NextResponse {
  return NextResponse.json(
    { ok: false, error: { code, message, ...(options.fields ? { fields: options.fields } : {}) } },
    { status: STATUS_FOR[code], headers: options.headers },
  )
}

/** Flattens a Zod error into `{ fieldName: [messages] }`. */
export function fieldErrors(error: ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_root'
    out[key] = [...(out[key] ?? []), issue.message]
  }
  return out
}

/**
 * Converts anything thrown inside a route handler into the standard envelope.
 * Unexpected errors are logged server-side and reported generically, so stack
 * traces and Prisma internals never reach the client.
 */
export function handleRouteError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return fail(error.code, error.message, { fields: error.fields, headers: error.headers })
  }

  if (error instanceof ZodError) {
    return fail('VALIDATION_ERROR', 'Some fields need attention.', { fields: fieldErrors(error) })
  }

  if (error instanceof Error) {
    if (error.name === 'UnauthorizedError') return fail('UNAUTHORIZED', error.message)
    if (error.name === 'ForbiddenError') return fail('FORBIDDEN', error.message)

    // Prisma unique-constraint violation.
    if ((error as { code?: string }).code === 'P2002') {
      const target = (error as { meta?: { target?: string[] } }).meta?.target
      const field = Array.isArray(target) ? target[0] : 'value'
      return fail('CONFLICT', `That ${field} is already in use.`, {
        fields: { [String(field)]: ['Already in use'] },
      })
    }

    if ((error as { code?: string }).code === 'P2025') {
      return fail('NOT_FOUND', 'That record no longer exists.')
    }
  }

  console.error('[api] unhandled error:', error)
  return fail('INTERNAL_ERROR', 'Something went wrong on our side.')
}
