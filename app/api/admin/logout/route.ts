import { destroySession } from '@/lib/services/auth'
export async function POST() {
  await destroySession()
  return Response.json({ ok: true })
}
