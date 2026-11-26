// Privacy-friendly visitor analytics. We store a random first-party visitor id,
// the page path, a classified traffic source and a coarse device type. We do NOT
// store IP addresses, and we never try to identify anonymous visitors. A visitor
// only becomes a named lead when they choose to submit a form.
import 'server-only'
import { db, must } from './db'

export type Source = 'google' | 'search' | 'direct' | 'social' | 'referral' | 'email' | 'paid'

const SOCIAL = ['facebook.', 'instagram.', 'pinterest.', 't.co', 'twitter.', 'x.com', 'linkedin.', 'tiktok.', 'youtube.', 'reddit.', 'nextdoor.', 'threads.']
const SEARCH = ['bing.', 'duckduckgo.', 'yahoo.', 'ecosia.', 'baidu.', 'yandex.', 'brave.']

export function classifySource(referrer: string | null, utmSource: string | null, utmMedium: string | null, ownHost: string | null): Source {
  const us = (utmSource || '').toLowerCase()
  const um = (utmMedium || '').toLowerCase()
  if (um.includes('cpc') || um.includes('paid') || um.includes('ppc')) return 'paid'
  if (um === 'email' || us.includes('newsletter') || us.includes('email')) return 'email'
  if (us) {
    if (us.includes('google')) return 'google'
    if (SOCIAL.some((s) => us.includes(s.replace('.', '')))) return 'social'
    return 'referral'
  }
  if (!referrer) return 'direct'
  let host = ''
  try {
    host = new URL(referrer).hostname.toLowerCase()
  } catch {
    return 'direct'
  }
  if (ownHost && host === ownHost.toLowerCase()) return 'direct'
  if (host.includes('google.')) return 'google'
  if (SEARCH.some((s) => host.includes(s))) return 'search'
  if (SOCIAL.some((s) => host.includes(s))) return 'social'
  if (host.includes('mail.')) return 'email'
  return 'referral'
}

export function classifyDevice(ua: string): 'desktop' | 'mobile' | 'tablet' {
  const u = ua.toLowerCase()
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/.test(u)) return 'tablet'
  if (/mobi|iphone|ipod|android.*mobile|windows phone|blackberry/.test(u)) return 'mobile'
  return 'desktop'
}

export function classifyBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return 'Edge'
  if (/opr\//i.test(ua)) return 'Opera'
  if (/chrome|crios/i.test(ua)) return 'Chrome'
  if (/firefox|fxios/i.test(ua)) return 'Firefox'
  if (/safari/i.test(ua)) return 'Safari'
  return 'Other'
}

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|vercel-|monitor/i
export const isBot = (ua: string) => !ua || BOT.test(ua)

export type PageViewInput = {
  visitorId: string
  sessionId: string
  path: string
  title?: string
  referrer?: string | null
  utmSource?: string | null
  utmMedium?: string | null
  utmCampaign?: string | null
  newSession?: boolean
  userAgent: string
  country?: string | null
  ownHost?: string | null
  isDemo?: boolean
  at?: Date
  // Pre-classified values (used by the demo generator)
  source?: Source
  device?: 'desktop' | 'mobile' | 'tablet'
}

export async function recordPageView(i: PageViewInput) {
  const source = i.source || classifySource(i.referrer || null, i.utmSource || null, i.utmMedium || null, i.ownHost || null)
  const device = i.device || classifyDevice(i.userAgent)
  const at = (i.at || new Date()).toISOString()
  must(
    await db().from('page_views').insert({
      visitor_id: i.visitorId,
      session_id: i.sessionId,
      path: i.path.slice(0, 300),
      title: i.title?.slice(0, 200) || null,
      referrer: i.referrer?.slice(0, 500) || null,
      source,
      device,
      browser: classifyBrowser(i.userAgent),
      country: i.country || null,
      utm_source: i.utmSource || null,
      utm_medium: i.utmMedium || null,
      utm_campaign: i.utmCampaign || null,
      is_new_session: !!i.newSession,
      is_demo: !!i.isDemo,
      created_at: at,
    }),
  )
  must(
    await db().rpc('track_visitor', {
      p_visitor_id: i.visitorId, p_source: source, p_device: device, p_new_session: !!i.newSession, p_is_demo: !!i.isDemo, p_at: at,
    }),
  )
}

export async function recordEvent(name: string, visitorId: string | null, path: string | null, props: Record<string, unknown> = {}, isDemo = false) {
  must(await db().from('events').insert({ name: name.slice(0, 60), visitor_id: visitorId, path, props, is_demo: isDemo }))
}

export async function linkVisitorToLead(visitorId: string | null | undefined, leadId: string) {
  if (!visitorId) return
  await db().from('visitors').update({ lead_id: leadId }).eq('visitor_id', visitorId)
}

// ---------------- Reporting ----------------

