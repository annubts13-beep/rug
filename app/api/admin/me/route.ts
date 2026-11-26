import { adminRoute, json } from '@/lib/http'
export const GET = adminRoute(async (_req, _ctx, session) => json({ email: session.email, name: session.name }))
