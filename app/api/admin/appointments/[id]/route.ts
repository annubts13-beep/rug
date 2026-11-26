import { adminRoute, json, fail, readJson, str } from '@/lib/http'
import { getAppointment, cancelAppointment, rescheduleAppointment } from '@/lib/services/appointments'
import { remindersFor } from '@/lib/services/reminders'
import { db } from '@/lib/services/db'

type Ctx = { params: Promise<{ id: string }> }

export const GET = adminRoute<Ctx>(async (_req, ctx) => {
  const { id } = await ctx.params
  const a = await getAppointment(id)
  if (!a) return fail('Not found', 404)
  const { data: emails } = await db().from('email_log').select('*').eq('appointment_id', id).order('created_at', { ascending: false })
  return json({ appointment: a, reminders: await remindersFor(id), emails: emails || [] })
})

export const PATCH = adminRoute<Ctx>(async (req, ctx) => {
  const { id } = await ctx.params
  const b = await readJson(req)
  if (b.action === 'cancel') {
    const r = await cancelAppointment(id, { by: 'admin', reason: str(b.reason, 300) || undefined, notify: b.notify !== false })
    return r.ok ? json(r) : fail(r.error)
  }
  if (b.action === 'reschedule') {
    const r = await rescheduleAppointment(id, str(b.start, 40), { notify: b.notify !== false, bypassSlotRules: b.anyTime === true })
    return r.ok ? json(r) : fail(r.error, r.status)
  }
  return fail('Unknown action')
})
