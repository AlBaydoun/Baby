'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import type { Dictionary } from '@/lib/i18n'
import { type Locale } from '@/lib/i18n/config'
import { cn, href } from '@/lib/utils'

type Result = {
  id: string
  kind: string
  title: string
  excerpt: string
  path: string
}

const KIND_LABEL: Record<string, string> = {
  post: 'News',
  program: 'Programme',
  project: 'Project',
  event: 'Event',
  page: 'Page',
  resource: 'Publication',
  job: 'Vacancy',
  album: 'Gallery',
}

/**
 * Command-palette style search.
 *
 * Queries are debounced and every in-flight request is aborted when a newer one
 * starts, so results can never arrive out of order and overwrite a newer set.
 */
export function SearchDialog({
  open,
  onClose,
  locale,
  dict,
}: {
  open: boolean
  onClose: () => void
  locale: Locale
  dict: Dictionary
}) {
  const router = useRouter()
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    if (open) {
      // The timeout lets the dialog finish its entry transition first; focusing
      // mid-animation makes some browsers scroll the page underneath.
      const timer = setTimeout(() => inputRef.current?.focus(), 60)
      return () => clearTimeout(timer)
    }
    setTerm('')
    setResults([])
    setActiveIndex(0)
  }, [open])

  useEffect(() => {
    if (!open) return

    const query = term.trim()
    if (query.length < 2) {
      setResults([])
      setLoading(false)
      return
    }

    setLoading(true)
    const timer = setTimeout(async () => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(query)}&locale=${locale}&limit=8`,
          { signal: controller.signal },
        )
        const payload = await response.json()
        setResults(payload.ok ? payload.data : [])
        setActiveIndex(0)
      } catch (error) {
        if ((error as Error).name !== 'AbortError') setResults([])
      } finally {
        setLoading(false)
      }
    }, 220)

    return () => clearTimeout(timer)
  }, [term, locale, open])

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((index) => Math.min(index + 1, results.length - 1))
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((index) => Math.max(index - 1, 0))
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, results.length, onClose])

  const go = (path: string) => {
    onClose()
    router.push(href(path, locale))
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const active = results[activeIndex]
    if (active) {
      go(active.path)
    } else if (term.trim().length >= 2) {
      onClose()
      router.push(`${href('/search', locale)}?q=${encodeURIComponent(term.trim())}`)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label={dict.search.title}>
      <div className="absolute inset-0 bg-cedar-950/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      <div className="relative w-full max-w-2xl animate-slide-down overflow-hidden rounded-3xl border border-line bg-surface-raised shadow-lift">
        <form onSubmit={submit} className="flex items-center gap-3 border-b border-line px-5">
          <Icon name="search" size={20} className="shrink-0 text-content-subtle" />
          <input
            ref={inputRef}
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={dict.search.placeholder}
            aria-label={dict.search.title}
            className="h-16 w-full bg-transparent text-lg text-content outline-none placeholder:text-content-subtle"
          />
          {loading ? (
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-cedar-600" />
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg px-2 py-1 text-2xs font-semibold uppercase tracking-wider text-content-subtle hover:text-content"
          >
            esc
          </button>
        </form>

        <div className="max-h-[52vh] overflow-y-auto p-2">
          {term.trim().length < 2 ? (
            <p className="px-4 py-8 text-center text-sm text-content-subtle">
              {dict.search.typeToSearch}
            </p>
          ) : results.length === 0 && !loading ? (
            <p className="px-4 py-8 text-center text-sm text-content-subtle">{dict.search.noResults}</p>
          ) : (
            <ul>
              {results.map((result, index) => (
                <li key={`${result.kind}-${result.id}`}>
                  <button
                    type="button"
                    onClick={() => go(result.path)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-2xl p-3 text-start transition-colors',
                      index === activeIndex ? 'bg-surface-sunken' : 'hover:bg-surface-sunken',
                    )}
                  >
                    <span className="mt-0.5 shrink-0 rounded-md bg-cedar-50 px-2 py-1 text-2xs font-semibold uppercase tracking-wider text-cedar-700 dark:bg-cedar-900/60 dark:text-cedar-200">
                      {KIND_LABEL[result.kind] ?? result.kind}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-content">
                        {result.title}
                      </span>
                      {result.excerpt ? (
                        <span className="mt-0.5 line-clamp-1 block text-sm text-content-subtle">
                          {result.excerpt}
                        </span>
                      ) : null}
                    </span>
                    <Icon name="arrowRight" size={15} className="mt-1 shrink-0 text-content-subtle rtl:rotate-180" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {results.length > 0 ? (
          <div className="border-t border-line px-5 py-3">
            <button
              type="button"
              onClick={() => {
                onClose()
                router.push(`${href('/search', locale)}?q=${encodeURIComponent(term.trim())}`)
              }}
              className="text-sm font-semibold text-cedar-800 hover:text-ember-600 dark:text-cedar-200"
            >
              {dict.common.viewAll} →
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
