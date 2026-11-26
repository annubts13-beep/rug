import { adminRoute, json } from '@/lib/http'
import { db, must } from '@/lib/services/db'
import { getAnalytics } from '@/lib/services/analytics'
import { listAppointments } from '@/lib/services/appointments'
import { getSettings } from '@/lib/services/settings'

export const GET = adminRoute(async (req) => {
  const includeDemo = new URL(req.url).searchParams.get('demo') !== '0'
  const s = await getSettings()
  const [analytics, appts] = await Promise.all([getAnalytics({ days: 30, includeDemo, timeZone: s.timezone }), listAppointments({ includeDemo })])
  let lq = db().from('leads').select('id,status,source,created_at,name,email,follow_up_date,visitor_id')
  if (!includeDemo) lq = lq.eq('is_demo', false)
  const leads = must(await lq.order('created_at', { ascending: false }).limit(2000)) as any[]
  const now = Date.now()
  const upcoming = appts.filter((a) => a.status === 'scheduled' && new Date(a.end_at).getTime() >= now).sort((a, b) => a.start_at.localeCompare(b.start_at))
  const byStatus = (st: string) => leads.filter((l) => l.status === st).length
  const uv = analytics.totals.uniqueVisitors
  const today = new Date().toISOString().slice(0, 10)
  return json({
    visitors: analytics.totals,
    series: analytics.series,
    leads: { total: leads.length, new: byStatus('new'), contacted: byStatus('contacted'), interested: byStatus('interested'), converted: byStatus('converted'), notInterested: byStatus('not_interested'), recent: leads.slice(0, 6), followUpsDue: leads.filter((l) => l.follow_up_date && l.follow_up_date <= today && !['converted', 'not_interested'].includes(l.status)) },
    appointments: { upcoming: upcoming.length, completed: appts.filter((a) => a.status === 'completed').length, cancelled: appts.filter((a) => a.status === 'cancelled').length, total: appts.length, next: upcoming.slice(0, 5) },
    conversion: {
      visitorToLead: uv ? Math.min(100, +((leads.filter((l) => l.visitor_id && now - new Date(l.created_at).getTime() < 30 * 86400000).length / uv) * 100).toFixed(1)) : 0,
      leadToBooking: leads.length ? Math.min(100, +((new Set(appts.map((a) => a.lead_id).filter(Boolean)).size / leads.length) * 100).toFixed(1)) : 0,
      leadToCustomer: leads.length ? +((byStatus('converted') / leads.length) * 100).toFixed(1) : 0,
    },
    timezone: s.timezone,
  })
})
