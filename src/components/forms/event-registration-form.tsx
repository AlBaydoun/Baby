'use client'

import { useState } from 'react'

import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'

import { FormAlert, HoneypotField, SubmitButton, TextArea, TextField } from './fields'
import { errorFor, useFormSubmit } from './use-form-submit'

export function EventRegistrationForm({
  eventId,
  locale,
}: {
  eventId: string
  locale: Locale
}) {
  const dict = getDictionary(locale)
  const { state, submit } = useFormSubmit('/api/events/register')

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    organization: '',
    notes: '',
    website: '',
  })
  const [attendees, setAttendees] = useState('1')

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }))

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await submit({ ...form, eventId, attendees: Number(attendees) || 1 })
  }

  if (state.status === 'success') {
    const waitlisted = Boolean((state.data as { waitlisted?: boolean })?.waitlisted)

    return (
      <FormAlert tone="success" title={dict.events.registrationSuccess}>
        {waitlisted ? (
          <p>
            This event is at capacity, so you have been added to the waiting list. We will contact
            you if a place opens up.
          </p>
        ) : null}
      </FormAlert>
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
          id="attendees"
          type="number"
          label={dict.events.capacity}
          value={attendees}
          onChange={setAttendees}
          dir="ltr"
          error={errorFor(state, 'attendees')}
        />
      </div>

      <TextField
        id="organization"
        label={dict.contact.organization}
        value={form.organization}
        onChange={set('organization')}
        error={errorFor(state, 'organization')}
      />

      <TextArea
        id="notes"
        label={dict.contact.message}
        value={form.notes}
        onChange={set('notes')}
        rows={3}
        maxLength={1000}
        error={errorFor(state, 'notes')}
      />

      <SubmitButton loading={state.status === 'submitting'} loadingLabel={dict.forms.submitting}>
        {dict.events.registerCta}
      </SubmitButton>
    </form>
  )
}
