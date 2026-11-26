import { processDueReminders } from '@/lib/services/reminders'
import { completePastAppointments } from '@/lib/services/appointments'
import { env } from '@/lib/config'

// Called every minute by Supabase pg_cron (see supabase/scheduler.sql).
// Protected with a shared secret: Authorization: Bearer <CRON_SECRET>.
export const dynamic = 'force-dynamic'
export const maxDuration = 60

async function handle(req: Request) {
  const auth = req.headers.get('authorization') || ''
  const qs = new URL(req.url).searchParams.get('secret') || ''
  const secret = env('CRON_SECRET')
  if (auth !== `Bearer ${secret}` && qs !== secret) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const started = Date.now()
  const report = await processDueReminders()
  const completed = await completePastAppointments()
  return Response.json({ ok: true, ms: Date.now() - started, completed, ...report })
}

export const GET = handle
export const POST = handle
