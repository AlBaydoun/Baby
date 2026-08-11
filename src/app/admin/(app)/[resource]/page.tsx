import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Icon, type IconName } from '@/components/icons'
import { requireUser } from '@/lib/auth/session'
import { can } from '@/lib/auth/rbac'
import { getResource, type ColumnConfig } from '@/lib/admin/resources'
import { buildListOrderBy, buildListWhere, getDelegate, listInclude } from '@/lib/admin/schema'
import { getDelegateOptions } from '@/lib/admin/relations'
import { t } from '@/lib/i18n/localized'
import { cn, formatCurrency, formatDate, formatDateTime, formatNumber, truncate } from '@/lib/utils'

import { DeleteButton } from './delete-button'
import { ListToolbar } from './list-toolbar'

export const dynamic = 'force-dynamic'

const TONE_CLASSES: Record<string, string> = {
  neutral: 'bg-surface-sunken text-content-muted',
  success: 'bg-cedar-100 text-cedar-800 dark:bg-cedar-900/60 dark:text-cedar-200',
  warning: 'bg-ember-100 text-ember-800 dark:bg-ember-900/40 dark:text-ember-200',
  danger: 'bg-danger/10 text-danger',
  info: 'bg-info/10 text-info',
}

type Props = {
  params: Promise<{ resource: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * Generic list screen.
 *
 * Rendered on the server from the resource registry, with sorting, filtering
 * and pagination expressed as links. That keeps every list state bookmarkable
 * and shareable between colleagues — "here is the filter I'm looking at" is a
 * URL, not a description.
 */
export default async function ResourceListPage({ params, searchParams }: Props) {
  const { resource: name } = await params
  const config = getResource(name)
  if (!config) notFound()

  const user = await requireUser()
  if (!can(user.role, `${config.domain}:read`)) notFound()

  const query = await searchParams
  const single = (key: string) => {
    const value = query[key]
    return Array.isArray(value) ? value[0] : value
  }

  const page = Math.max(1, Number(single('page')) || 1)
  const perPage = config.perPage ?? 20
  const search = single('q') ?? ''
  const sort = single('sort')
  const direction = (single('direction') as 'asc' | 'desc') ?? undefined

  const filters: Record<string, string> = {}
  for (const filter of config.filters ?? []) {
    const value = single(filter.field)
    if (value) filters[filter.field] = value
  }

  const where = buildListWhere(config, { q: search, filters })
  if (config.ownerField && user.role === 'AUTHOR') where[config.ownerField] = user.id

  const delegate = getDelegate(config.model)
  const include = listInclude(config)

  const [rows, total] = await Promise.all([
    delegate.findMany({
      where,
      orderBy: buildListOrderBy(config, { sort, direction }),
      skip: (page - 1) * perPage,
      take: perPage,
      ...(include ? { include } : {}),
    }) as Promise<Array<Record<string, unknown>>>,
    delegate.count({ where }),
  ])

  const totalPages = Math.max(1, Math.ceil(total / perPage))

  // Relation filters need the related records' labels, fetched once for the
  // whole page rather than per row.
  const filterOptions = await Promise.all(
    (config.filters ?? []).map(async (filter) => ({
      field: filter.field,
      label: filter.label,
      options: filter.options
        ? filter.options.map((option) => ({ value: option.value, label: option.label }))
        : filter.relationTo
          ? await getDelegateOptions(filter.relationTo)
          : [],
    })),
  )

  const canCreate = can(user.role, `${config.domain}:create`) && !config.disableCreate
  const canDelete = can(user.role, `${config.domain}:delete`) && !config.disableDelete

  const buildHref = (overrides: Record<string, string | undefined>) => {
    const next = new URLSearchParams()
    if (search) next.set('q', search)
    if (sort) next.set('sort', sort)
    if (direction) next.set('direction', direction)
    for (const [key, value] of Object.entries(filters)) next.set(key, value)
    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) next.delete(key)
      else next.set(key, value)
    }
    const suffix = next.toString()
    return `/admin/${config.name}${suffix ? `?${suffix}` : ''}`
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 font-display text-3xl text-content">
            <Icon name={config.icon as IconName} size={26} className="text-content-subtle" />
            {config.labelPlural}
          </h1>
          {config.description ? (
            <p className="mt-1.5 text-content-muted">{config.description}</p>
          ) : null}
        </div>

        {canCreate ? (
          <Link href={`/admin/${config.name}/new`} className="btn-primary btn-sm">
            <Icon name="plus" size={16} />
            New {config.label.toLowerCase()}
          </Link>
        ) : null}
      </div>

      <ListToolbar
        resource={config.name}
        search={search}
        filters={filterOptions}
        active={filters}
        total={total}
      />

      <div className="overflow-hidden rounded-2xl border border-line bg-surface-raised">
        {rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-display text-lg text-content">Nothing here yet</p>
            <p className="mt-1.5 text-sm text-content-subtle">
              {search || Object.keys(filters).length > 0
                ? 'No records match the current filters.'
                : `Create the first ${config.label.toLowerCase()} to get started.`}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-start">
                  {config.listColumns.map((column) => {
                    const isSorted = (sort ?? config.defaultSort.field) === column.field
                    const nextDirection =
                      isSorted && (direction ?? config.defaultSort.direction) === 'asc' ? 'desc' : 'asc'

                    return (
                      <th
                        key={column.field}
                        scope="col"
                        className={cn(
                          'px-5 py-3 text-start text-2xs font-semibold uppercase tracking-widest text-content-subtle',
                          column.hideOnMobile && 'hidden lg:table-cell',
                        )}
                      >
                        <Link
                          href={buildHref({ sort: column.field, direction: nextDirection, page: undefined })}
                          className="inline-flex items-center gap-1.5 hover:text-content"
                        >
                          {column.label}
                          {isSorted ? (
                            <Icon
                              name="chevronDown"
                              size={13}
                              className={cn(
                                'transition-transform',
                                (direction ?? config.defaultSort.direction) === 'asc' && 'rotate-180',
                              )}
                            />
                          ) : null}
                        </Link>
                      </th>
                    )
                  })}
                  <th scope="col" className="w-px px-5 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr key={String(row.id)} className="transition-colors hover:bg-surface-sunken">
                    {config.listColumns.map((column) => (
                      <td
                        key={column.field}
                        className={cn(
                          'px-5 py-4 align-middle',
                          column.hideOnMobile && 'hidden lg:table-cell',
                        )}
                      >
                        {column.primary ? (
                          <Link
                            href={`/admin/${config.name}/${row.id}`}
                            className="font-medium text-content hover:text-cedar-800 dark:hover:text-cedar-200"
                          >
                            {renderCell(column, row) || '—'}
                          </Link>
                        ) : (
                          <span className="text-content-muted">{renderCell(column, row)}</span>
                        )}
                      </td>
                    ))}

                    <td className="px-5 py-4 text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/admin/${config.name}/${row.id}`}
                          aria-label="Edit"
                          className="rounded-lg p-2 text-content-subtle transition-colors hover:bg-surface-sunken hover:text-content"
                        >
                          <Icon name="edit" size={16} />
                        </Link>

                        {canDelete ? (
                          <DeleteButton
                            resource={config.name}
                            id={String(row.id)}
                            label={config.label.toLowerCase()}
                          />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-content-subtle">
            Page {formatNumber(page)} of {formatNumber(totalPages)} · {formatNumber(total)} record(s)
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={buildHref({ page: String(page - 1) })} className="btn-outline btn-sm">
                <Icon name="chevronLeft" size={15} />
                Previous
              </Link>
            ) : null}
            {page < totalPages ? (
              <Link href={buildHref({ page: String(page + 1) })} className="btn-outline btn-sm">
                Next
                <Icon name="chevronRight" size={15} />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** Renders one table cell according to its declared column type. */
function renderCell(column: ColumnConfig, row: Record<string, unknown>): React.ReactNode {
  const value = row[column.field]

  switch (column.type) {
    case 'localized':
      return truncate(t(value, 'en'), 70)

    case 'date':
      return value ? formatDate(value as Date) : '—'

    case 'datetime':
      return value ? formatDateTime(value as Date) : '—'

    case 'boolean':
      return value ? (
        <Icon name="check" size={16} className="text-cedar-600" label="Yes" />
      ) : (
        <span className="text-content-subtle">—</span>
      )

    case 'number':
      return typeof value === 'number' ? formatNumber(value) : '—'

    case 'currency':
      return typeof value === 'number'
        ? formatCurrency(value, String(row.currency ?? 'USD'))
        : '—'

    case 'email':
      return value ? (
        <a href={`mailto:${value}`} className="hover:text-cedar-800" dir="ltr">
          {String(value)}
        </a>
      ) : (
        '—'
      )

    case 'badge': {
      if (!value) return '—'
      const option = column.options?.find((entry) => entry.value === value)
      return (
        <span
          className={cn(
            'inline-flex rounded-full px-2.5 py-1 text-2xs font-semibold uppercase tracking-wider',
            TONE_CLASSES[option?.tone ?? 'neutral'],
          )}
        >
          {option?.label ?? String(value).replace(/_/g, ' ')}
        </span>
      )
    }

    default:
      return value ? truncate(String(value), 70) : '—'
  }
}
