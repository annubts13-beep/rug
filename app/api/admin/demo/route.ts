import { adminRoute, json, fail, readJson } from '@/lib/http'
import { generateSampleVisits, seedSampleData, clearDemoData } from '@/lib/services/demo'
import { bookAppointment } from '@/lib/services/appointments'
import { processDueReminders } from '@/lib/services/reminders'
import { getSettings } from '@/lib/services/settings'
import { sendEmail } from '@/lib/services/email'

// Testing tools for the demo (admin only).
export const maxDuration = 60
export const POST = adminRoute(async (req, _ctx, session) => {
  const b = await readJson(req)
  switch (b.action) {
    case 'visits':
      return json(await generateSampleVisits(Math.min(Math.max(Number(b.count) || 40, 1), 150), 30))
    case 'seed':
      return json(await seedSampleData())
    case 'clear':
      return json(await clearDemoData())
    case 'run-reminders':
      return json(await processDueReminders())
    case 'test-email': {
      const s = await getSettings()
      const r = await sendEmail('test', { to: s.adminEmail, subject: 'Test email from your rug showroom dashboard', html: '<p>Email delivery works. 🎉</p>', text: 'Email delivery works.' }, { isCustomer: false })
      return r.ok ? json({ ok: true, to: s.adminEmail }) : fail('error' in r ? r.error : 'failed', 502)
    }
    case 'test-booking': {
      // Books a real appointment N minutes from now (default 12) for the admin, so
      // the 10- and 5-minute reminders can be watched arriving in the inbox.
      const s = await getSettings()
      const minutes = Math.min(Math.max(Number(b.minutes) || 12, 6), 180)
      const start = new Date(Math.ceil((Date.now() + minutes * 60000) / 60000) * 60000)
      const r = await bookAppointment({
        name: 'Test Customer (you)', email: s.adminEmail, phone: '704-555-0100', room: 'living-room', rug_size: '8x10', color: 'navy',
        requirements: `[Test booking created from the dashboard by ${session.email}]`, start: start.toISOString(), timezone: s.timezone, consent: true,
        bypassSlotRules: true,
      })
      return r.ok ? json({ ok: true, appointment: r.appointment }) : fail(r.error, r.status)
    }
    default:
      return fail('Unknown action')
  }
})
