'use client'
import { useEffect, useState } from 'react'
import { api, useApi, useToast } from '@/components/admin/ui'
import { TIMEZONES, tzLabel } from '@/lib/time'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function Settings() {
  const { data, error } = useApi<any>('/api/admin/settings')
  const [s, setS] = useState<any>(null)
  const [slotsText, setSlotsText] = useState('')
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  useEffect(() => { if (data) { setS(data.settings); setSlotsText(data.settings.timeSlots.join(', ')) } }, [data])
  if (error) return <div className="alert alert-error">{error}</div>
  if (!s) return <div className="muted"><span className="spinner" /> Loading…</div>
  const set = (path: string, v: any) => setS((cur: any) => { const n = structuredClone(cur); const ks = path.split('.'); let o = n; ks.slice(0, -1).forEach((k) => (o = o[k])); o[ks[ks.length - 1]] = v; return n })
  const save = async () => {
    setSaving(true)
    try {
      const timeSlots = slotsText.split(/[\s,]+/).filter(Boolean).map((t) => (t.length === 4 ? `0${t}` : t))
      const r = await api('/api/admin/settings', { method: 'PUT', body: { settings: { ...s, timeSlots } } })
      setS(r.settings); setSlotsText(r.settings.timeSlots.join(', ')); toast.show('Settings saved')
    } catch (e: any) { toast.show(e.message) } finally { setSaving(false) }
  }
  const T = (label: string, path: string, type = 'text') => (
    <div className="field"><label>{label}</label><input className="input" type={type} value={path.split('.').reduce((o, k) => o?.[k], s) ?? ''} onChange={(e) => set(path, type === 'number' ? Number(e.target.value) : e.target.value)} /></div>
  )
  return (
    <>
      <div className="topbar"><div><h1>Settings</h1><div className="muted small">Changes apply immediately to the booking page and emails.</div></div><button className="btn btn-primary btn-sm" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</button></div>
      <div className="grid2">
        <div className="box"><h3>Admin profile</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {T('Admin name (used to sign follow-up emails)', 'adminName')}
            {T('Admin email (receives booking notifications and reminders)', 'adminEmail', 'email')}
            <p className="small muted">Who can log in is controlled by the ADMIN_EMAILS environment variable on Vercel.</p>
            <PasswordForm onDone={toast.show} />
          </div>
        </div>
        <div className="box"><h3>Business information</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {T('Business name', 'business.name')}{T('Tagline', 'business.tagline')}{T('Phone', 'business.phone')}{T('Business email (reply-to)', 'business.email', 'email')}{T('Address', 'business.address')}
          </div>
        </div>
      </div>
      <div className="grid2">
        <div className="box"><h3>Availability</h3>
          <div className="label">Available appointment days</div>
          <div className="chips" style={{ gap: 8, marginBottom: 16 }}>
            {DAYS.map((d, i) => <button key={d} className={`chip ${s.availableDays.includes(i) ? 'on' : ''}`} style={{ padding: '7px 14px', fontSize: 14 }} onClick={() => set('availableDays', s.availableDays.includes(i) ? s.availableDays.filter((x: number) => x !== i) : [...s.availableDays, i].sort())}>{d}</button>)}
          </div>
          <div className="field" style={{ marginBottom: 12 }}><label>Time slots (24h, comma separated, in the showroom timezone)</label><textarea className="textarea" style={{ minHeight: 80 }} value={slotsText} onChange={(e) => setSlotsText(e.target.value)} /></div>
          <div className="form-grid">
            {T('Appointment duration (minutes)', 'durationMinutes', 'number')}
            {T('Booking window (days ahead)', 'bookingWindowDays', 'number')}
            {T('Minimum notice (minutes)', 'minNoticeMinutes', 'number')}
            <div className="field"><label>Showroom timezone</label><select className="select" value={s.timezone} onChange={(e) => set('timezone', e.target.value)}>{TIMEZONES.map((t) => <option key={t} value={t}>{tzLabel(t)}</option>)}</select></div>
          </div>
        </div>
        <div className="box"><h3>Email notifications</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            <label className="check"><input type="checkbox" checked={s.notifications.customerConfirmation} onChange={(e) => set('notifications.customerConfirmation', e.target.checked)} /> Send booking confirmation to the customer</label>
            <label className="check"><input type="checkbox" checked={s.notifications.adminNotification} onChange={(e) => set('notifications.adminNotification', e.target.checked)} /> Send new-booking notification to the admin</label>
            <label className="check"><input type="checkbox" checked={s.notifications.reminders} onChange={(e) => set('notifications.reminders', e.target.checked)} /> Send automatic reminders to the customer and admin</label>
            <div className="field"><label>Reminder times (minutes before, comma separated)</label><input className="input" value={s.notifications.reminderOffsets.join(', ')} onChange={(e) => set('notifications.reminderOffsets', e.target.value.split(/[\s,]+/).filter(Boolean).map(Number))} /></div>
            <div className="alert alert-info small">
              <div><strong>Sender:</strong> {data.env.emailFrom}</div>
              <div><strong>Demo redirect:</strong> {data.env.emailRedirect ? <>ON. Customer emails go to {data.env.emailRedirect}</> : 'OFF. Customers are emailed directly'}</div>
              <div><strong>Video provider:</strong> {data.env.videoProvider} ({data.env.jitsiBase})</div>
              <div><strong>CRM webhook:</strong> {data.env.webhook ? 'configured' : 'not configured'}</div>
              <div style={{ marginTop: 6 }}>These are set with environment variables on Vercel.</div>
            </div>
          </div>
        </div>
      </div>
      {toast.node}
    </>
  )
}

function PasswordForm({ onDone }: { onDone: (m: string) => void }) {
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <div style={{ borderTop: '1px solid var(--line)', paddingTop: 14, display: 'grid', gap: 10 }}>
      <div className="label" style={{ margin: 0 }}>Change password</div>
      <input className="input" type="password" placeholder="Current password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
      <input className="input" type="password" placeholder="New password (8+ characters)" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
      <div><button className="btn btn-outline btn-sm" disabled={busy || !cur || next.length < 8} onClick={async () => {
        setBusy(true)
        try { await api('/api/admin/password', { method: 'POST', body: { current: cur, next } }); setCur(''); setNext(''); onDone('Password changed') } catch (e: any) { onDone(e.message) } finally { setBusy(false) }
      }}>{busy ? 'Saving…' : 'Update password'}</button></div>
    </div>
  )
}
