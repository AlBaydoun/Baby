'use client'

import { useState } from 'react'

import { AVAILABILITY_OPTIONS, GOVERNORATES, VOLUNTEER_INTEREST_OPTIONS } from '@/lib/constants'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localized'

import {
  CheckboxField,
  ChipGroup,
  FormAlert,
  HoneypotField,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from './fields'
import { errorFor, useFormSubmit } from './use-form-submit'

export function VolunteerForm({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale)
  const { state, submit } = useFormSubmit('/api/volunteer')

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    governorate: '',
    city: '',
    occupation: '',
    motivation: '',
    experienceNote: '',
    website: '',
  })
  const [interests, setInterests] = useState<string[]>([])
  const [availability, setAvailability] = useState<string[]>([])
  const [skills, setSkills] = useState('')
  const [languages, setLanguages] = useState('')
  const [hasExperience, setHasExperience] = useState(false)
  const [consentGiven, setConsentGiven] = useState(false)

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }))

  const toggle = (list: string[], setList: (value: string[]) => void) => (value: string) =>
    setList(list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value])

  const splitList = (value: string) =>
    value
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await submit({
      ...form,
      interests,
      availability,
      skills: splitList(skills),
      languages: splitList(languages),
      hasExperience,
      consentGiven,
    })
  }

  if (state.status === 'success') {
    return <FormAlert tone="success" title={dict.volunteer.success} />
  }

  return (
    <form onSubmit={onSubmit} className="relative space-y-8" noValidate>
      <HoneypotField value={form.website} onChange={set('website')} />

      {state.status === 'error' ? (
        <FormAlert tone="error" title={dict.forms.errorTitle}>
          {state.message}
        </FormAlert>
      ) : null}

      <fieldset className="space-y-6">
        <legend className="sr-only">{dict.forms.name}</legend>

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
            required
            autoComplete="tel"
            dir="ltr"
            error={errorFor(state, 'phone')}
          />
          <TextField
            id="dateOfBirth"
            type="date"
            label={dict.volunteer.dateOfBirth}
            value={form.dateOfBirth}
            onChange={set('dateOfBirth')}
            error={errorFor(state, 'dateOfBirth')}
          />
          <SelectField
            id="governorate"
            label={dict.forms.governorate}
            value={form.governorate}
            onChange={set('governorate')}
            placeholder={dict.forms.selectPlaceholder}
            options={GOVERNORATES.map((entry) => ({
              value: entry.key,
              label: t(entry.name, locale),
            }))}
            error={errorFor(state, 'governorate')}
          />
          <TextField
            id="city"
            label={dict.forms.city}
            value={form.city}
            onChange={set('city')}
            error={errorFor(state, 'city')}
          />
        </div>

        <TextField
          id="occupation"
          label={dict.volunteer.occupation}
          value={form.occupation}
          onChange={set('occupation')}
          error={errorFor(state, 'occupation')}
        />
      </fieldset>

      <ChipGroup
        legend={dict.volunteer.interests}
        options={VOLUNTEER_INTEREST_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        }))}
        selected={interests}
        onToggle={toggle(interests, setInterests)}
        error={errorFor(state, 'interests')}
      />

      <ChipGroup
        legend={dict.volunteer.availability}
        options={AVAILABILITY_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        }))}
        selected={availability}
        onToggle={toggle(availability, setAvailability)}
        error={errorFor(state, 'availability')}
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          id="skills"
          label={dict.volunteer.skills}
          value={skills}
          onChange={setSkills}
          help="Separate with commas"
          error={errorFor(state, 'skills')}
        />
        <TextField
          id="languages"
          label={dict.volunteer.languages}
          value={languages}
          onChange={setLanguages}
          help="Separate with commas"
          error={errorFor(state, 'languages')}
        />
      </div>

      <TextArea
        id="motivation"
        label={dict.volunteer.motivation}
        value={form.motivation}
        onChange={set('motivation')}
        rows={6}
        maxLength={3000}
        required
        error={errorFor(state, 'motivation')}
      />

      <div className="space-y-4">
        <CheckboxField
          id="hasExperience"
          label={dict.volunteer.experience}
          checked={hasExperience}
          onChange={setHasExperience}
        />
        {hasExperience ? (
          <TextArea
            id="experienceNote"
            label={dict.volunteer.experienceNote}
            value={form.experienceNote}
            onChange={set('experienceNote')}
            rows={4}
            maxLength={2000}
            error={errorFor(state, 'experienceNote')}
          />
        ) : null}
      </div>

      <CheckboxField
        id="consentGiven"
        label={dict.volunteer.consent}
        checked={consentGiven}
        onChange={setConsentGiven}
        error={errorFor(state, 'consentGiven')}
      />

      <SubmitButton loading={state.status === 'submitting'} loadingLabel={dict.forms.submitting}>
        {dict.common.submit}
      </SubmitButton>
    </form>
  )
}
