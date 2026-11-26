// Email notification service: applies the demo redirect, sends through the
// configured provider and writes every attempt to the email_log table.
import 'server-only'
import { db } from '../db'
import { emailProvider, type OutgoingEmail } from './provider'
import { optionalEnv } from '@/lib/config'
import { demoBanner } from './templates'

export type EmailKind = 'booking_customer' | 'booking_admin' | 'reminder_customer' | 'reminder_admin' | 'follow_up' | 'cancel_customer' | 'cancel_admin' | 'reschedule_customer' | 'reschedule_admin' | 'test'

export async function sendEmail(kind: EmailKind, msg: OutgoingEmail, meta: { appointmentId?: string; leadId?: string; isCustomer: boolean; skip?: boolean }) {
  const redirect = optionalEnv('EMAIL_REDIRECT_TO')
  let to = msg.to.trim()
  let intended: string | null = null
  let html = msg.html
  let text = msg.text
  if (meta.isCustomer && redirect && to.toLowerCase() !== redirect.toLowerCase()) {
    intended = to
    to = redirect
    html = html.replace('<!--DEMO-->', demoBanner(intended))
    text = `[DEMO MODE: this email was meant for ${intended}]\n\n${text}`
  }
  if (meta.skip) {
    await log(kind, to, intended, msg.subject, 'skipped', null, null, 'Demo record: email suppressed', meta)
    return { ok: true as const, skipped: true }
  }
  const provider = emailProvider()
  const res = await provider.send({ ...msg, to, html, text })
  await log(kind, to, intended, msg.subject, res.ok ? 'sent' : 'failed', provider.name, res.ok ? res.id : null, res.ok ? null : res.error, meta)
  return res
}

async function log(kind: string, to: string, intended: string | null, subject: string, status: string, provider: string | null, providerId: string | null, error: string | null, meta: { appointmentId?: string; leadId?: string }) {
  const { error: e } = await db().from('email_log').insert({ kind, to_email: to, intended_to: intended, subject, status, provider, provider_id: providerId, error, appointment_id: meta.appointmentId || null, lead_id: meta.leadId || null })
  if (e) console.error('[email_log]', e.message)
}

export async function recentEmails(limit = 50) {
  const { data } = await db().from('email_log').select('*').order('created_at', { ascending: false }).limit(limit)
  return data || []
}
