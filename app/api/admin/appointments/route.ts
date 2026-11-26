import { adminRoute, json } from '@/lib/http'
import { listAppointments } from '@/lib/services/appointments'

export const GET = adminRoute(async (req) => {
  const u = new URL(req.url)
  const scope = (u.searchParams.get('scope') as any) || 'all'
  return json({ appointments: await listAppointments({ scope, status: u.searchParams.get('status') || undefined, includeDemo: u.searchParams.get('demo') !== '0' }) })
})
