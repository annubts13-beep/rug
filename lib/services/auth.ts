// Admin authentication: email + password (bcrypt) with a signed, httpOnly session
// cookie (HS256 JWT). Registration is restricted to the ADMIN_EMAILS allow-list.
import 'server-only'
import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { db, must } from './db'
import { adminEmails, env } from '@/lib/config'

export const SESSION_COOKIE = 'rug_admin'
const MAX_AGE = 60 * 60 * 24 * 7

const key = () => new TextEncoder().encode(env('AUTH_SECRET'))

export type AdminSession = { sub: string; email: string; name?: string }

export async function registerAdmin(email: string, password: string, name?: string) {
  const e = email.trim().toLowerCase()
  if (!adminEmails().includes(e)) return { ok: false as const, status: 403, error: 'This email is not allowed to register as an admin.' }
  if (password.length < 8) return { ok: false as const, status: 400, error: 'Password must be at least 8 characters.' }
  const existing = must(await db().from('admin_users').select('id').eq('email', e).maybeSingle())
  if (existing) return { ok: false as const, status: 409, error: 'An admin with this email already exists. Please log in.' }
  const password_hash = await bcrypt.hash(password, 11)
  const row = must(await db().from('admin_users').insert({ email: e, name: name?.trim() || null, password_hash }).select('id,email,name').single()) as any
  return { ok: true as const, user: row }
}

export async function verifyAdmin(email: string, password: string) {
  const e = email.trim().toLowerCase()
  const row = must(await db().from('admin_users').select('id,email,name,password_hash').eq('email', e).maybeSingle()) as any
  // Compare against a dummy hash when the user does not exist to keep timing similar.
  const ok = await bcrypt.compare(password, row?.password_hash || '$2b$11$CwTycUXWue0Thq9StjUM0uJ8.4w5yQn2Kxw0bQ8Jk3YxH0x1fG7lW')
  if (!row || !ok) return null
  await db().from('admin_users').update({ last_login_at: new Date().toISOString() }).eq('id', row.id)
  return { id: row.id as string, email: row.email as string, name: row.name as string | undefined }
}

export async function createSession(user: { id: string; email: string; name?: string }) {
  const token = await new SignJWT({ email: user.email, name: user.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key())
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: MAX_AGE })
}

export async function destroySession() {
  const jar = await cookies()
  jar.delete(SESSION_COOKIE)
}

export async function getSession(): Promise<AdminSession | null> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, key())
    const email = String(payload.email || '').toLowerCase()
    if (!adminEmails().includes(email)) return null
    return { sub: String(payload.sub), email, name: payload.name as string | undefined }
  } catch {
    return null
  }
}
