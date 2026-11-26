'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function CancelBooking({ token }: { token: string }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const router = useRouter()
  if (!confirming) return <button className="btn btn-danger" onClick={() => setConfirming(true)}>Cancel appointment</button>
  return (
    <div className="alert alert-warn" style={{ width: '100%' }}>
      <strong>Cancel this appointment?</strong> Reminders will stop, and you and our team will get a cancellation email.
      <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
        <button className="btn btn-danger btn-sm" disabled={busy} onClick={async () => {
          setBusy(true)
          const r = await fetch(`/api/booking/${token}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'cancel' }) })
          setBusy(false)
          if (!r.ok) return setErr((await r.json().catch(() => ({}))).error || 'Could not cancel')
          router.refresh()
        }}>{busy ? 'Cancelling…' : 'Yes, cancel it'}</button>
        <button className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)}>Keep it</button>
      </div>
      {err && <div style={{ marginTop: 8 }}>{err}</div>}
    </div>
  )
}
