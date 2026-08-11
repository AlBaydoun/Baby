import { z } from 'zod'

import {
  AVAILABILITY_OPTIONS,
  CURRENCIES,
  DONATION_FREQUENCIES,
  DONATION_METHODS,
  GOVERNORATE_KEYS,
  MESSAGE_TOPICS,
  VOLUNTEER_INTERESTS,
} from '@/lib/constants'
import { LOCALES } from '@/lib/i18n/config'

/**
 * Validation for every public-facing form.
 *
 * These schemas are the contract between the browser and the database. They are
 * intentionally stricter than the columns behind them — a phone field that
 * accepts 500 characters of anything is a spam vector, not a convenience.
 */

/** Lebanese and international formats: digits, spaces, +, -, (), 6–20 chars. */
const phone = z
  .string()
  .trim()
  .min(6, 'Enter a valid phone number')
  .max(24, 'Enter a valid phone number')
  .regex(/^[+]?[\d\s()./-]{6,24}$/, 'Enter a valid phone number')

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(320)

const name = z.string().trim().min(2, 'Enter your full name').max(120)

const localeField = z.enum(LOCALES).default('en')

/**
 * Anti-automation fields present on every public form.
 *
 * `website` is a honeypot the CSS hides; `renderedAt` is the timestamp the form
 * was drawn, used to reject submissions that arrive impossibly fast.
 */
export const antiSpamFields = {
  website: z.string().max(200).optional(),
  renderedAt: z.union([z.number(), z.string()]).optional(),
}

// --- Contact ---------------------------------------------------------------

export const contactSchema = z.object({
  name,
  email,
  phone: phone.optional().or(z.literal('')),
  organization: z.string().trim().max(160).optional().or(z.literal('')),
  subject: z.string().trim().min(3, 'Add a subject').max(200),
  message: z.string().trim().min(20, 'Please write at least 20 characters').max(5000),
  topic: z.enum(MESSAGE_TOPICS).default('GENERAL'),
  locale: localeField,
  ...antiSpamFields,
})

export type ContactInput = z.infer<typeof contactSchema>

// --- Newsletter ------------------------------------------------------------

export const newsletterSchema = z.object({
  email,
  name: z.string().trim().max(120).optional().or(z.literal('')),
  locale: localeField,
  source: z.string().trim().max(60).default('website'),
  ...antiSpamFields,
})

// --- Volunteering ----------------------------------------------------------

export const volunteerSchema = z.object({
  name,
  email,
  phone,
  dateOfBirth: z
    .string()
    .optional()
    .or(z.literal(''))
    .refine(
      (value) => {
        if (!value) return true
        const date = new Date(value)
        if (Number.isNaN(date.getTime())) return false
        const age = (Date.now() - date.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
        return age >= 16 && age <= 100
      },
      { message: 'Volunteers must be at least 16 years old' },
    ),
  governorate: z.enum(GOVERNORATE_KEYS as [string, ...string[]]).optional().or(z.literal('')),
  city: z.string().trim().max(120).optional().or(z.literal('')),
  occupation: z.string().trim().max(160).optional().or(z.literal('')),
  interests: z.array(z.enum(VOLUNTEER_INTERESTS)).min(1, 'Choose at least one area').max(12),
  availability: z.array(z.enum(AVAILABILITY_OPTIONS.map((o) => o.value) as [string, ...string[]])).default([]),
  skills: z.array(z.string().trim().max(80)).max(20).default([]),
  languages: z.array(z.string().trim().max(40)).max(10).default([]),
  motivation: z.string().trim().min(30, 'Tell us a little more — at least 30 characters').max(3000),
  hasExperience: z.boolean().default(false),
  experienceNote: z.string().trim().max(2000).optional().or(z.literal('')),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: 'We need your consent to process the application' }),
  }),
  ...antiSpamFields,
})

// --- Event registration ----------------------------------------------------

export const eventRegistrationSchema = z.object({
  eventId: z.string().min(1),
  name,
  email,
  phone: phone.optional().or(z.literal('')),
  organization: z.string().trim().max(160).optional().or(z.literal('')),
  attendees: z.coerce.number().int().min(1).max(20).default(1),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
  ...antiSpamFields,
})

// --- Job application -------------------------------------------------------

export const jobApplicationSchema = z.object({
  jobId: z.string().min(1),
  name,
  email,
  phone: phone.optional().or(z.literal('')),
  coverLetter: z.string().trim().min(50, 'Please write at least 50 characters').max(8000),
  portfolioUrl: z.string().trim().url('Enter a valid URL').max(500).optional().or(z.literal('')),
  cvUrl: z.string().trim().url('Enter a valid URL').max(500).optional().or(z.literal('')),
  ...antiSpamFields,
})

// --- Donation --------------------------------------------------------------

export const donationSchema = z.object({
  amount: z.coerce.number().positive('Enter an amount').max(1_000_000),
  currency: z.enum(CURRENCIES).default('USD'),
  frequency: z.enum(DONATION_FREQUENCIES).default('ONE_TIME'),
  method: z.enum(DONATION_METHODS).default('BANK_TRANSFER'),
  donorName: z.string().trim().max(160).optional().or(z.literal('')),
  email: email.optional().or(z.literal('')),
  phone: phone.optional().or(z.literal('')),
  country: z.string().trim().max(80).optional().or(z.literal('')),
  programId: z.string().max(64).optional().or(z.literal('')),
  designation: z.string().trim().max(200).optional().or(z.literal('')),
  message: z.string().trim().max(1000).optional().or(z.literal('')),
  isAnonymous: z.boolean().default(false),
  wantsReceipt: z.boolean().default(true),
  locale: localeField,
  ...antiSpamFields,
})

export type DonationInput = z.infer<typeof donationSchema>
