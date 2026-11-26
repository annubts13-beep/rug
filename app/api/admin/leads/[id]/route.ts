import { adminRoute, json, readJson } from '@/lib/http'
import { updateLead, deleteLead } from '@/lib/services/leads'

type Ctx = { params: Promise<{ id: string }> }
export const PATCH = adminRoute<Ctx>(async (req, ctx) => {
  const { id } = await ctx.params
  const b = await readJson(req)
  return json({ lead: await updateLead(id, b) })
})
export const DELETE = adminRoute<Ctx>(async (_req, ctx) => {
  const { id } = await ctx.params
  await deleteLead(id)
  return json({ ok: true })
})
