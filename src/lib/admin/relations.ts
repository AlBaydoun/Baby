import { t } from '@/lib/i18n/localized'
import { truncate } from '@/lib/utils'

import { getResource } from './resources'
import { getDelegate } from './schema'

export type RelationOption = { value: string; label: string }

/**
 * Loads the options for a relation picker.
 *
 * Relations are declared in the registry as `relationTo: '<resource name>'`, so
 * this resolves the target's model and title field from the same definition the
 * rest of the admin uses. Localised titles are flattened to English for the
 * picker — the admin interface is English throughout.
 */
export async function getDelegateOptions(
  resourceName: string,
  limit = 200,
): Promise<RelationOption[]> {
  const config = getResource(resourceName)
  if (!config) return []

  try {
    const rows = (await getDelegate(config.model).findMany({
      orderBy: { [config.defaultSort.field]: config.defaultSort.direction },
      take: limit,
    })) as Array<Record<string, unknown>>

    return rows.map((row) => {
      const raw = row[config.titleField]
      const label = config.titleIsLocalized ? t(raw, 'en') : String(raw ?? '')
      return { value: String(row.id), label: truncate(label || String(row.id), 80) }
    })
  } catch {
    // A relation that cannot be loaded should leave an empty picker, not break
    // the whole form.
    return []
  }
}

/** Options for every relation field on a resource, keyed by field name. */
export async function getFormRelationOptions(
  resourceName: string,
): Promise<Record<string, RelationOption[]>> {
  const config = getResource(resourceName)
  if (!config) return {}

  const relationFields = config.fields.filter(
    (field) => field.type === 'relation' && field.relationTo,
  )

  const entries = await Promise.all(
    relationFields.map(async (field) => [
      field.name,
      await getDelegateOptions(field.relationTo as string),
    ]),
  )

  return Object.fromEntries(entries) as Record<string, RelationOption[]>
}
