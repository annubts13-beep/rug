import { captureLead } from '@/lib/services/leads'
import { recordEvent } from '@/lib/services/analytics'
import { json, fail, readJson, str, isEmail, isPhone, publicRoute, rateLimit, clientKey } from '@/lib/http'
import { isRoom, isSize, isColor } from '@/lib/catalog'

// Public contact / inquiry form endpoint. Also usable by other websites or tools
// as a lead-capture webhook (POST JSON).
export const POST = publicRoute(async (req) => {
  if (!rateLimit(`lead:${clientKey(req)}`, 10, 60000)) return fail('Too many requests. Please wait a minute.', 429)
  const b = await readJson(req)
  if (str(b.website)) return json({ ok: true }) // honeypot field: bots fill it, humans never see it
  const name = str(b.name, 120)
  const email = str(b.email, 160).toLowerCase()
  const phone = str(b.phone, 40)
  if (!name) return fail('Please enter your name.')
  if (!email && !phone) return fail('Please enter an email or phone number so we can reach you.')
  if (email && !isEmail(email)) return fail('Please enter a valid email address.')
  if (phone && !isPhone(phone)) return fail('Please enter a valid phone number.')
  const lead = await captureLead({
    name, email: email || null, phone: phone || null, message: str(b.message, 3000) || null, source: str(b.source, 40) || 'contact_form',
    consent: b.consent === true, room: isRoom(b.room) ? b.room : null, rug_size: isSize(b.size) ? b.size : null, color: isColor(b.color) ? b.color : null,
    visitor_id: str(b.visitorId, 64) || null,
  })
  await recordEvent('lead_submitted', str(b.visitorId, 64) || null, str(b.path, 200) || null, { source: lead.source })
  return json({ ok: true, id: lead.id })
})
