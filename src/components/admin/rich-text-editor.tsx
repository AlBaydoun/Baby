'use client'

import { useRef, useState } from 'react'

import { Icon, type IconName } from '@/components/icons'
import { cn } from '@/lib/utils'

type Command = {
  label: string
  icon?: IconName
  text?: string
  before: string
  after: string
  block?: boolean
}

/**
 * HTML editor for long-form fields.
 *
 * A textarea with a wrapping toolbar rather than a WYSIWYG surface. The stored
 * value is exactly what an editor sees, which matters when the same body is
 * rendered in three languages and two text directions — a contenteditable
 * editor silently produces different markup depending on how text was pasted,
 * and that markup is what ends up in the public page.
 */
const COMMANDS: Command[] = [
  { label: 'Heading', text: 'H2', before: '<h2>', after: '</h2>', block: true },
  { label: 'Subheading', text: 'H3', before: '<h3>', after: '</h3>', block: true },
  { label: 'Paragraph', text: 'P', before: '<p>', after: '</p>', block: true },
  { label: 'Bold', text: 'B', before: '<strong>', after: '</strong>' },
  { label: 'Italic', text: 'I', before: '<em>', after: '</em>' },
  { label: 'Link', icon: 'link', before: '<a href="https://">', after: '</a>' },
  { label: 'Bullet list', text: '• —', before: '<ul>\n  <li>', after: '</li>\n</ul>', block: true },
  { label: 'Numbered list', text: '1.', before: '<ol>\n  <li>', after: '</li>\n</ol>', block: true },
  { label: 'Quote', icon: 'quote', before: '<blockquote>', after: '</blockquote>', block: true },
]

export function RichTextEditor({
  id,
  value,
  onChange,
  rows = 14,
  dir = 'ltr',
}: {
  id: string
  value: string
  onChange: (value: string) => void
  rows?: number
  dir?: 'ltr' | 'rtl'
}) {
  const textarea = useRef<HTMLTextAreaElement>(null)
  const [preview, setPreview] = useState(false)

  const apply = (command: Command) => {
    const element = textarea.current
    if (!element) return

    const start = element.selectionStart
    const end = element.selectionEnd
    const selection = value.slice(start, end)

    const inserted = `${command.before}${selection}${command.after}`
    const next = value.slice(0, start) + inserted + value.slice(end)

    onChange(next)

    // Put the caret between the tags when nothing was selected, so typing
    // continues inside the element that was just inserted.
    requestAnimationFrame(() => {
      element.focus()
      const caret = selection ? start + inserted.length : start + command.before.length
      element.setSelectionRange(caret, caret)
    })
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface-raised focus-within:border-cedar-600 focus-within:ring-4 focus-within:ring-cedar-600/10">
      <div className="flex flex-wrap items-center gap-1 border-b border-line bg-surface-sunken px-2 py-1.5">
        {COMMANDS.map((command) => (
          <button
            key={command.label}
            type="button"
            onClick={() => apply(command)}
            title={command.label}
            aria-label={command.label}
            className="flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-semibold text-content-muted transition-colors hover:bg-surface-raised hover:text-content"
          >
            {command.icon ? <Icon name={command.icon} size={15} /> : command.text}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setPreview((current) => !current)}
          className={cn(
            'ms-auto flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors',
            preview
              ? 'bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
              : 'text-content-muted hover:bg-surface-raised hover:text-content',
          )}
        >
          <Icon name="eye" size={14} />
          Preview
        </button>
      </div>

      {preview ? (
        <div
          className="rich-text max-h-[32rem] min-h-[12rem] overflow-y-auto p-5"
          dir={dir}
          dangerouslySetInnerHTML={{ __html: value || '<p class="opacity-50">Nothing to preview.</p>' }}
        />
      ) : (
        <textarea
          ref={textarea}
          id={id}
          value={value}
          rows={rows}
          dir={dir}
          onChange={(event) => onChange(event.target.value)}
          spellCheck
          className="w-full resize-y bg-transparent p-4 font-mono text-sm leading-relaxed text-content outline-none"
        />
      )}
    </div>
  )
}
