// Demo / testing utilities. Everything created here is flagged is_demo = true so it
// can be filtered out of reports and removed with one click. Demo records never
// send email (their emails are logged as "skipped").
import 'server-only'
import { randomUUID } from 'node:crypto'
import { db, must } from './db'
import { recordPageView, type Source } from './analytics'
import { captureLead, type LeadStatus } from './leads'
import { getSettings } from './settings'
import { videoProvider } from './video'
import { scheduleReminders } from './reminders'
import { zonedToUtc, dateKey, addDays, weekday } from '@/lib/time'

const PAGES = ['/', '/', '/', '/#finder', '/rugs', '/rugs?room=living-room', '/rugs?color=navy', '/rugs?size=8x10', '/book', '/#contact', '/rugs?room=outdoor', '/booking/confirmed']
const SOURCES: [Source, number][] = [['google', 38], ['direct', 25], ['social', 17], ['referral', 10], ['search', 6], ['email', 4]]
const DEVICES: ['desktop' | 'mobile' | 'tablet', number][] = [['mobile', 52], ['desktop', 40], ['tablet', 8]]
const COUNTRIES = ['US', 'US', 'US', 'US', 'US', 'CA', 'GB', 'IN']
const UAS = {
  desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  mobile: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  tablet: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/604.1',
}

const pick = <T,>(w: [T, number][]) => {
  const total = w.reduce((a, [, n]) => a + n, 0)
  let r = Math.random() * total
  for (const [v, n] of w) if ((r -= n) <= 0) return v
  return w[0][0]
}
const rand = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** Generates realistic visits spread over the past `days` days. */
export async function generateSampleVisits(visitors = 40, days = 30) {
  let views = 0
  for (let v = 0; v < visitors; v++) {
    const visitorId = `demo-${randomUUID()}`
    const device = pick(DEVICES)
    const country = rand(COUNTRIES)
    const sessions = Math.random() < 0.3 ? 2 + Math.floor(Math.random() * 3) : 1
    const firstAgo = Math.random() * days * 86400000
    for (let s = 0; s < sessions; s++) {
      const sessionId = `demo-${randomUUID()}`
      const source = s === 0 ? pick(SOURCES) : pick([['direct', 60], ['google', 30], ['email', 10]] as [Source, number][])
      const start = Date.now() - firstAgo + s * (Math.random() * 4 * 86400000)
      const pages = 1 + Math.floor(Math.random() * 5)
      for (let p = 0; p < pages; p++) {
        const at = new Date(Math.min(start + p * (20000 + Math.random() * 90000), Date.now() - 1000))
        await recordPageView({ visitorId, sessionId, path: p === 0 ? rand(PAGES.slice(0, 7)) : rand(PAGES), userAgent: UAS[device], device, source, country, newSession: p === 0 && s > 0, isDemo: true, at })
        views++
      }
    }
  }
  return { visitors, views }
}

const PEOPLE = [
  ['Emily Carter', '704-555-0181'], ['Marcus Bell', '980-555-0122'], ['Priya Natarajan', '704-555-0167'], ['Jordan Wells', '828-555-0199'],
  ['Hannah Brooks', '704-555-0110'], ['Luis Ramirez', '980-555-0145'], ['Grace Kim', '704-555-0138'], ['Daniel Foster', '336-555-0172'],
]
const ROOMS = ['living-room', 'bedroom', 'dining', 'hallway', 'entryway', 'outdoor']
const SIZES = ['5x8', '8x10', '9x12', 'runner', 'round', '3x5']
const COLORS = ['navy', 'ivory', 'sage', 'red', 'gray', 'multi']
const STATUSES: LeadStatus[] = ['new', 'new', 'contacted', 'interested', 'converted', 'not_interested', 'interested', 'contacted']
const MESSAGES = [
  'Looking for a large rug for an open-plan living room with a sectional.',
  'Do you deliver to Huntersville? Interested in the in-home trial.',
  'Need two matching runners for a long hallway, about 14 feet.',
  'Want something durable for a dining room with kids and a dog.',
  'Can you help me pick a round rug for an entryway?',
  'Interested in outdoor rugs for a covered patio.',
]

/** Creates sample leads plus a mix of upcoming, completed and cancelled appointments. */
export async function seedSampleData() {
  const s = await getSettings()
  let leads = 0
  let appts = 0
  for (let i = 0; i < PEOPLE.length; i++) {
    const [name, phone] = PEOPLE[i]
    const email = `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`
    const lead = await captureLead({ name, email, phone, source: i % 3 === 0 ? 'booking' : 'contact_form', room: ROOMS[i % 6], rug_size: SIZES[i % 6], color: COLORS[i % 6], message: MESSAGES[i % MESSAGES.length], consent: i % 2 === 0, status: STATUSES[i], is_demo: true })
    leads++
    if (i < 6) {
      // Spread appointments: 2 past/completed, 1 cancelled, 3 upcoming
      const offsetDays = [-6, -2, 3, 1, 2, 5][i]
      let d = addDays(dateKey(new Date(), s.timezone), offsetDays)
      while (!s.availableDays.includes(weekday(d))) d = addDays(d, 1)
      // pick a slot not already used
      const taken = new Set((must(await db().from('appointments').select('start_at').eq('status', 'scheduled')) as { start_at: string }[]).map((r) => new Date(r.start_at).getTime()))
      let start: Date | null = null
      for (const t of [...s.timeSlots].sort(() => Math.random() - 0.5)) {
        const st = zonedToUtc(d, t, s.timezone)
        if (!taken.has(st.getTime())) { start = st; break }
      }
      if (!start) continue
      const status = offsetDays < 0 ? 'completed' : i === 2 ? 'cancelled' : 'scheduled'
      const id = randomUUID()
      const meeting = await videoProvider().createMeeting({ appointmentId: id, title: name, startAt: start })
      const appt = must(await db().from('appointments').insert({
        id, lead_id: lead.id, name, email, phone, room: ROOMS[i % 6], rug_size: SIZES[i % 6], color: COLORS[i % 6], requirements: MESSAGES[i % MESSAGES.length],
        start_at: start.toISOString(), end_at: new Date(start.getTime() + s.durationMinutes * 60000).toISOString(), customer_timezone: s.timezone,
        status, cancelled_at: status === 'cancelled' ? new Date().toISOString() : null, cancel_reason: status === 'cancelled' ? 'Customer had a schedule conflict (demo)' : null,
        meeting_provider: meeting.provider, meeting_room: meeting.roomId, meeting_url: meeting.url, is_demo: true,
        created_at: new Date(Date.now() - (8 - i) * 86400000).toISOString(),
      }).select('*').single()) as any
      if (status === 'scheduled') await scheduleReminders(appt, s)
      appts++
    }
  }
  return { leads, appointments: appts }
}

export async function clearDemoData() {
  const r1 = must(await db().from('appointments').delete().eq('is_demo', true).select('id')) as any[]
  const r2 = must(await db().from('leads').delete().eq('is_demo', true).select('id')) as any[]
  const r3 = must(await db().from('page_views').delete().eq('is_demo', true).select('id')) as any[]
  must(await db().from('visitors').delete().eq('is_demo', true))
  must(await db().from('events').delete().eq('is_demo', true))
  return { appointments: r1.length, leads: r2.length, pageViews: r3.length }
}
