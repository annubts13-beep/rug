import 'server-only'
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/services/auth'

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status })
export const fail = (error: string, status = 400, extra: Record<string, unknown> = {}) => NextResponse.json({ error, ...extra }, { status })

export async function readJson(req: Request): Promise<any> {
  try {
    return await req.json()
  } catch {
    return {}
  }
}

/** Wraps an admin API handler: returns 401 unless a valid admin session exists. */
export function adminRoute<C = any>(handler: (req: Request, ctx: C, session: NonNullable<Awaited<ReturnType<typeof getSession>>>) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    try {
      const session = await getSession()
      if (!session) return fail('Not signed in', 401)
      return await handler(req, ctx, session)
    } catch (e: any) {
      console.error('[admin api]', e)
      return fail(e?.message || 'Server error', 500)
    }
  }
}

/** Wraps a public API handler with error handling. */
export function publicRoute<C = any>(handler: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    try {
      return await handler(req, ctx)
    } catch (e: any) {
      console.error('[api]', e)
      return fail('Something went wrong. Please try again.', 500)
    }
  }
}

export const str = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
export const isPhone = (v: string) => v.replace(/[^\d]/g, '').length >= 7

// Very small in-memory rate limiter (per serverless instance). Good enough to blunt
// casual abuse in a demo; use Upstash/Redis or Vercel Firewall rules in production.
const buckets = new Map<string, { n: number; reset: number }>()
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs })
    return true
  }
  b.n++
  return b.n <= limit
}
export const clientKey = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anon'
