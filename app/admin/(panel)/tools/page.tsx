'use client'
import { useState } from 'react'
import Link from 'next/link'
import { api, useApi, Pill, useToast, dt } from '@/components/admin/ui'

export default function Tools() {
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const [minutes, setMinutes] = useState(12)
  const [last, setLast] = useState<any>(null)
  const log = useApi<any>('/api/admin/emails')
  const run = async (action: string, body: any = {}, msg?: (r: any) => string) => {
    setBusy(action)
    try { const r = await api('/api/admin/demo', { method: 'POST', body: { action, ...body } }); setLast(r); toast.show(msg ? msg(r) : 'Done'); log.reload() } catch (e: any) { toast.show(e.message) } finally { setBusy('') }
  }
  return (
    <>
      <div className="topbar"><div><h1>Demo &amp; testing</h1><div className="muted small">Generate sample data and test emails and reminders safely. Sample records are marked “Demo” and never email anyone.</div></div></div>
      <div className="grid3">
        <div className="box"><h3>Sample visitor activity</h3>
          <p className="small muted">Creates realistic anonymous visits over the last 30 days, from Google, social media, referrals and direct traffic, on mobile, desktop and tablet.</p>
          <button className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => run('visits', { count: 40 }, (r) => `Added ${r.visitors} visitors / ${r.views} page views`)}>{busy === 'visits' ? 'Generating…' : 'Generate 40 sample visitors'}</button>
        </div>
        <div className="box"><h3>Sample leads &amp; bookings</h3>
          <p className="small muted">Adds 8 dummy customers (@example.com) with different lead statuses, plus upcoming, completed and cancelled appointments. No emails are sent for them.</p>
          <button className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => run('seed', {}, (r) => `Added ${r.leads} leads and ${r.appointments} appointments`)}>{busy === 'seed' ? 'Creating…' : 'Create sample leads & bookings'}</button>
        </div>
        <div className="box"><h3>Remove demo data</h3>
          <p className="small muted">Deletes everything marked as Demo. Real visits, leads and bookings are kept.</p>
          <button className="btn btn-danger btn-sm" disabled={!!busy} onClick={() => { if (confirm('Delete all demo data?')) run('clear', {}, (r) => `Removed ${r.leads} leads, ${r.appointments} appointments, ${r.pageViews} page views`) }}>Clear demo data</button>
        </div>
      </div>
      <div className="grid2">
        <div className="box"><h3>Test the reminders end to end</h3>
          <p className="small muted" style={{ marginBottom: 12 }}>Books a <strong>real</strong> appointment a few minutes from now, with you (the admin email) as the customer. You&apos;ll get the confirmation emails straight away, then the 10-minute and 5-minute reminders from the background scheduler. Nobody else is emailed.</p>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <label className="small">Start in</label>
            <select className="select" style={{ width: 'auto', padding: '9px 12px' }} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{[7, 12, 15, 20, 30].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select>
            <button className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => run('test-booking', { minutes }, () => 'Test booking created. Check your inbox.')}>{busy === 'test-booking' ? 'Booking…' : 'Create test booking'}</button>
          </div>
          {last?.appointment && (
            <div className="alert alert-ok small" style={{ marginTop: 14 }}>
              Booked for <strong>{dt(last.appointment.start_at)}</strong>. Meeting: <a href={last.appointment.meeting_url} target="_blank" rel="noreferrer">{last.appointment.meeting_url}</a>. <Link href={`/admin/appointments?open=${last.appointment.id}`}>Watch its reminders →</Link>
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <button className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => run('run-reminders', {}, (r) => `Scheduler run: ${r.sent} sent, ${r.checked} due`)}>Run reminder check now</button>
            <button className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => run('test-email', {}, (r) => `Test email sent to ${r.to}`)}>Send a test email</button>
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>The scheduler runs by itself every minute. “Run now” is only for impatient testing, and it can&apos;t cause duplicate emails.</p>
        </div>
        <div className="box"><h3>Reminder queue <button className="btn btn-ghost btn-xs" onClick={log.reload}>↻</button></h3>
          {!log.data ? <span className="spinner" /> : log.data.reminders.length === 0 ? <div className="empty">No reminders yet</div> : (
            <div style={{ maxHeight: 330, overflowY: 'auto' }}>
              <table className="t"><thead><tr><th>Customer</th><th>Reminder</th><th>Send at</th><th>Status</th></tr></thead>
                <tbody>{log.data.reminders.map((r: any) => <tr key={r.id}><td className="small">{r.appointments?.name}</td><td className="small">{r.offset_minutes}m → {r.recipient}</td><td className="small">{dt(r.send_at)}</td><td><Pill s={r.status} /></td></tr>)}</tbody></table>
            </div>
          )}
        </div>
      </div>
      <div className="box" style={{ padding: 0 }}>
        <h3 style={{ padding: '18px 20px 0' }}>Email log</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="t">
            <thead><tr><th>Time</th><th>Type</th><th>Subject</th><th>Sent to</th><th>Status</th></tr></thead>
            <tbody>
              {log.data?.emails.length === 0 && <tr><td colSpan={5} className="empty">No emails yet</td></tr>}
              {log.data?.emails.map((e: any) => (
                <tr key={e.id}><td className="small" style={{ whiteSpace: 'nowrap' }}>{dt(e.created_at)}</td><td className="small">{e.kind.replace(/_/g, ' ')}</td><td className="small">{e.subject}</td>
                  <td className="small">{e.to_email}{e.intended_to && <div className="muted">meant for {e.intended_to}</div>}</td>
                  <td><Pill s={e.status} />{e.error && <div className="small" style={{ color: 'var(--bad)', maxWidth: 260 }}>{e.error}</div>}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {toast.node}
    </>
  )
}
