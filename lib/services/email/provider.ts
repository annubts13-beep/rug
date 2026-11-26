// Email provider layer. To switch providers (SendGrid, Postmark, Amazon SES,
// Mailgun, SMTP...) implement `EmailProvider` and return it from emailProvider().
import 'server-only'
import { Resend } from 'resend'
import { env, optionalEnv } from '@/lib/config'

export type OutgoingEmail = { to: string; subject: string; html: string; text: string; replyTo?: string; tags?: { name: string; value: string }[] }
export type SendResult = { ok: true; id: string | null } | { ok: false; error: string }

export interface EmailProvider {
  name: string
  send(msg: OutgoingEmail): Promise<SendResult>
}

const resendProvider = (): EmailProvider => {
  const client = new Resend(env('RESEND_API_KEY'))
  return {
    name: 'resend',
    async send(msg) {
      const { data, error } = await client.emails.send({
        from: env('EMAIL_FROM', 'Concord Rug Gallery <onboarding@resend.dev>'),
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        replyTo: msg.replyTo,
        tags: msg.tags,
      })
      if (error) return { ok: false, error: `${error.name}: ${error.message}` }
      return { ok: true, id: data?.id ?? null }
    },
  }
}

// Logs instead of sending. Used automatically when RESEND_API_KEY is missing.
const consoleProvider: EmailProvider = {
  name: 'console',
  async send(msg) {
    console.log('[email:console]', msg.to, msg.subject)
    return { ok: true, id: null }
  },
}

let cached: EmailProvider | null = null
export function emailProvider(): EmailProvider {
  if (!cached) cached = optionalEnv('RESEND_API_KEY') ? resendProvider() : consoleProvider
  return cached
}
