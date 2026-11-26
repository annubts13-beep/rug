import { db } from '@/lib/services/db'
import { optionalEnv } from '@/lib/config'

// Lightweight health check (no secrets returned).
export const dynamic = 'force-dynamic'
export async function GET() {
  const checks: Record<string, string> = {}
  for (const k of ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'RESEND_API_KEY', 'AUTH_SECRET', 'CRON_SECRET', 'ADMIN_EMAILS']) checks[k] = optionalEnv(k) ? 'set' : 'missing'
  try {
    const { error } = await db().from('app_settings').select('id').limit(1)
    checks.database = error ? `error: ${error.message}` : 'ok'
  } catch (e: any) {
    checks.database = `error: ${e.message}`
  }
  try {
    const { data, error } = await db().from('reminders').select('updated_at').eq('status', 'sent').order('updated_at', { ascending: false }).limit(1)
    checks.lastReminderSent = error ? 'n/a' : data?.[0]?.updated_at || 'none yet'
  } catch {}
  return Response.json({ ok: checks.database === 'ok', checks, emailRedirect: optionalEnv('EMAIL_REDIRECT_TO') ? 'on' : 'off', videoProvider: optionalEnv('VIDEO_PROVIDER') || 'jitsi' })
}
