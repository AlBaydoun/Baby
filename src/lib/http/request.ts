import { createHash } from 'node:crypto'

/**
 * Best-effort client IP.
 *
 * Behind a proxy the socket address is the proxy's, so the forwarded headers
 * are consulted first — in the order most hosting providers set them. The
 * leftmost entry of `x-forwarded-for` is the original client.
 */
export function getClientIp(request: Request): string | null {
  const headers = request.headers

  const candidates = [
    headers.get('cf-connecting-ip'),
    headers.get('x-real-ip'),
    headers.get('x-vercel-forwarded-for'),
    headers.get('x-forwarded-for')?.split(',')[0],
  ]

  for (const candidate of candidates) {
    const value = candidate?.trim()
    if (value) return value
  }

  return null
}

export function getUserAgent(request: Request): string | null {
  return request.headers.get('user-agent')?.slice(0, 500) ?? null
}

/**
 * A daily-rotating, non-reversible visitor identifier for the page-view
 * counter. Rotating the salt every day means the value cannot be used to
 * follow someone over time, which keeps the analytics table free of personal
 * data while still supporting a "unique visitors" figure.
 */
export function visitorHash(request: Request): string {
  const day = new Date().toISOString().slice(0, 10)
  const seed = `${getClientIp(request) ?? 'unknown'}|${getUserAgent(request) ?? ''}|${day}|${
    process.env.AUTH_SECRET ?? 'salt'
  }`
  return createHash('sha256').update(seed).digest('hex').slice(0, 32)
}

/** Reads the request body as JSON, returning `null` instead of throwing. */
export async function readJson<T = unknown>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T
  } catch {
    return null
  }
}

/**
 * Rejects requests whose `Origin` does not match the site. Combined with the
 * CSRF token this gives two independent defences on every mutation.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true // non-browser clients (curl, server-to-server)

  try {
    const requestHost = new URL(request.url).host
    return new URL(origin).host === requestHost
  } catch {
    return false
  }
}
