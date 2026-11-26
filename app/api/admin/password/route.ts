import bcrypt from 'bcryptjs'
import { adminRoute, json, fail, readJson } from '@/lib/http'
import { verifyAdmin } from '@/lib/services/auth'
import { db, must } from '@/lib/services/db'

// Change the signed-in admin's password.
export const POST = adminRoute(async (req, _ctx, session) => {
  const b = await readJson(req)
  const current = String(b.current || '')
  const next = String(b.next || '')
  if (next.length < 8) return fail('New password must be at least 8 characters')
  const ok = await verifyAdmin(session.email, current)
  if (!ok) return fail('Current password is incorrect', 401)
  must(await db().from('admin_users').update({ password_hash: await bcrypt.hash(next, 11) }).eq('email', session.email))
  return json({ ok: true })
})
