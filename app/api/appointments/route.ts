import { bookAppointment, manageUrl } from '@/lib/services/appointments'
import { recordEvent } from '@/lib/services/analytics'
import { json, fail, readJson, str, isEmail, isPhone, publicRoute, rateLimit, clientKey } from '@/lib/http'
import { isRoom, isSize, isColor } from '@/lib/catalog'
import { isValidTimeZone } from '@/lib/time'

// Public booking endpoint.
export const POST = publicRoute(async (req) => {
  if (!rateLimit(`book:${clientKey(req)}`, 6, 60000)) return fail('Too many booking attempts. Please wait a minute.', 429)
  const b = await readJson(req)
  if (str(b.website)) return fail('Rejected', 400)
  const name = str(b.name, 120)
  const email = str(b.email, 160).toLowerCase()
  const phone = str(b.phone, 40)
  const errors: Record<string, string> = {}
  if (name.length < 2) errors.name = 'Please enter your full name.'
  if (!isEmail(email)) errors.email = 'Please enter a valid email address.'
  if (!isPhone(phone)) errors.phone = 'Please enter a valid phone number.'
  if (!isRoom(b.room)) errors.room = 'Please choose a room.'
  if (!isSize(b.size)) errors.size = 'Please choose a rug size.'
  if (!isColor(b.color)) errors.color = 'Please choose a color.'
  if (!str(b.start, 40)) errors.start = 'Please choose a time slot.'
  const tz = str(b.timezone, 60) || 'America/New_York'
  if (!isValidTimeZone(tz)) errors.timezone = 'Unknown timezone.'
  if (Object.keys(errors).length) return fail('Please fix the highlighted fields.', 400, { errors })

  const res = await bookAppointment({
    name, email, phone, room: b.room, rug_size: b.size, color: b.color, requirements: str(b.requirements, 2000), start: str(b.start, 40),
    timezone: tz, consent: b.consent === true, visitor_id: str(b.visitorId, 64) || null,
  })
  if (!res.ok) return fail(res.error, res.status)
  await recordEvent('appointment_booked', str(b.visitorId, 64) || null, '/book', { room: b.room })
  const a = res.appointment
  return json({
    ok: true,
    appointment: { id: a.id, start_at: a.start_at, end_at: a.end_at, timezone: a.customer_timezone, meeting_url: a.meeting_url, manage_url: manageUrl(a), token: a.manage_token, name: a.name, email: a.email },
  })
})
