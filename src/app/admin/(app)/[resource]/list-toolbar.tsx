'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

import { Icon } from '@/components/icons'
import { cn, formatNumber } from '@/lib/utils'

type FilterGroup = {
  field: string
  label: string
  options: Array<{ value: string; label: string }>
}

/**
 * Search box and filter selects above a list.
 *
 * Search is debounced and written into the URL rather than held in component
 * state, so the server component below re-renders with the new query and the
 * result stays linkable.
 */
export function ListToolbar({
  resource,
  search,
  filters,
  active,
  total,
}: {
  resource: string
  search: string
  filters: FilterGroup[]
  active: Record<string, string>
  total: number
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [term, setTerm] = useState(search)

  useEffect(() => setTerm(search), [search])

  useEffect(() => {
    if (term === search) return

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString())
      if (term) next.set('q', term)
      else next.delete('q')
      next.delete('page')
      router.replace(`/admin/${resource}?${next.toString()}`)
    }, 350)

    return () => clearTimeout(timer)
  }, [term, search, resource, router, searchParams])

  const setFilter = (field: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString())
    if (value) next.set(field, value)
    else next.delete(field)
    next.delete('page')
    router.replace(`/admin/${resource}?${next.toString()}`)
  }

  const activeCount = Object.keys(active).length + (search ? 1 : 0)

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface-raised p-3">
      <div className="relative min-w-[16rem] flex-1">
        <Icon
          name="search"
          size={17}
          className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-content-subtle"
        />
        <input
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search…"
          aria-label="Search records"
          className="field-input py-2.5 ps-11 text-sm"
        />
      </div>

      {filters.map((filter) => (
        <div key={filter.field} className="relative">
          <label htmlFor={`filter-${filter.field}`} className="sr-only">
            {filter.label}
          </label>
          <select
            id={`filter-${filter.field}`}
            value={active[filter.field] ?? ''}
            onChange={(event) => setFilter(filter.field, event.target.value)}
            className={cn(
              'field-input appearance-none py-2.5 pe-9 text-sm',
              active[filter.field] && 'border-cedar-600 font-medium',
            )}
          >
            <option value="">{filter.label}: all</option>
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Icon
            name="chevronDown"
            size={14}
            className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-content-subtle"
          />
        </div>
      ))}

      {activeCount > 0 ? (
        <button
          type="button"
          onClick={() => router.replace(`/admin/${resource}`)}
          className="btn-ghost btn-sm"
        >
          <Icon name="close" size={14} />
          Clear
        </button>
      ) : null}

      <span className="ms-auto text-sm text-content-subtle">
        {formatNumber(total)} record{total === 1 ? '' : 's'}
      </span>
    </div>
  )
}
