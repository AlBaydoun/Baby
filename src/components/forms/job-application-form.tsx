'use client'

import { useState } from 'react'

import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'

import { FormAlert, HoneypotField, SubmitButton, TextArea, TextField } from './fields'
import { errorFor, useFormSubmit } from './use-form-submit'

export function JobApplicationForm({ jobId, locale }: { jobId: string; locale: Locale }) {
  const dict = getDictionary(locale)
  const { state, submit } = useFormSubmit('/api/careers/apply')

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    cvUrl: '',
    portfolioUrl: '',
    coverLetter: '',
    website: '',
  })

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }))

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await submit({ ...form, jobId })
  }

  if (state.status === 'success') {
    return <FormAlert tone="success" title={dict.careers.applicationSuccess} />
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
          id="portfolioUrl"
          type="url"
          label={dict.careers.portfolio}
          value={form.portfolioUrl}
          onChange={set('portfolioUrl')}
          dir="ltr"
          error={errorFor(state, 'portfolioUrl')}
        />
      </div>

      <TextField
        id="cvUrl"
        type="url"
        label={dict.careers.uploadCv}
        value={form.cvUrl}
        onChange={set('cvUrl')}
        dir="ltr"
        help="Paste a link to your CV (Google Drive, Dropbox, OneDrive or a personal site)."
        error={errorFor(state, 'cvUrl')}
      />

      <TextArea
        id="coverLetter"
        label={dict.careers.coverLetter}
        value={form.coverLetter}
        onChange={set('coverLetter')}
        rows={10}
        maxLength={8000}
        required
        error={errorFor(state, 'coverLetter')}
      />

      <SubmitButton loading={state.status === 'submitting'} loadingLabel={dict.forms.submitting}>
        {dict.careers.applyNow}
      </SubmitButton>

      <p className="text-sm leading-relaxed text-content-subtle">{dict.careers.equalOpportunity}</p>
    </form>
  )
}
