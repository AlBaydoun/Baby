import bcrypt from 'bcryptjs'

/**
 * Cost factor. 12 keeps a hash around ~250ms on modest hardware, which is the
 * usual balance between resisting offline cracking and not stalling logins.
 */
const ROUNDS = 12

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS)
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(plain, hash)
  } catch {
    return false
  }
}

/**
 * Runs a throwaway comparison so that a login attempt for an unknown email
 * takes roughly as long as one for a real account. Without it, response timing
 * leaks which addresses are registered.
 */
export async function fakeVerify(): Promise<void> {
  await bcrypt.compare(
    'timing-equaliser',
    '$2a$12$C6UzMDM.H6dfI/f/IKcEe.4Wl5qGqW1sPjqBqA1IY2ZBQ7z0i0hZi',
  )
}

export type { PasswordCheck } from './password-policy'
export { checkPasswordStrength } from './password-policy'
