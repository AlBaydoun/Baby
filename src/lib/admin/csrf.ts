/**
 * CSRF constants shared by the server session module and the browser client.
 *
 * Kept in their own file because `session.ts` imports `next/headers`, which
 * cannot be pulled into a client bundle.
 */
export const CSRF_COOKIE = 'hda_csrf'
export const CSRF_HEADER = 'x-csrf-token'
