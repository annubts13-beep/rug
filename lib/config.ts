// Central place for environment-driven configuration. Server-only values are read
// lazily so a missing key gives a clear error at the call site, not at build time.

export const DEFAULT_SETTINGS = {
  adminName: 'Showroom Admin',
  adminEmail: 'annubts13@gmail.com',
  business: {
    name: 'Concord Rug Gallery',
    tagline: 'Family owned in Concord, NC',
    phone: '(704) 555-0142',
    email: 'annubts13@gmail.com',
    address: '123 Union St S, Concord, NC 28025 (demo address)',
    website: '',
  },
  timezone: 'America/New_York',
  availableDays: [1, 2, 3, 4, 5, 6] as number[], // 0 = Sunday
  timeSlots: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'] as string[],
  durationMinutes: 30,
  bookingWindowDays: 30,
  minNoticeMinutes: 60,
  notifications: {
    customerConfirmation: true,
    adminNotification: true,
    reminders: true,
    reminderOffsets: [10, 5] as number[],
  },
}

export type Settings = typeof DEFAULT_SETTINGS

export function env(name: string, fallback?: string): string {
  const v = process.env[name]
  if (v && v.trim() !== '') return v.trim()
  if (fallback !== undefined) return fallback
  throw new Error(`Missing environment variable ${name}`)
}

export function optionalEnv(name: string): string | undefined {
  const v = process.env[name]
  return v && v.trim() !== '' ? v.trim() : undefined
}

export function siteUrl(): string {
  const explicit = optionalEnv('NEXT_PUBLIC_SITE_URL')
  if (explicit) return explicit.replace(/\/$/, '')
  const vercel = optionalEnv('VERCEL_PROJECT_PRODUCTION_URL') || optionalEnv('VERCEL_URL')
  return vercel ? `https://${vercel}` : 'http://localhost:3000'
}

export function adminEmails(): string[] {
  return env('ADMIN_EMAILS', 'annubts13@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}
