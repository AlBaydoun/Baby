'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import { api } from '@/lib/admin/client'
import { t } from '@/lib/i18n/localized'
import { cn } from '@/lib/utils'

export type MediaRecord = {
  id: string
  url: string
  filename: string
  mimeType: string
  width: number | null
  height: number | null
  size: number
  alt: string | null
  folder: string
}

/**
 * Media browser used by the `media` and `mediaList` field types.
 *
 * Opens over the form, lists the library with search, and can upload new files
 * without leaving the record being edited — the alternative (leave, upload,
 * come back, lose your draft) is how editors end up with lost work.
 */
export function MediaPicker({
  open,
  onClose,
  onSelect,
  multiple = false,
  imagesOnly = true,
}: {
  open: boolean
  onClose: () => void
  onSelect: (media: MediaRecord[]) => void
  multiple?: boolean
  imagesOnly?: boolean
}) {
  const [items, setItems] = useState<MediaRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [term, setTerm] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ perPage: '60' })
    if (term) params.set('q', term)
    if (imagesOnly) params.set('images', 'true')

    const result = await api.get<MediaRecord[]>(`/api/admin/media?${params.toString()}`)
    setItems(result.ok ? result.data : [])
    setLoading(false)
  }, [term, imagesOnly])

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(load, term ? 300 : 0)
    return () => clearTimeout(timer)
  }, [open, load, term])

  useEffect(() => {
    if (!open) {
      setSelected([])
      setError(null)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0) return

    setUploading(true)
    setError(null)

    const form = new FormData()
    for (const file of Array.from(files)) form.append('files', file)
    form.append('folder', 'general')

    const result = await api.upload<{ uploaded: MediaRecord[]; rejected: Array<{ reason: string }> }>(
      '/api/admin/media',
      form,
    )

    setUploading(false)

    if (!result.ok) {
      setError(result.error.message)
      return
    }

    if (result.data.rejected.length > 0) {
      setError(`${result.data.rejected.length} file(s) were rejected: ${result.data.rejected[0].reason}`)
    }

    await load()
    // Newly uploaded files are pre-selected: uploading then hunting for the file
    // you just added is a needless step.
    setSelected(result.data.uploaded.map((entry) => entry.id))
  }

  const toggle = (id: string) => {
    setSelected((current) => {
      if (multiple) {
        return current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]
      }
      return current.includes(id) ? [] : [id]
    })
  }

  const confirm = () => {
    onSelect(items.filter((item) => selected.includes(item.id)))
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Media library">
      <div className="absolute inset-0 bg-cedar-950/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative flex h-[80vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-line bg-surface-raised shadow-lift">
        <header className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <div className="relative min-w-[14rem] flex-1">
            <Icon
              name="search"
              size={16}
              className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-content-subtle"
            />
            <input
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search the library…"
              aria-label="Search media"
              className="field-input py-2.5 ps-10 text-sm"
            />
          </div>

          <input
            ref={fileInput}
            type="file"
            multiple
            accept={imagesOnly ? 'image/*' : undefined}
            onChange={(event) => upload(event.target.files)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={uploading}
            className="btn-primary btn-sm"
          >
            {uploading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
            ) : (
              <Icon name="plus" size={15} />
            )}
            Upload
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 text-content-subtle hover:bg-surface-sunken"
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        {error ? (
          <p role="alert" className="border-b border-line bg-danger/5 px-5 py-3 text-sm text-danger">
            {error}
          </p>
        ) : null}

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <p className="py-16 text-center text-sm text-content-subtle">Loading…</p>
          ) : items.length === 0 ? (
            <p className="py-16 text-center text-sm text-content-subtle">
              The library is empty. Upload a file to begin.
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {items.map((item) => {
                const isSelected = selected.includes(item.id)
                const isImage = item.mimeType.startsWith('image/')

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => toggle(item.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        'group relative block w-full overflow-hidden rounded-xl border-2 transition-all',
                        isSelected ? 'border-ember-500' : 'border-transparent hover:border-line-strong',
                      )}
                    >
                      <span className="relative flex aspect-square items-center justify-center overflow-hidden bg-surface-sunken">
                        {isImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.url}
                            alt={t(item.alt, 'en')}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Icon name="fileText" size={28} className="text-content-subtle" />
                        )}

                        {isSelected ? (
                          <span className="absolute end-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ember-500 text-white">
                            <Icon name="check" size={14} />
                          </span>
                        ) : null}
                      </span>

                      <span className="block truncate px-2 py-2 text-start text-xs text-content-muted">
                        {item.filename}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <footer className="flex items-center justify-between gap-4 border-t border-line p-4">
          <p className="text-sm text-content-subtle">
            {selected.length > 0 ? `${selected.length} selected` : 'Select a file'}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-ghost btn-sm">
              Cancel
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={selected.length === 0}
              className="btn-primary btn-sm"
            >
              Use {multiple && selected.length > 1 ? `${selected.length} files` : 'this file'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