type PV = { visitor_id: string; session_id: string; path: string; source: string; device: string; browser: string | null; country: string | null; referrer: string | null; created_at: string; is_new_session: boolean }

async function fetchPageViews(sinceIso: string, includeDemo: boolean): Promise<PV[]> {
  const out: PV[] = []
  const pageSize = 1000
  for (let from = 0; from < 50000; from += pageSize) {
    let q = db().from('page_views').select('visitor_id,session_id,path,source,device,browser,country,referrer,created_at,is_new_session').gte('created_at', sinceIso).order('created_at', { ascending: false }).range(from, from + pageSize - 1)
    if (!includeDemo) q = q.eq('is_demo', false)
    const rows = must(await q) as PV[]
    out.push(...rows)
    if (rows.length < pageSize) break
  }
  return out
}

const countBy = <T,>(rows: T[], key: (r: T) => string) => {
  const m = new Map<string, number>()
  for (const r of rows) m.set(key(r), (m.get(key(r)) || 0) + 1)
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}

export async function getAnalytics(opts: { days: number; includeDemo: boolean; timeZone: string }) {
  const now = Date.now()
  const since = new Date(now - opts.days * 86400000)
  const rows = await fetchPageViews(since.toISOString(), opts.includeDemo)
  const day = 86400000
  const inLast = (ms: number) => rows.filter((r) => now - new Date(r.created_at).getTime() <= ms)
  const uniq = (rs: PV[]) => new Set(rs.map((r) => r.visitor_id)).size

  // Visitors table for returning-visitor stats
  let vq = db().from('visitors').select('visitor_id,sessions,first_seen,last_seen,lead_id').gte('last_seen', since.toISOString()).limit(20000)
  if (!opts.includeDemo) vq = vq.eq('is_demo', false)
  const visitors = must(await vq) as { visitor_id: string; sessions: number; first_seen: string; last_seen: string; lead_id: string | null }[]
  const returning = visitors.filter((v) => v.sessions > 1).length

  // Daily series in business timezone
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: opts.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
  const series: { date: string; views: number; visitors: number }[] = []
  const byDay = new Map<string, { views: number; v: Set<string> }>()
  for (const r of rows) {
    const k = fmt.format(new Date(r.created_at))
    const b = byDay.get(k) || { views: 0, v: new Set() }
    b.views++
    b.v.add(r.visitor_id)
    byDay.set(k, b)
  }
  for (let i = Math.min(opts.days, 90) - 1; i >= 0; i--) {
    const k = fmt.format(new Date(now - i * day))
    const b = byDay.get(k)
    series.push({ date: k, views: b?.views || 0, visitors: b?.v.size || 0 })
  }

  const sessions = new Set(rows.map((r) => r.session_id)).size
  const recent = rows.slice(0, 60)

  // Visitor activity: group the latest sessions
  const sessionMap = new Map<string, PV[]>()
  for (const r of rows) {
    if (!sessionMap.has(r.session_id)) {
      if (sessionMap.size >= 40) continue
      sessionMap.set(r.session_id, [])
    }
    sessionMap.get(r.session_id)!.push(r)
  }
  const visitorInfo = new Map(visitors.map((v) => [v.visitor_id, v]))
  const activity = [...sessionMap.entries()].map(([sid, pv]) => {
    const sorted = [...pv].sort((a, b) => a.created_at.localeCompare(b.created_at))
    const v = visitorInfo.get(sorted[0].visitor_id)
    return {
      sessionId: sid,
      visitorId: sorted[0].visitor_id,
      startedAt: sorted[0].created_at,
      lastAt: sorted[sorted.length - 1].created_at,
      source: sorted[0].source,
      device: sorted[0].device,
      browser: sorted[0].browser,
      country: sorted[0].country,
      pages: sorted.map((p) => p.path),
      returning: (v?.sessions || 1) > 1,
      isLead: !!v?.lead_id,
    }
  })

  return {
    totals: {
      pageViews: rows.length,
      uniqueVisitors: uniq(rows),
      sessions,
      today: { views: inLast(day).length, visitors: uniq(inLast(day)) },
      week: { views: inLast(7 * day).length, visitors: uniq(inLast(7 * day)) },
      month: { views: inLast(30 * day).length, visitors: uniq(inLast(30 * day)) },
      returningVisitors: returning,
      newVisitors: Math.max(visitors.length - returning, 0),
      identifiedLeads: visitors.filter((v) => v.lead_id).length,
      pagesPerSession: sessions ? +(rows.length / sessions).toFixed(2) : 0,
    },
    series,
    topPages: countBy(rows, (r) => r.path).slice(0, 10),
    sources: countBy(rows, (r) => r.source),
    devices: countBy(rows, (r) => r.device),
    browsers: countBy(rows, (r) => r.browser || 'Other').slice(0, 6),
    countries: countBy(rows.filter((r) => r.country), (r) => r.country!).slice(0, 8),
    recent,
    activity,
  }
}
