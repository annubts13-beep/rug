import { verifyAdmin, createSession } from '@/lib/services/auth'
import { json, fail, readJson, str, publicRoute, rateLimit, clientKey } from '@/lib/http'

export const POST = publicRoute(async (req) => {
  if (!rateLimit(`login:${clientKey(req)}`, 8, 60000)) return fail('Too many attempts. Wait a minute.', 429)
  const b = await readJson(req)
  const user = await verifyAdmin(str(b.email, 160), String(b.password || ''))
  if (!user) return fail('Incorrect email or password', 401)
  await createSession(user)
  return json({ ok: true })
})
