import { adminRoute, json } from '@/lib/http'
import { recentEmails } from '@/lib/services/email'
import { upcomingReminders } from '@/lib/services/reminders'

export const GET = adminRoute(async () => json({ emails: await recentEmails(60), reminders: await upcomingReminders(40) }))
