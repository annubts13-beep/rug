import { adminRoute, json } from '@/lib/http'
import { getAnalytics } from '@/lib/services/analytics'
import { getSettings } from '@/lib/services/settings'

export const GET = adminRoute(async (req) => {
  const u = new URL(req.url)
  const days = Math.min(Math.max(Number(u.searchParams.get('days')) || 30, 1), 90)
  const s = await getSettings()
  return json(await getAnalytics({ days, includeDemo: u.searchParams.get('demo') !== '0', timeZone: s.timezone }))
})
