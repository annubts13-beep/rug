import { adminRoute, json, fail, readJson } from '@/lib/http'
import { getSettings, saveSettings, validateSettings } from '@/lib/services/settings'
import { optionalEnv } from '@/lib/config'

export const GET = adminRoute(async () => json({ settings: await getSettings(), env: { emailRedirect: optionalEnv('EMAIL_REDIRECT_TO') || null, emailFrom: optionalEnv('EMAIL_FROM') || 'onboarding@resend.dev', videoProvider: optionalEnv('VIDEO_PROVIDER') || 'jitsi', jitsiBase: optionalEnv('JITSI_BASE_URL') || 'https://meet.jit.si', webhook: !!optionalEnv('OUTBOUND_WEBHOOK_URL') } }))

export const PUT = adminRoute(async (req) => {
  const b = await readJson(req)
  const v = validateSettings(b.settings)
  if (!v.ok) return fail(v.error)
  return json({ settings: await saveSettings(v.value) })
})
