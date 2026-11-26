// Appointment booking: availability, booking, rescheduling and cancellation.
import 'server-only'
import { db, must, DbError } from './db'
import { getSettings } from './settings'
import { videoProvider } from './video'
import { captureLead } from './leads'
import { emitWebhook } from './webhooks'
import { scheduleReminders, cancelReminders } from './reminders'
import { sendEmail } from './email'
import { bookingCustomerEmail, bookingAdminEmail, cancelEmail, rescheduleEmail, type Appt } from './email/templates'
import { siteUrl, type Settings } from '@/lib/config'
import { addDays, dateKey, weekday, zonedToUtc } from '@/lib/time'

export type Appointment = Appt & {
  lead_id: string | null; meeting_provider: string; meeting_room: string; reschedule_count: number
  cancelled_at: string | null; cancel_reason: string | null; is_demo: boolean; created_at: string; updated_at: string
}

export const manageUrl = (a: { manage_token: string }) => `${siteUrl()}/booking/${a.manage_token}`
export const adminApptUrl = (a: { id: string }) => `${siteUrl()}/admin/appointments?open=${a.id}`

/** Available slots for each day in the booking window, as UTC ISO strings. */
export async function getAvailability(opts: { from?: string; days?: number } = {}) {
  const s = await getSettings()
  const now = Date.now()
  const start = opts.from && /^\d{4}-\d{2}-\d{2}$/.test(opts.from) ? opts.from : dateKey(new Date(), s.timezone)
  const days = Math.min(opts.days || s.bookingWindowDays, s.bookingWindowDays)
  const lastAllowed = now + s.bookingWindowDays * 86400000
  const rangeStart = zonedToUtc(start, '00:00', s.timezone)
  const rangeEnd = zonedToUtc(addDays(start, days + 1), '00:00', s.timezone)
  const taken = must(await db().from('appointments').select('start_at,end_at').eq('status', 'scheduled').gte('end_at', rangeStart.toISOString()).lte('start_at', rangeEnd.toISOString())) as { start_at: string; end_at: string }[]
  const busy = taken.map((t) => [new Date(t.start_at).getTime(), new Date(t.end_at).getTime()] as const)
  const out: { date: string; slots: { start: string; label: string; available: boolean }[] }[] = []
  for (let i = 0; i < days; i++) {
    const d = addDays(start, i)
    if (!s.availableDays.includes(weekday(d))) {
      out.push({ date: d, slots: [] })
      continue
    }
    const slots = s.timeSlots.map((t) => {
      const st = zonedToUtc(d, t, s.timezone)
      const en = st.getTime() + s.durationMinutes * 60000
      const tooSoon = st.getTime() < now + s.minNoticeMinutes * 60000
      const tooFar = st.getTime() > lastAllowed
      const clash = busy.some(([b0, b1]) => st.getTime() < b1 && en > b0)
      return { start: st.toISOString(), label: t, available: !tooSoon && !tooFar && !clash }
    })
    out.push({ date: d, slots })
  }
  return { timezone: s.timezone, durationMinutes: s.durationMinutes, days: out }
}

/** True if `startIso` is one of the configured slots and is free. */
async function isBookableSlot(s: Settings, startIso: string, ignoreId?: string) {
  const st = new Date(startIso)
  if (isNaN(st.getTime())) return { ok: false, error: 'Invalid time' }
  const d = dateKey(st, s.timezone)
  if (!s.availableDays.includes(weekday(d))) return { ok: false, error: 'We are closed on that day' }
  const match = s.timeSlots.some((t) => zonedToUtc(d, t, s.timezone).getTime() === st.getTime())
  if (!match) return { ok: false, error: 'That time is not an available slot' }
  if (st.getTime() < Date.now() + s.minNoticeMinutes * 60000) return { ok: false, error: 'That time is too soon. Please pick a later slot.' }
  if (st.getTime() > Date.now() + s.bookingWindowDays * 86400000) return { ok: false, error: 'That date is too far ahead' }
  return checkOverlap(st, s.durationMinutes, ignoreId)
}

