'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import { api } from '@/lib/admin/client'
import { LOCALES, LOCALE_META, type Locale } from '@/lib/i18n/config'
import { parseLocalized } from '@/lib/i18n/localized'
import { cn, formatDateTime } from '@/lib/utils'

type MediaItem = {
  id: string
  url: string
  filename: string
  mimeType: string
  size: number
  width: number | null
  height: number | null
  folder: string
  alt: string | null
  caption: string | null
  credit: string | null
  createdAt: string
  uploadedBy?: { name: string } | null
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/**
 * Media library.
 *
 * Uploading, browsing and editing file metadata in one screen. Alt text is
 * editable per language and prompted for on every image — an image without it
 * is invisible to a screen reader and worthless to image search.
 */
export function MediaLibrary({
  folders,
  canUpload,
  canEdit,
  canDelete,
  totalCount,
  totalBytes,
}: {
  folders: string[]
  canUpload: boolean
  canEdit: boolean
  canDelete: boolean
  totalCount: number
  totalBytes: number
}) {
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [term, setTerm] = useState('')
  const [folder, setFolder] = useState('')
  const [uploadFolder, setUploadFolder] = useState('general')
  const [selected, setSelected] = useState<MediaItem | null>(null)
  const [uploading, setUploading] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null)
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ perPage: '80' })
    if (term) params.set('q', term)
    if (folder) params.set('folder', folder)

    const result = await api.get<MediaItem[]>(`/api/admin/media?${params.toString()}`)
    setItems(result.ok ? result.data : [])
    setLoading(false)
  }, [term, folder])

  useEffect(() => {
    const timer = setTimeout(load, term ? 300 : 0)
    return () => clearTimeout(timer)
  }, [load, term])

  const upload = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return

    setUploading(true)
    setNotice(null)

    const form = new FormData()
    for (const file of Array.from(files)) form.append('files', file)
    form.append('folder', uploadFolder)

    const result = await api.upload<{
      uploaded: MediaItem[]
      rejected: Array<{ filename: string; reason: string }>
    }>('/api/admin/media', form)

    setUploading(false)

    if (!result.ok) {
      setNotice({ tone: 'error', text: result.error.message })
      return
    }

    const { uploaded, rejected } = result.data
    setNotice({
      tone: rejected.length > 0 ? 'error' : 'ok',
      text:
        rejected.length > 0
          ? `${uploaded.length} uploaded, ${rejected.length} rejected — ${rejected[0].reason}`
          : `${uploaded.length} file(s) uploaded.`,
    })

    await load()
  }

  const remove = async (item: MediaItem, force = false) => {
    const result = await api.del(`/api/admin/media/${item.id}${force ? '?force=true' : ''}`)

    if (!result.ok) {
      // A conflict means the file is still referenced; the message names how
      // many places, and the operator decides whether to override.
      if (result.error.code === 'CONFLICT') {
        setNotice({ tone: 'error', text: `${result.error.message}` })
        return
      }
      setNotice({ tone: 'error', text: result.error.message })
      return
    }

    setSelected(null)
    setNotice({ tone: 'ok', text: 'File deleted.' })
    await load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-content">Media library</h1>
          <p className="mt-1.5 text-content-muted">
            {totalCount} file(s) · {formatBytes(totalBytes)} stored
          </p>
        </div>

        {canUpload ? (
          <div className="flex items-center gap-2">
            <select
              value={uploadFolder}
              onChange={(event) => setUploadFolder(event.target.value)}
              aria-label="Upload folder"
              className="field-input w-40 py-2.5 text-sm"
            >
              {folders.map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </select>

            <input
              ref={fileInput}
              type="file"
              multiple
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
              Upload files
            </button>
          </div>
        ) : null}
      </div>

      {notice ? (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-start gap-3 rounded-2xl border p-4 text-sm',
            notice.tone === 'error'
              ? 'border-danger/30 bg-danger/5 text-danger'
              : 'border-cedar-300 bg-cedar-50 text-cedar-900 dark:border-cedar-700 dark:bg-cedar-900/30 dark:text-cedar-100',
          )}
        >
          <Icon name={notice.tone === 'error' ? 'alert' : 'check'} size={17} className="mt-0.5 shrink-0" />
          {notice.text}
        </div>
      ) : null}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface-raised p-3">
        <div className="relative min-w-[16rem] flex-1">
          <Icon
            name="search"
            size={16}
            className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-content-subtle"
          />
          <input
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search by filename, alt text or credit…"
            aria-label="Search media"
            className="field-input py-2.5 ps-10 text-sm"
          />
        </div>

        <select
          value={folder}
          onChange={(event) => setFolder(event.target.value)}
          aria-label="Filter by folder"
          className="field-input w-44 py-2.5 text-sm"
        >
          <option value="">All folders</option>
          {folders.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </select>
      </div>

      {/* Grid with drop target */}
      <div
        onDragOver={(event) => {
          if (!canUpload) return
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          if (!canUpload) return
          event.preventDefault()
          setDragging(false)
          upload(event.dataTransfer.files)
        }}
        className={cn(
          'rounded-2xl border-2 border-dashed p-4 transition-colors',
          dragging ? 'border-ember-500 bg-ember-50/50 dark:bg-ember-900/10' : 'border-transparent',
        )}
      >
        {loading ? (
          <p className="py-20 text-center text-sm text-content-subtle">Loading…</p>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line py-20 text-center">
            <Icon name="image" size={30} className="mx-auto text-content-subtle" />
            <p className="mt-4 font-display text-lg text-content">No files here</p>
            <p className="mt-1 text-sm text-content-subtle">
              {canUpload ? 'Drop files anywhere in this area to upload.' : 'Nothing has been uploaded yet.'}
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {items.map((item) => {
              const missingAlt =
                item.mimeType.startsWith('image/') &&
                !LOCALES.some((locale) => parseLocalized(item.alt)[locale]?.trim())

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="group block w-full overflow-hidden rounded-2xl border border-line bg-surface-raised text-start transition-all hover:-translate-y-0.5 hover:shadow-soft"
                  >
                    <span className="relative flex aspect-square items-center justify-center overflow-hidden bg-surface-sunken">
                      {item.mimeType.startsWith('image/') ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.url}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <Icon name="fileText" size={30} className="text-content-subtle" />
                      )}

                      {missingAlt ? (
                        <span className="absolute start-2 top-2 rounded-full bg-ember-500 px-2 py-0.5 text-2xs font-bold uppercase tracking-wider text-white">
                          No alt
                        </span>
                      ) : null}
                    </span>

                    <span className="block p-3">
                      <span className="block truncate text-sm font-medium text-content">
                        {item.filename}
                      </span>
                      <span className="mt-0.5 block text-xs text-content-subtle">
                        {formatBytes(item.size)}
                        {item.width ? ` · ${item.width}×${item.height}` : ''}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {selected ? (
        <MediaDetails
          item={selected}
          canEdit={canEdit}
          canDelete={canDelete}
          onClose={() => setSelected(null)}
          onSaved={async () => {
            await load()
            setNotice({ tone: 'ok', text: 'Details saved.' })
          }}
          onDelete={remove}
        />
      ) : null}
    </div>
  )
}

function MediaDetails({
  item,
  canEdit,
  canDelete,
  onClose,
  onSaved,
  onDelete,
}: {
  item: MediaItem
  canEdit: boolean
  canDelete: boolean
  onClose: () => void
  onSaved: () => void
  onDelete: (item: MediaItem, force?: boolean) => void
}) {
  const [alt, setAlt] = useState<Record<string, string>>(parseLocalized(item.alt) as Record<string, string>)
  const [caption, setCaption] = useState<Record<string, string>>(
    parseLocalized(item.caption) as Record<string, string>,
  )
  const [credit, setCredit] = useState(item.credit ?? '')
  const [activeLocale, setActiveLocale] = useState<Locale>('en')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const save = async () => {
    setSaving(true)
    await api.patch(`/api/admin/media/${item.id}`, { alt, caption, credit })
    setSaving(false)
    onSaved()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={item.filename}>
      <div className="absolute inset-0 bg-cedar-950/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative flex max-h-[85vh] w-full max-w-4xl overflow-hidden rounded-3xl border border-line bg-surface-raised shadow-lift">
        <div className="hidden w-1/2 items-center justify-center bg-surface-sunken p-6 lg:flex">
          {item.mimeType.startsWith('image/') ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.url} alt="" className="max-h-full max-w-full rounded-xl object-contain" />
          ) : (
            <Icon name="fileText" size={48} className="text-content-subtle" />
          )}
        </div>

        <div className="flex w-full flex-col overflow-y-auto lg:w-1/2">
          <header className="flex items-start justify-between gap-4 border-b border-line p-5">
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg text-content">{item.filename}</h2>
              <p className="mt-0.5 text-xs text-content-subtle">
                {formatBytes(item.size)}
                {item.width ? ` · ${item.width}×${item.height}px` : ''} · {item.folder}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-2 text-content-subtle hover:bg-surface-sunken"
            >
              <Icon name="close" size={18} />
            </button>
          </header>

          <div className="flex-1 space-y-5 p-5">
            <div className="flex gap-1">
              {LOCALES.map((locale) => (
                <button
                  key={locale}
                  type="button"
                  onClick={() => setActiveLocale(locale)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors',
                    activeLocale === locale
                      ? 'bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                      : 'text-content-subtle hover:bg-surface-sunken',
                  )}
                >
                  {locale}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="media-alt" className="field-label">
                Alt text
              </label>
              <input
                id="media-alt"
                type="text"
                value={alt[activeLocale] ?? ''}
                dir={LOCALE_META[activeLocale].dir}
                onChange={(event) => setAlt({ ...alt, [activeLocale]: event.target.value })}
                disabled={!canEdit}
                className="field-input"
              />
              <p className="field-help">
                Describe what the image shows, for readers who cannot see it. Leave empty only for
                purely decorative images.
              </p>
            </div>

            <div>
              <label htmlFor="media-caption" className="field-label">
                Caption
              </label>
              <textarea
                id="media-caption"
                rows={3}
                value={caption[activeLocale] ?? ''}
                dir={LOCALE_META[activeLocale].dir}
                onChange={(event) => setCaption({ ...caption, [activeLocale]: event.target.value })}
                disabled={!canEdit}
                className="field-input resize-y"
              />
            </div>

            <div>
              <label htmlFor="media-credit" className="field-label">
                Credit
              </label>
              <input
                id="media-credit"
                type="text"
                value={credit}
                onChange={(event) => setCredit(event.target.value)}
                disabled={!canEdit}
                className="field-input"
              />
            </div>

            <div className="rounded-xl bg-surface-sunken p-4 text-xs text-content-subtle">
              <p className="break-all">
                <span className="font-semibold">URL:</span> {item.url}
              </p>
              <p className="mt-1">
                Uploaded {formatDateTime(item.createdAt)}
                {item.uploadedBy ? ` by ${item.uploadedBy.name}` : ''}
              </p>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-3 border-t border-line p-5">
            {canDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (confirmDelete) onDelete(item, true)
                  else {
                    setConfirmDelete(true)
                    onDelete(item)
                  }
                }}
                className="btn-ghost btn-sm text-danger"
              >
                <Icon name="trash" size={15} />
                {confirmDelete ? 'Delete anyway' : 'Delete'}
              </button>
            ) : (
              <span />
            )}

            {canEdit ? (
              <button type="button" onClick={save} disabled={saving} className="btn-primary btn-sm">
                {saving ? 'Saving…' : 'Save details'}
              </button>
            ) : null}
          </footer>
        </div>
      </div>
    </div>
  )
}
