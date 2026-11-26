import { registerAdmin, createSession } from '@/lib/services/auth'
import { json, fail, readJson, str, isEmail, publicRoute, rateLimit, clientKey } from '@/lib/http'

export const POST = publicRoute(async (req) => {
  if (!rateLimit(`reg:${clientKey(req)}`, 5, 60000)) return fail('Too many attempts', 429)
  const b = await readJson(req)
  const email = str(b.email, 160)
  if (!isEmail(email)) return fail('Enter a valid email')
  const r = await registerAdmin(email, String(b.password || ''), str(b.name, 80))
  if (!r.ok) return fail(r.error, r.status)
  await createSession({ id: r.user.id, email: r.user.email, name: r.user.name })
  return json({ ok: true })
})
