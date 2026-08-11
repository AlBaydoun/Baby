/**
 * Password policy.
 *
 * Kept apart from `password.ts` because that module imports bcrypt, which must
 * never be pulled into a browser bundle. The admin's password form runs this
 * check while the user types; the server runs the identical function before
 * accepting a change, so the two can never disagree about what is acceptable.
 */

export type PasswordCheck = {
  ok: boolean
  /** 0–4, used to fill the strength meter. */
  score: number
  problems: string[]
}

export function checkPasswordStrength(password: string): PasswordCheck {
  const problems: string[] = []

  if (password.length < 10) problems.push('Use at least 10 characters.')
  if (!/[a-z]/.test(password)) problems.push('Add a lowercase letter.')
  if (!/[A-Z]/.test(password)) problems.push('Add an uppercase letter.')
  if (!/[0-9]/.test(password)) problems.push('Add a digit.')
  if (!/[^A-Za-z0-9]/.test(password)) problems.push('Add a symbol.')
  if (password.length > 0 && /^(.)\1+$/.test(password)) {
    problems.push('Do not repeat a single character.')
  }

  const common = ['password', '12345678', 'qwerty', 'admin', 'letmein', 'humansduty']
  if (common.some((entry) => password.toLowerCase().includes(entry))) {
    problems.push('Avoid common words and the organisation name.')
  }

  const variety = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length
  const score = Math.max(0, Math.min(4, Math.floor((password.length / 6) * (variety / 2))))

  return { ok: problems.length === 0, score, problems }
}
