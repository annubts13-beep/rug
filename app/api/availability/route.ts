import { getAvailability } from '@/lib/services/appointments'
import { json, publicRoute } from '@/lib/http'

export const GET = publicRoute(async (req) => {
  const u = new URL(req.url)
  const data = await getAvailability({ from: u.searchParams.get('from') || undefined, days: Number(u.searchParams.get('days')) || undefined })
  return json(data)
})
