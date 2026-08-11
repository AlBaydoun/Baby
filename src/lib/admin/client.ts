'use client'

import { CSRF_HEADER } from './csrf'

export type ApiResult<T> =
  | { ok: true; data: T; meta?: Record<string, unknown> }
  | { ok: false; error: { code: string; message: string; fields?: Record<string, string[]> } }

/**
 * Fetch wrapper for the admin API.
 *
 * Every mutating call carries the CSRF token from the cookie set at login. That
 * pairing is checked server-side in `requirePermission`, so a request that
 * forgets the header is rejected — which is exactly why it belongs in one
 * wrapper rather than at each call site.
 */
function csrfToken(): string {
  if (typeof document === 'undefined') return ''
  const match = document.cookie.match(/(?:^|;\s*)hda_csrf=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : ''
}

async function request<T>(
  url: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<ApiResult<T>> {
  const { json, ...rest } = init
  const method = rest.method ?? (json ? 'POST' : 'GET')
  const isMutation = !['GET', 'HEAD'].includes(method)

  try {
    const response = await fetch(url, {
      ...rest,
      method,
      headers: {
        ...(json ? { 'Content-Type': 'application/json' } : {}),
        ...(isMutation ? { [CSRF_HEADER]: csrfToken() } : {}),
        ...rest.headers,
      },
      body: json ? JSON.stringify(json) : rest.body,
    })

    if (response.status === 204) return { ok: true, data: undefined as T }

    const payload = await response.json().catch(() => null)

    if (!response.ok || !payload?.ok) {
      // A 401 means the session expired while the tab was open; sending the
      // user back to the sign-in screen beats showing a permission error they
      // cannot act on.
      if (response.status === 401 && typeof window !== 'undefined') {
        window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`
      }

      return {
        ok: false,
        error: payload?.error ?? {
          code: 'INTERNAL_ERROR',
          message: `Request failed (${response.status})`,
        },
      }
    }

    return { ok: true, data: payload.data as T, meta: payload.meta }
  } catch {
    return {
      ok: false,
      error: { code: 'NETWORK', message: 'Could not reach the server. Check your connection.' },
    }
  }
}

export const api = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, json: unknown) => request<T>(url, { method: 'POST', json }),
  patch: <T>(url: string, json: unknown) => request<T>(url, { method: 'PATCH', json }),
  put: <T>(url: string, json: unknown) => request<T>(url, { method: 'PUT', json }),
  del: <T>(url: string) => request<T>(url, { method: 'DELETE' }),

  /** Multipart upload — the browser sets its own Content-Type boundary. */
  upload: <T>(url: string, form: FormData) =>
    request<T>(url, { method: 'POST', body: form, headers: {} }),
}
