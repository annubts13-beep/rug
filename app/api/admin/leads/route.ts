import { adminRoute, json, fail, readJson, str, isEmail } from '@/lib/http'
import { listLeads, captureLead } from '@/lib/services/leads'

export const GET = adminRoute(async (req) => {
  const u = new URL(req.url)
  return json({ leads: await listLeads({ status: u.searchParams.get('status') || undefined, q: u.searchParams.get('q') || undefined, includeDemo: u.searchParams.get('demo') !== '0' }) })
})

// Manual lead entry from the dashboard (e.g. a walk-in or phone inquiry).
export const POST = adminRoute(async (req) => {
  const b = await readJson(req)
  const name = str(b.name, 120)
  const email = str(b.email, 160)
  if (!name) return fail('Name is required')
  if (email && !isEmail(email)) return fail('Invalid email')
  const lead = await captureLead({ name, email: email || null, phone: str(b.phone, 40) || null, message: str(b.message, 3000) || null, source: 'manual', consent: b.consent === true })
  return json({ lead })
})
