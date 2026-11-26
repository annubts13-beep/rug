import 'server-only'
import { db, must } from './db'
import { DEFAULT_SETTINGS, type Settings } from '@/lib/config'
import { isValidTimeZone } from '@/lib/time'

function merge(stored: Partial<Settings> | null | undefined): Settings {
  const s = stored || {}
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    business: { ...DEFAULT_SETTINGS.business, ...(s.business || {}) },
    notifications: { ...DEFAULT_SETTINGS.notifications, ...(s.notifications || {}) },
  }
}

export async function getSettings(): Promise<Settings> {
  const row = must(await db().from('app_settings').select('data').eq('id', 1).maybeSingle()) as { data: Partial<Settings> } | null
  return merge(row?.data)
}

export function validateSettings(input: any): { ok: true; value: Settings } | { ok: false; error: string } {
  const s = merge(input)
  if (!isValidTimeZone(s.timezone)) return { ok: false, error: 'Unknown timezone' }
  if (!Array.isArray(s.availableDays) || s.availableDays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return { ok: false, error: 'Invalid available days' }
  if (!Array.isArray(s.timeSlots) || s.timeSlots.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return { ok: false, error: 'Time slots must look like 09:30' }
  s.timeSlots = [...new Set(s.timeSlots)].sort()
  s.availableDays = [...new Set(s.availableDays)].sort()
  const dur = Number(s.durationMinutes)
  if (!Number.isInteger(dur) || dur < 10 || dur > 240) return { ok: false, error: 'Duration must be 10–240 minutes' }
  s.durationMinutes = dur
  s.bookingWindowDays = Math.min(Math.max(Number(s.bookingWindowDays) || 30, 1), 120)
  s.minNoticeMinutes = Math.min(Math.max(Number(s.minNoticeMinutes) || 0, 0), 7 * 24 * 60)
  const offs = (s.notifications.reminderOffsets || []).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n <= 1440)
  s.notifications.reminderOffsets = [...new Set(offs)].sort((a, b) => b - a)
  return { ok: true, value: s }
}

export async function saveSettings(value: Settings): Promise<Settings> {
  must(await db().from('app_settings').upsert({ id: 1, data: value, updated_at: new Date().toISOString() }))
  return value
}
