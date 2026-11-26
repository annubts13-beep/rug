import { adminRoute, json, fail, readJson, str } from '@/lib/http'
import { getLead, updateLead } from '@/lib/services/leads'
import { getSettings } from '@/lib/services/settings'
import { sendEmail } from '@/lib/services/email'
import { followUpEmail } from '@/lib/services/email/templates'
import { db } from '@/lib/services/db'

// Sends a follow-up email. Only allowed when the lead gave an email AND consent.
export const POST = adminRoute<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  const { id } = await ctx.params
  const lead = await getLead(id)
  if (!lead) return fail('Lead not found', 404)
  if (!lead.email) return fail('This lead has no email address')
  if (!lead.consent) return fail('This lead has not consented to receive emails')
  const b = await readJson(req)
  const subject = str(b.subject, 200)
  const message = str(b.message, 8000)
  if (!subject || !message) return fail('Subject and message are required')
  const s = await getSettings()
  const m = followUpEmail(s, lead.name, subject, message)
  const res = await sendEmail('follow_up', { to: lead.email, ...m, replyTo: s.business.email }, { leadId: lead.id, isCustomer: true, skip: lead.is_demo })
  if (!res.ok) return fail(`Email failed: ${'error' in res ? res.error : ''}`, 502)
  await db().from('leads').update({ last_contacted_at: new Date().toISOString() }).eq('id', lead.id)
  const updated = lead.status === 'new' ? await updateLead(lead.id, { status: 'contacted' }) : { ...lead, last_contacted_at: new Date().toISOString() }
  return json({ ok: true, skipped: 'skipped' in res && res.skipped, lead: updated })
})
