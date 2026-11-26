'use client'
// First-party, privacy-friendly page view tracker. Stores a random visitor id in
// localStorage and a session id in sessionStorage (new session after 30 min idle).
// No cookies, no fingerprinting, no IP storage. Respects Do Not Track / GPC.
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))

export function getVisitorId(): string | null {
  if (typeof window === 'undefined') return null
  try {
    let v = localStorage.getItem('rug_vid')
    if (!v) { v = rid(); localStorage.setItem('rug_vid', v) }
    return v
  } catch { return null }
}

function getSession(): { id: string; isNew: boolean } {
  const now = Date.now()
  try {
    const raw = sessionStorage.getItem('rug_sid')
    const last = Number(localStorage.getItem('rug_last') || 0)
    localStorage.setItem('rug_last', String(now))
    if (raw && now - last < 30 * 60000) return { id: raw, isNew: false }
    const id = rid()
    sessionStorage.setItem('rug_sid', id)
    return { id, isNew: true }
  } catch {
    return { id: rid(), isNew: true }
  }
}

const optedOut = () => {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean }
  return n.doNotTrack === '1' || n.globalPrivacyControl === true
}

export function trackEvent(name: string, props: Record<string, unknown> = {}) {
  if (typeof window === 'undefined' || optedOut()) return
  const visitorId = getVisitorId()
  if (!visitorId) return
  const s = getSession()
  const body = JSON.stringify({ type: 'event', name, props, visitorId, sessionId: s.id, path: location.pathname })
  navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' })) || fetch('/api/track', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } })
}

export default function Tracker() {
  const pathname = usePathname()
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin') || optedOut()) return
    const visitorId = getVisitorId()
    if (!visitorId) return
    const s = getSession()
    const q = new URLSearchParams(location.search)
    const sameSiteRef = document.referrer && new URL(document.referrer).host === location.host
    const body = JSON.stringify({
      type: 'pageview', visitorId, sessionId: s.id, newSession: s.isNew,
      path: pathname + (location.search ? location.search : ''), title: document.title,
      referrer: s.isNew && !sameSiteRef ? document.referrer : '',
      utm_source: q.get('utm_source'), utm_medium: q.get('utm_medium'), utm_campaign: q.get('utm_campaign'),
    })
    fetch('/api/track', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {})
  }, [pathname])
  return null
}
