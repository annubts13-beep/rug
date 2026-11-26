// Outbound webhooks: lets a CRM, booking platform or automation tool (Zapier, Make,
// n8n, HubSpot workflows...) receive every lead and appointment change.
// Set OUTBOUND_WEBHOOK_URL (and optionally OUTBOUND_WEBHOOK_SECRET for an HMAC
// SHA-256 signature in the X-Signature header).
import 'server-only'
import { createHmac } from 'node:crypto'
import { optionalEnv } from '@/lib/config'

export type WebhookEvent =
  | 'lead.created' | 'lead.updated'
  | 'appointment.created' | 'appointment.rescheduled' | 'appointment.cancelled' | 'appointment.completed'

export async function emitWebhook(event: WebhookEvent, data: unknown) {
  const url = optionalEnv('OUTBOUND_WEBHOOK_URL')
  if (!url) return
  const body = JSON.stringify({ event, sentAt: new Date().toISOString(), data })
  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'X-Event': event }
  const secret = optionalEnv('OUTBOUND_WEBHOOK_SECRET')
  if (secret) headers['X-Signature'] = createHmac('sha256', secret).update(body).digest('hex')
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 4000)
    await fetch(url, { method: 'POST', headers, body, signal: ctrl.signal })
    clearTimeout(t)
  } catch (e) {
    console.warn('[webhook] delivery failed', event, (e as Error).message)
  }
}