async function checkOverlap(st: Date, duration: number, ignoreId?: string) {
  const en = new Date(st.getTime() + duration * 60000)
  let q = db().from('appointments').select('id').eq('status', 'scheduled').lt('start_at', en.toISOString()).gt('end_at', st.toISOString())
  if (ignoreId) q = q.neq('id', ignoreId)
  const clash = must(await q) as { id: string }[]
  if (clash.length) return { ok: false, error: 'Sorry, that time was just booked. Please choose another slot.', conflict: true }
  return { ok: true as const }
}

export type BookingInput = {
  name: string; email: string; phone: string; room: string; rug_size: string; color: string; requirements?: string
  start: string; timezone: string; consent?: boolean; visitor_id?: string | null
  isDemo?: boolean; suppressEmails?: boolean
  /** Admin-only: allow any start time (used for the "test booking in N minutes" tool). */
  bypassSlotRules?: boolean
}

export async function bookAppointment(input: BookingInput) {
  const s = await getSettings()
  const check = input.bypassSlotRules ? await checkOverlap(new Date(input.start), s.durationMinutes) : await isBookableSlot(s, input.start)
  if (!check.ok) return { ok: false as const, status: 'conflict' in check && check.conflict ? 409 : 400, error: check.error! }

  const startAt = new Date(input.start)
  const endAt = new Date(startAt.getTime() + s.durationMinutes * 60000)
  const lead = await captureLead({
    name: input.name, email: input.email, phone: input.phone, source: 'booking', room: input.room, rug_size: input.rug_size, color: input.color,
    message: input.requirements || null, consent: input.consent, visitor_id: input.visitor_id, status: 'interested', is_demo: input.isDemo,
  })

  const id = crypto.randomUUID()
  const meeting = await videoProvider().createMeeting({ appointmentId: id, title: `Rug consultation with ${input.name}`, startAt })

  let appt: Appointment
  try {
    appt = must(
      await db().from('appointments').insert({
        id, lead_id: lead.id, name: input.name, email: input.email.toLowerCase(), phone: input.phone, room: input.room, rug_size: input.rug_size,
        color: input.color, requirements: input.requirements || null, start_at: startAt.toISOString(), end_at: endAt.toISOString(),
        customer_timezone: input.timezone, meeting_provider: meeting.provider, meeting_room: meeting.roomId, meeting_url: meeting.url, is_demo: !!input.isDemo,
      }).select('*').single(),
    ) as Appointment
  } catch (e) {
    // The partial unique index rejects a second booking for the same start time.
    if (e instanceof DbError && e.code === '23505') return { ok: false as const, status: 409, error: 'Sorry, that time was just booked. Please choose another slot.' }
    throw e
  }

  if (s.notifications.reminders) await scheduleReminders(appt, s)
  const skip = !!input.suppressEmails
  const results: Record<string, unknown> = {}
  if (s.notifications.customerConfirmation) {
    const m = bookingCustomerEmail(s, appt, manageUrl(appt))
    results.customer = await sendEmail('booking_customer', { to: appt.email, ...m, replyTo: s.business.email }, { appointmentId: appt.id, leadId: lead.id, isCustomer: true, skip })
  }
  if (s.notifications.adminNotification) {
    const m = bookingAdminEmail(s, appt, adminApptUrl(appt))
    results.admin = await sendEmail('booking_admin', { to: s.adminEmail, ...m, replyTo: appt.email }, { appointmentId: appt.id, leadId: lead.id, isCustomer: false, skip })
  }
  await emitWebhook('appointment.created', appt)
  return { ok: true as const, appointment: appt, emails: results }
}

export async function getAppointment(id: string) {
  return must(await db().from('appointments').select('*').eq('id', id).maybeSingle()) as Appointment | null
}

export async function getAppointmentByToken(token: string) {
  if (!/^[a-f0-9]{20,64}$/.test(token)) return null
  return must(await db().from('appointments').select('*').eq('manage_token', token).maybeSingle()) as Appointment | null
}

/** Marks scheduled appointments whose end time has passed as completed. */
export async function completePastAppointments() {
  const rows = must(await db().from('appointments').update({ status: 'completed', updated_at: new Date().toISOString() }).eq('status', 'scheduled').lt('end_at', new Date().toISOString()).select('id')) as { id: string }[]
  return rows.length
}

