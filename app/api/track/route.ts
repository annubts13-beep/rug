import { recordPageView, recordEvent, isBot } from '@/lib/services/analytics'
import { json, fail, readJson, str, rateLimit, clientKey } from '@/lib/http'

// Public endpoint used by the first-party tracker (components/Tracker.tsx).
export async function POST(req: Request) {
  try {
    const ua = req.headers.get('user-agent') || ''
    if (isBot(ua)) return json({ ok: true, ignored: 'bot' })
    if (!rateLimit(`track:${clientKey(req)}`, 120, 60000)) return fail('Too many requests', 429)
    const b = await readJson(req)
    const visitorId = str(b.visitorId, 64)
    const sessionId = str(b.sessionId, 64)
    if (!/^[a-zA-Z0-9-]{8,64}$/.test(visitorId) || !/^[a-zA-Z0-9-]{8,64}$/.test(sessionId)) return fail('Bad ids')
    const path = str(b.path, 300) || '/'
    if (path.startsWith('/admin')) return json({ ok: true, ignored: 'admin' })
    if (b.type === 'event') {
      await recordEvent(str(b.name, 60) || 'event', visitorId, path, typeof b.props === 'object' && b.props ? b.props : {})
      return json({ ok: true })
    }
    await recordPageView({
      visitorId, sessionId, path, title: str(b.title, 200), referrer: str(b.referrer, 500) || null,
      utmSource: str(b.utm_source, 100) || null, utmMedium: str(b.utm_medium, 100) || null, utmCampaign: str(b.utm_campaign, 100) || null,
      newSession: !!b.newSession, userAgent: ua, country: req.headers.get('x-vercel-ip-country'), ownHost: req.headers.get('host'),
    })
    return json({ ok: true })
  } catch (e) {
    console.error('[track]', e)
    return fail('track failed', 500)
  }
}
