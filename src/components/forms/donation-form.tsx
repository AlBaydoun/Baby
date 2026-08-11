'use client'

import { useState } from 'react'

import { Icon } from '@/components/icons'
import { CURRENCIES, DONATION_FREQUENCY_OPTIONS, DONATION_METHOD_OPTIONS } from '@/lib/constants'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import { cn, formatCurrency } from '@/lib/utils'

import {
  CheckboxField,
  FormAlert,
  HoneypotField,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from './fields'
import { errorFor, useFormSubmit } from './use-form-submit'

export type DonationImpact = { amount: number; text: string }

/**
 * Donation form.
 *
 * The amount selector leads, because that is the decision the visitor came to
 * make; identity and payment details follow. Each preset shows what the money
 * buys — an abstract number converts worse than "a month of medication".
 */
export function DonationForm({
  locale,
  suggestedAmounts,
  impacts,
  programs,
}: {
  locale: Locale
  suggestedAmounts: number[]
  impacts: DonationImpact[]
  programs: Array<{ id: string; title: string }>
}) {
  const dict = getDictionary(locale)
  const { state, submit } = useFormSubmit('/api/donate')

  const [amount, setAmount] = useState<number>(suggestedAmounts[2] ?? 100)
  const [customAmount, setCustomAmount] = useState('')
  const [useCustom, setUseCustom] = useState(false)
  const [currency, setCurrency] = useState('USD')
  const [frequency, setFrequency] = useState('ONE_TIME')
  const [method, setMethod] = useState('BANK_TRANSFER')
  const [programId, setProgramId] = useState('')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [wantsReceipt, setWantsReceipt] = useState(true)
  const [form, setForm] = useState({
    donorName: '',
    email: '',
    phone: '',
    country: '',
    message: '',
    website: '',
  })

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }))

  const effectiveAmount = useCustom ? Number(customAmount) || 0 : amount
  const impact = impacts.find((entry) => entry.amount === effectiveAmount)

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await submit({
      ...form,
      amount: effectiveAmount,
      currency,
      frequency,
      method,
      programId: programId || undefined,
      isAnonymous,
      wantsReceipt,
      locale,
    })
  }

  if (state.status === 'success') {
    const reference = (state.data as { reference?: string })?.reference

    return (
      <FormAlert tone="success" title={dict.donate.success}>
        {reference ? (
          <p className="mt-2">
            {dict.donate.reference}:{' '}
            <strong className="font-mono tracking-wide" dir="ltr">
              {reference}
            </strong>
          </p>
        ) : null}
      </FormAlert>
    )
  }

  return (
    <form onSubmit={onSubmit} className="relative space-y-10" noValidate>
      <HoneypotField value={form.website} onChange={set('website')} />

      {state.status === 'error' ? (
        <FormAlert tone="error" title={dict.forms.errorTitle}>
          {state.message}
        </FormAlert>
      ) : null}

      {/* Frequency */}
      <fieldset>
        <legend className="field-label">{dict.donate.frequencyTitle}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DONATION_FREQUENCY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFrequency(option.value)}
              aria-pressed={frequency === option.value}
              className={cn(
                'rounded-2xl border px-4 py-3 text-sm font-semibold transition-all',
                frequency === option.value
                  ? 'border-cedar-700 bg-cedar-900 text-sand-50 dark:bg-cedar-500 dark:text-cedar-950'
                  : 'border-line text-content-muted hover:border-line-strong hover:text-content',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Amount */}
      <fieldset>
        <legend className="field-label">{dict.donate.amountTitle}</legend>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {suggestedAmounts.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setAmount(value)
                setUseCustom(false)
              }}
              aria-pressed={!useCustom && amount === value}
              className={cn(
                'rounded-2xl border px-3 py-4 text-base font-semibold tabular-nums transition-all',
                !useCustom && amount === value
                  ? 'border-ember-500 bg-ember-500 text-white shadow-soft'
                  : 'border-line text-content hover:border-ember-300',
              )}
            >
              {formatCurrency(value, currency, locale)}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setUseCustom(true)}
            aria-pressed={useCustom}
            className={cn(
              'rounded-2xl border px-3 py-4 text-sm font-semibold transition-all',
              useCustom
                ? 'border-ember-500 bg-ember-500 text-white shadow-soft'
                : 'border-line text-content hover:border-ember-300',
            )}
          >
            {dict.donate.customAmount}
          </button>
        </div>

        {useCustom ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_9rem]">
            <TextField
              id="customAmount"
              type="number"
              label={dict.forms.amount}
              value={customAmount}
              onChange={setCustomAmount}
              required
              dir="ltr"
              error={errorFor(state, 'amount')}
            />
            <SelectField
              id="currency"
              label={dict.forms.currency}
              value={currency}
              onChange={setCurrency}
              options={CURRENCIES.map((code) => ({ value: code, label: code }))}
            />
          </div>
        ) : null}

        {impact ? (
          <p className="mt-4 flex items-start gap-2.5 rounded-2xl bg-surface-sunken p-4 text-sm leading-relaxed text-content-muted">
            <Icon name="info" size={17} className="mt-0.5 shrink-0 text-ember-500" />
            {impact.text}
          </p>
        ) : null}
      </fieldset>

      {/* Designation */}
      <SelectField
        id="programId"
        label={dict.donate.designationTitle}
        value={programId}
        onChange={setProgramId}
        placeholder={dict.donate.designationAny}
        options={programs.map((program) => ({ value: program.id, label: program.title }))}
      />

      {/* Method */}
      <SelectField
        id="method"
        label={dict.donate.methodTitle}
        value={method}
        onChange={setMethod}
        options={DONATION_METHOD_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        }))}
        required
      />

      {/* Donor details */}
      <fieldset className="space-y-6">
        <legend className="field-label">{dict.donate.detailsTitle}</legend>

        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            id="donorName"
            label={dict.forms.name}
            value={form.donorName}
            onChange={set('donorName')}
            autoComplete="name"
            error={errorFor(state, 'donorName')}
          />
          <TextField
            id="email"
            type="email"
            label={dict.forms.email}
            value={form.email}
            onChange={set('email')}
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
            id="country"
            label={dict.forms.country}
            value={form.country}
            onChange={set('country')}
            autoComplete="country-name"
            error={errorFor(state, 'country')}
          />
        </div>

        <TextArea
          id="message"
          label={dict.donate.messageLabel}
          value={form.message}
          onChange={set('message')}
          rows={3}
          maxLength={1000}
          error={errorFor(state, 'message')}
        />

        <div className="space-y-3">
          <CheckboxField
            id="isAnonymous"
            label={dict.donate.anonymous}
            checked={isAnonymous}
            onChange={setIsAnonymous}
          />
          <CheckboxField
            id="wantsReceipt"
            label={dict.donate.wantsReceipt}
            checked={wantsReceipt}
            onChange={setWantsReceipt}
            error={errorFor(state, 'email')}
          />
        </div>
      </fieldset>

      <div className="space-y-4">
        <SubmitButton
          loading={state.status === 'submitting'}
          loadingLabel={dict.forms.submitting}
          className="w-full text-base sm:w-auto"
        >
          <Icon name="heart" size={17} />
          {dict.donate.submitPledge} · {formatCurrency(effectiveAmount, currency, locale)}
        </SubmitButton>
        <p className="text-sm leading-relaxed text-content-subtle">{dict.donate.taxNote}</p>
      </div>
    </form>
  )
}