export async function listAppointments(opts: { status?: string; scope?: 'upcoming' | 'past' | 'all'; includeDemo?: boolean } = {}) {
  await completePastAppointments()
  let q = db().from('appointments').select('*').limit(1000)
  if (opts.status && ['scheduled', 'completed', 'cancelled'].includes(opts.status)) q = q.eq('status', opts.status)
  if (opts.scope === 'upcoming') q = q.gte('end_at', new Date().toISOString()).order('start_at', { ascending: true })
  else if (opts.scope === 'past') q = q.lt('end_at', new Date().toISOString()).order('start_at', { ascending: false })
  else q = q.order('start_at', { ascending: false })
  if (opts.includeDemo === false) q = q.eq('is_demo', false)
  return must(await q) as Appointment[]
}

export async function cancelAppointment(id: string, opts: { reason?: string; by: 'admin' | 'customer'; notify?: boolean }) {
  const s = await getSettings()
  const appt = must(
    await db().from('appointments').update({ status: 'cancelled', cancelled_at: new Date().toISOString(), cancel_reason: opts.reason || `Cancelled by ${opts.by}`, updated_at: new Date().toISOString() })
      .eq('id', id).eq('status', 'scheduled').select('*').maybeSingle(),
  ) as Appointment | null
  if (!appt) return { ok: false as const, error: 'Appointment not found or not active' }
  await cancelReminders(appt.id)
  if (opts.notify !== false) {
    const bookUrl = `${siteUrl()}/book`
    const skip = appt.is_demo
    const c = cancelEmail(s, appt, false, bookUrl)
    await sendEmail('cancel_customer', { to: appt.email, ...c }, { appointmentId: appt.id, isCustomer: true, skip })
    const a = cancelEmail(s, appt, true, bookUrl)
    await sendEmail('cancel_admin', { to: s.adminEmail, ...a }, { appointmentId: appt.id, isCustomer: false, skip })
  }
  await emitWebhook('appointment.cancelled', appt)
  return { ok: true as const, appointment: appt }
}

export async function rescheduleAppointment(id: string, newStart: string, opts: { notify?: boolean; bypassSlotRules?: boolean } = {}) {
  const s = await getSettings()
  const current = await getAppointment(id)
  if (!current || current.status !== 'scheduled') return { ok: false as const, status: 404, error: 'Only scheduled appointments can be rescheduled' }
  const check = opts.bypassSlotRules ? await checkOverlap(new Date(newStart), s.durationMinutes, id) : await isBookableSlot(s, newStart, id)
  if (!check.ok) return { ok: false as const, status: 'conflict' in check && check.conflict ? 409 : 400, error: check.error! }
  const st = new Date(newStart)
  let appt: Appointment
  try {
    appt = must(
      await db().from('appointments').update({
        start_at: st.toISOString(), end_at: new Date(st.getTime() + s.durationMinutes * 60000).toISOString(),
        reschedule_count: current.reschedule_count + 1, updated_at: new Date().toISOString(),
      }).eq('id', id).eq('status', 'scheduled').select('*').single(),
    ) as Appointment
  } catch (e) {
    if (e instanceof DbError && e.code === '23505') return { ok: false as const, status: 409, error: 'That time is already booked' }
    throw e
  }
  // Re-arm reminders for the new time (resets already-sent ones so they fire again).
  if (s.notifications.reminders) await scheduleReminders(appt, s, { reset: true })
  if (opts.notify !== false) {
    const links = { manageUrl: manageUrl(appt), adminUrl: adminApptUrl(appt) }
    const skip = appt.is_demo
    const c = rescheduleEmail(s, appt, current.start_at, false, links)
    await sendEmail('reschedule_customer', { to: appt.email, ...c }, { appointmentId: appt.id, isCustomer: true, skip })
    const a = rescheduleEmail(s, appt, current.start_at, true, links)
    await sendEmail('reschedule_admin', { to: s.adminEmail, ...a }, { appointmentId: appt.id, isCustomer: false, skip })
  }
  await emitWebhook('appointment.rescheduled', { ...appt, previous_start_at: current.start_at })
  return { ok: true as const, appointment: appt }
}
