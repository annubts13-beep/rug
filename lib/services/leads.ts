// Lead management: capture, update, list and export leads.
import 'server-only'
import { db, must } from './db'
import { emitWebhook } from './webhooks'
import { linkVisitorToLead } from './analytics'

export const LEAD_STATUSES = ['new', 'contacted', 'interested', 'converted', 'not_interested'] as const
export type LeadStatus = (typeof LEAD_STATUSES)[number]

export type Lead = {
  id: string; name: string; email: string | null; phone: string | null; message: string | null; source: string
  status: LeadStatus; notes: string | null; follow_up_date: string | null; consent: boolean
  room: string | null; rug_size: string | null; color: string | null; visitor_id: string | null
  last_contacted_at: string | null; is_demo: boolean; created_at: string; updated_at: string
}

export type NewLead = {
  name: string; email?: string | null; phone?: string | null; message?: string | null; source?: string
  consent?: boolean; room?: string | null; rug_size?: string | null; color?: string | null; visitor_id?: string | null
  status?: LeadStatus; is_demo?: boolean
}

/** Creates a lead, or merges into an existing lead with the same email. */
export async function captureLead(input: NewLead): Promise<Lead> {
  const email = input.email?.trim().toLowerCase() || null
  if (email) {
    const existing = must(await db().from('leads').select('*').ilike('email', email).order('created_at', { ascending: false }).limit(1).maybeSingle()) as Lead | null
    if (existing) {
      const patch: Partial<Lead> = {
        name: input.name || existing.name,
        phone: input.phone || existing.phone,
        room: input.room || existing.room,
        rug_size: input.rug_size || existing.rug_size,
        color: input.color || existing.color,
        consent: existing.consent || !!input.consent,
        visitor_id: input.visitor_id || existing.visitor_id,
        updated_at: new Date().toISOString(),
      }
      if (input.message) patch.message = existing.message ? `${existing.message}\n\n[${new Date().toISOString().slice(0, 10)}] ${input.message}` : input.message
      if (input.status && existing.status === 'new') patch.status = input.status
      const lead = must(await db().from('leads').update(patch).eq('id', existing.id).select('*').single()) as Lead
      await linkVisitorToLead(input.visitor_id, lead.id)
      await emitWebhook('lead.updated', lead)
      return lead
    }
  }
  const lead = must(
    await db().from('leads').insert({
      name: input.name, email, phone: input.phone || null, message: input.message || null, source: input.source || 'contact_form',
      consent: !!input.consent, room: input.room || null, rug_size: input.rug_size || null, color: input.color || null,
      visitor_id: input.visitor_id || null, status: input.status || 'new', is_demo: !!input.is_demo,
    }).select('*').single(),
  ) as Lead
  await linkVisitorToLead(input.visitor_id, lead.id)
  await emitWebhook('lead.created', lead)
  return lead
}

export async function listLeads(opts: { status?: string; q?: string; includeDemo?: boolean } = {}): Promise<Lead[]> {
  let q = db().from('leads').select('*').order('created_at', { ascending: false }).limit(1000)
  if (opts.status && (LEAD_STATUSES as readonly string[]).includes(opts.status)) q = q.eq('status', opts.status)
  if (opts.includeDemo === false) q = q.eq('is_demo', false)
  if (opts.q) {
    const s = opts.q.replace(/[%,()]/g, ' ').trim()
    if (s) q = q.or(`name.ilike.%${s}%,email.ilike.%${s}%,phone.ilike.%${s}%`)
  }
  return must(await q) as Lead[]
}

export async function getLead(id: string): Promise<Lead | null> {
  return must(await db().from('leads').select('*').eq('id', id).maybeSingle()) as Lead | null
}

export async function updateLead(id: string, patch: { status?: string; notes?: string | null; follow_up_date?: string | null; consent?: boolean; phone?: string; name?: string }) {
  const p: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (patch.status !== undefined) {
    if (!(LEAD_STATUSES as readonly string[]).includes(patch.status)) throw new Error('Invalid status')
    p.status = patch.status
  }
  if (patch.notes !== undefined) p.notes = patch.notes ? String(patch.notes).slice(0, 5000) : null
  if (patch.follow_up_date !== undefined) {
    if (patch.follow_up_date && !/^\d{4}-\d{2}-\d{2}$/.test(patch.follow_up_date)) throw new Error('Invalid follow-up date')
    p.follow_up_date = patch.follow_up_date || null
  }
  if (patch.consent !== undefined) p.consent = !!patch.consent
  if (patch.name) p.name = String(patch.name).slice(0, 120)
  if (patch.phone !== undefined) p.phone = String(patch.phone).slice(0, 40)
  const lead = must(await db().from('leads').update(p).eq('id', id).select('*').single()) as Lead
  await emitWebhook('lead.updated', lead)
  return lead
}

export async function deleteLead(id: string) {
  must(await db().from('leads').delete().eq('id', id))
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v)
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s // avoid spreadsheet formula injection
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function leadsToCsv(leads: Lead[]): string {
  const cols: (keyof Lead)[] = ['created_at', 'name', 'email', 'phone', 'status', 'source', 'consent', 'room', 'rug_size', 'color', 'follow_up_date', 'last_contacted_at', 'notes', 'message', 'is_demo', 'id']
  return [cols.join(','), ...leads.map((l) => cols.map((c) => csvCell(l[c])).join(','))].join('\n')
}
