// Reminder scheduling. Reminders are rows in the `reminders` table, created when an
// appointment is booked. A background scheduler (Supabase pg_cron, every minute)
// calls /api/cron/reminders, which runs processDueReminders(). Nothing depends on
// a browser being open.
//
// Duplicate protection:
//  1. A unique key (appointment_id, offset_minutes, recipient) means each reminder
//     exists only once.
//  2. Each run "claims" a row with a conditional UPDATE (status pending -> sending).
//     Only one run can win that update, so overlapping runs never double-send.
// Cancelled appointments: their pending reminders are cancelled, and the sender
// re-checks the appointment status right before sending.
// Rescheduled appointments: reminders are re-armed for the new time.
import 'server-only'
import { db, must } from './db'
import { getSettings } from './settings'
import { sendEmail } from './email'
import { reminderEmail, type Appt } from './email/templates'
import { siteUrl, type Settings } from '@/lib/config'

const RECIPIENTS = ['customer', 'admin'] as const

export async function scheduleReminders(appt: { id: string; start_at: string }, s: Settings, _opts: { reset?: boolean } = {}) {
  const start = new Date(appt.start_at).getTime()
  const rows = s.notifications.reminderOffsets.flatMap((m) =>
    RECIPIENTS.map((r) => ({
      appointment_id: appt.id, offset_minutes: m, recipient: r, send_at: new Date(start - m * 60000).toISOString(),
      status: 'pending', attempts: 0, sent_at: null, last_error: null, updated_at: new Date().toISOString(),
    })),
  )
  if (!rows.length) return
  must(await db().from('reminders').upsert(rows, { onConflict: 'appointment_id,offset_minutes,recipient' }))
  // Offsets removed from settings since booking: stop them.
  must(await db().from('reminders').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('appointment_id', appt.id).eq('status', 'pending').not('offset_minutes', 'in', `(${s.notifications.reminderOffsets.join(',') || 0})`))
}

export async function cancelReminders(appointmentId: string) {
  must(await db().from('reminders').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('appointment_id', appointmentId).in('status', ['pending', 'failed']))
}

type DueRow = { id: number; appointment_id: string; offset_minutes: number; recipient: 'customer' | 'admin'; send_at: string; attempts: number }

export async function processDueReminders() {
  const s = await getSettings()
  const nowIso = new Date().toISOString()
  const report = { checked: 0, sent: 0, failed: 0, skipped: 0, cancelled: 0, details: [] as string[] }

  // Rows stuck in "sending" for >5 minutes (crashed run) are marked failed, never re-sent blindly.
  await db().from('reminders').update({ status: 'failed', last_error: 'Run interrupted', updated_at: nowIso }).eq('status', 'sending').lt('updated_at', new Date(Date.now() - 5 * 60000).toISOString())

  const due = must(await db().from('reminders').select('id,appointment_id,offset_minutes,recipient,send_at,attempts').eq('status', 'pending').lte('send_at', nowIso).order('send_at').limit(50)) as DueRow[]
  report.checked = due.length
  if (!due.length) return report

  const apptIds = [...new Set(due.map((d) => d.appointment_id))]
  const appts = must(await db().from('appointments').select('*').in('id', apptIds)) as (Appt & { is_demo: boolean })[]
  const byId = new Map(appts.map((a) => [a.id, a]))

  for (const r of due) {
    // Claim the row atomically. If another run already claimed it, skip.
    const claimed = must(await db().from('reminders').update({ status: 'sending', attempts: r.attempts + 1, updated_at: new Date().toISOString() }).eq('id', r.id).eq('status', 'pending').select('id')) as { id: number }[]
    if (!claimed.length) continue

    const a = byId.get(r.appointment_id)
    const finish = (status: string, err?: string) =>
      db().from('reminders').update({ status, last_error: err || null, sent_at: status === 'sent' ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq('id', r.id)

    if (!a || a.status !== 'scheduled') {
      await finish('cancelled', 'Appointment no longer scheduled')
      report.cancelled++
      continue
    }
    // Too late to be useful (meeting already started): don't send a stale reminder.
    if (Date.now() >= new Date(a.start_at).getTime()) {
      await finish('skipped', 'Meeting already started')
      report.skipped++
      continue
    }
    if (!s.notifications.reminders) {
      await finish('cancelled', 'Reminders disabled in settings')
      report.cancelled++
      continue
    }
    const minutesLeft = Math.max(1, Math.round((new Date(a.start_at).getTime() - Date.now()) / 60000))
    const shown = Math.min(r.offset_minutes, minutesLeft)
    const forAdmin = r.recipient === 'admin'
    const links = { manageUrl: `${siteUrl()}/booking/${a.manage_token}`, adminUrl: `${siteUrl()}/admin/appointments?open=${a.id}` }
    const m = reminderEmail(s, a, shown, forAdmin, links)
    const res = await sendEmail(forAdmin ? 'reminder_admin' : 'reminder_customer', { to: forAdmin ? s.adminEmail : a.email, ...m }, { appointmentId: a.id, isCustomer: !forAdmin, skip: a.is_demo })
    if (res.ok) {
      await finish('sent')
      report.sent++
      report.details.push(`${r.offset_minutes}min -> ${r.recipient} (${a.name})`)
    } else {
      // Retry on the next run (up to 3 attempts) while the meeting hasn't started.
      const retry = r.attempts + 1 < 3
      await db().from('reminders').update({ status: retry ? 'pending' : 'failed', last_error: 'error' in res ? res.error : 'unknown', updated_at: new Date().toISOString() }).eq('id', r.id)
      report.failed++
    }
  }
  return report
}

export async function remindersFor(appointmentId: string) {
  return must(await db().from('reminders').select('*').eq('appointment_id', appointmentId).order('send_at')) as any[]
}

export async function upcomingReminders(limit = 30) {
  return must(await db().from('reminders').select('*, appointments(name,start_at,status)').order('send_at', { ascending: false }).limit(limit)) as any[]
}
