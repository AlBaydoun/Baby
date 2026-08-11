'use client'

import { useState } from 'react'

import { MESSAGE_TOPIC_OPTIONS } from '@/lib/constants'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'

import {
  FormAlert,
  HoneypotField,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from './fields'
import { errorFor, useFormSubmit } from './use-form-submit'

export function ContactForm({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale)
  const { state, submit, reset } = useFormSubmit('/api/contact')

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    organization: '',
    topic: 'GENERAL',
    subject: '',
    message: '',
    website: '',
  })

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }))

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await submit({ ...form, locale })
  }

  if (state.status === 'success') {
    return (
      <div className="space-y-5">
        <FormAlert tone="success" title={dict.contact.success} />
        <button type="button" onClick={reset} className="btn-outline btn-sm">
          {dict.contact.formTitle}
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="relative space-y-6" noValidate>
      <HoneypotField value={form.website} onChange={set('website')} />

      {state.status === 'error' ? (
        <FormAlert tone="error" title={dict.forms.errorTitle}>
          {state.message}
        </FormAlert>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          id="name"
          label={dict.forms.name}
          value={form.name}
          onChange={set('name')}
          required
          autoComplete="name"
          error={errorFor(state, 'name')}
        />
        <TextField
          id="email"
          type="email"
          label={dict.forms.email}
          value={form.email}
          onChange={set('email')}
          required
          autoComplete="email"
          dir="ltr"
          error={errorFor(state, 'email')}
        />
        <TextField
          id="phone"
          type="tel"
          label={dict.forms.phone}
          value={form.phone}
          onChange={set('phone')}
          autoComplete="tel"
          dir="ltr"
          error={errorFor(state, 'phone')}
        />
        <TextField
          id="organization"
          label={dict.contact.organization}
          value={form.organization}
          onChange={set('organization')}
          autoComplete="organization"
          error={errorFor(state, 'organization')}
        />
      </div>

      <SelectField
        id="topic"
        label={dict.contact.topic}
        value={form.topic}
        onChange={set('topic')}
        options={MESSAGE_TOPIC_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
        required
        error={errorFor(state, 'topic')}
      />

      <TextField
        id="subject"
        label={dict.contact.subject}
        value={form.subject}
        onChange={set('subject')}
        required
        error={errorFor(state, 'subject')}
      />

      <TextArea
        id="message"
        label={dict.contact.message}
        value={form.message}
        onChange={set('message')}
        rows={7}
        maxLength={5000}
        required
        error={errorFor(state, 'message')}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SubmitButton loading={state.status === 'submitting'} loadingLabel={dict.forms.submitting}>
          {dict.common.submit}
        </SubmitButton>
        <p className="text-sm text-content-subtle">{dict.forms.privacyNote}</p>
      </div>
    </form>
  )
}
