import { revalidatePath, revalidateTag } from 'next/cache'

import type { CacheTag } from './queries'

/**
 * Invalidates cached reads after an admin mutation.
 *
 * Tag invalidation is the precise instrument — it drops exactly the queries
 * that touched the changed model. The extra `revalidatePath('/', 'layout')` is
 * a blunt one, but it is what refreshes the rendered HTML of pages that
 * embedded the data at build time; without it an editor would save, see the API
 * return the new value, and still be shown the old page.
 */
export function revalidateContent(tags: CacheTag[], paths: string[] = []): void {
  for (const tag of tags) {
    try {
      revalidateTag(tag)
    } catch {
      // Called outside a request scope (e.g. the seed script) — nothing to do.
    }
  }

  for (const path of paths) {
    try {
      revalidatePath(path)
    } catch {
      /* as above */
    }
  }

  try {
    revalidatePath('/', 'layout')
  } catch {
    /* as above */
  }
}
