import { getAppointmentByToken, cancelAppointment } from '@/lib/services/appointments'
import { json, fail, readJson, str, publicRoute } from '@/lib/http'

// Customer self-service: cancel via the private link in their confirmation email.
export const POST = publicRoute(async (req, ctx: { params: Promise<{ token: string }> }) => {
  const { token } = await ctx.params
  const a = await getAppointmentByToken(token)
  if (!a) return fail('Booking not found', 404)
  const b = await readJson(req)
  if (b.action !== 'cancel') return fail('Unsupported action')
  const r = await cancelAppointment(a.id, { by: 'customer', reason: str(b.reason, 300) || 'Cancelled by customer' })
  if (!r.ok) return fail(r.error)
  return json({ ok: true })
})
