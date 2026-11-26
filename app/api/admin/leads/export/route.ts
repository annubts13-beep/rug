import { adminRoute } from '@/lib/http'
import { listLeads, leadsToCsv } from '@/lib/services/leads'

export const GET = adminRoute(async (req) => {
  const u = new URL(req.url)
  const leads = await listLeads({ status: u.searchParams.get('status') || undefined, q: u.searchParams.get('q') || undefined, includeDemo: u.searchParams.get('demo') !== '0' })
  if (u.searchParams.get('format') === 'json') return Response.json({ leads })
  return new Response(leadsToCsv(leads), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"` },
  })
})
