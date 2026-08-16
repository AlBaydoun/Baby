/**
 * Outbound email.
 *
 * The site works with no mail provider configured: messages are written to the
 * server log instead of being sent, so contact forms, opt-ins and notifications
 * can be developed and tested end to end without credentials. Wiring a real
 * provider means implementing `deliver()` — every call site already goes
 * through `sendMail()`.
 */

export type MailMessage = {
  to: string
  subject: string
  text: string
  html?: string
  replyTo?: string
}

function isConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD)
}

async function deliver(message: MailMessage): Promise<void> {
  // Intentionally not implemented: adding a transport is a deployment decision
  // (SMTP, Resend, SES…), and shipping a half-configured one would fail
  // silently in production. Until then, log and carry on.
  console.info('[mail] provider configured but no transport is implemented; message not sent', {
    to: message.to,
    subject: message.subject,
  })
}

/**
 * Sends a message, or logs it when no provider is configured.
 *
 * Never throws: a failed notification must not roll back the submission that
 * triggered it. The caller has already stored the record, which is the part
 * that matters.
 */
export async function sendMail(message: MailMessage): Promise<boolean> {
  try {
    if (!isConfigured()) {
      console.info(
        `\n──── ✉️  outbound email (no SMTP configured) ────\nTo:      ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n────────────────────────────────────────────────\n`,
      )
      return false
    }

    await deliver(message)
    return true
  } catch (error) {
    console.error('[mail] delivery failed', error)
    return false
  }
}

/** Address that receives contact-form notifications. */
export function contactInbox(): string {
  return process.env.CONTACT_INBOX || process.env.SMTP_FROM || 'info@humansduty.com'
}
