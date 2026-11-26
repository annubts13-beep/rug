'use client'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { api, useApi, Pill, DemoToggle, useDemoPref, useToast, dt } from '@/components/admin/ui'
import { roomLabel, sizeLabel, colorLabel } from '@/lib/catalog'

export default function Page() {
  return <Suspense fallback={<div className="muted">Loading…</div>}><Appointments /></Suspense>
}

function Appointments() {
  const params = useSearchParams()
  const [demo, setDemo] = useDemoPref()
  const [tab, setTab] = useState<'upcoming' | 'past' | 'cancelled' | 'all'>('upcoming')
  const [openId, setOpenId] = useState<string | null>(params.get('open'))
  const toast = useToast()
  const url = tab === 'cancelled' ? `/api/admin/appointments?status=cancelled&demo=${demo ? 1 : 0}` : `/api/admin/appointments?scope=${tab}&demo=${demo ? 1 : 0}`
  const { data, error, loading, reload } = useApi<{ appointments: any[] }>(url, [url])
  const list = (data?.appointments || []).filter((a) => (tab === 'upcoming' ? a.status === 'scheduled' : true))

  return (
    <>
      <div className="topbar">
        <div><h1>Appointments</h1><div className="muted small">Video consultations booked on the website. Each one has its own Jitsi meeting room.</div></div>
        <div className="toolbar" style={{ margin: 0 }}>
          <div className="seg">{(['upcoming', 'past', 'cancelled', 'all'] as const).map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
          <DemoToggle value={demo} onChange={setDemo} />
          <button className="btn btn-ghost btn-sm" onClick={reload}>↻</button>
        </div>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="table-wrap">
        <table className="t">
          <thead><tr><th>Meeting time</th><th>Customer</th><th>Interest</th><th>Status</th><th>Meeting link</th><th>Booked</th></tr></thead>
          <tbody>
            {loading && !data && <tr><td colSpan={6} className="empty"><span className="spinner" /></td></tr>}
            {data && list.length === 0 && <tr><td colSpan={6} className="empty">No appointments here yet.</td></tr>}
            {list.map((a) => (
              <tr key={a.id} className="click" onClick={() => setOpenId(a.id)}>
                <td style={{ whiteSpace: 'nowrap' }}><strong>{dt(a.start_at)}</strong>{a.reschedule_count > 0 && <div className="small muted">rescheduled ×{a.reschedule_count}</div>}</td>
                <td><strong>{a.name}</strong>{a.is_demo && <span className="pill st-skipped" style={{ marginLeft: 6 }}>Demo</span>}<div className="small muted">{a.email}<br />{a.phone}</div></td>
                <td className="small">{roomLabel(a.room)}<br />{sizeLabel(a.rug_size)} · {colorLabel(a.color)}</td>
                <td><Pill s={a.status} /></td>
                <td className="small"><a href={a.meeting_url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} style={{ color: 'var(--indigo)', fontWeight: 600 }}>Join ↗</a></td>
                <td className="small" style={{ whiteSpace: 'nowrap' }}>{dt(a.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {openId && <ApptDrawer id={openId} onClose={() => setOpenId(null)} onChanged={(m) => { reload(); toast.show(m) }} />}
      {toast.node}
    </>
  )
}

function ApptDrawer({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: (msg: string) => void }) {
  const { data, error, reload } = useApi<any>(`/api/admin/appointments/${id}`, [id])
  const [mode, setMode] = useState<'' | 'reschedule' | 'cancel'>('')
  const [avail, setAvail] = useState<any>(null)
  const [date, setDate] = useState('')
  const [slot, setSlot] = useState('')
  const [anyTime, setAnyTime] = useState(false)
  const [custom, setCustom] = useState('')
  const [reason, setReason] = useState('')
  const [notify, setNotify] = useState(true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (mode === 'reschedule' && !avail) fetch('/api/availability').then((r) => r.json()).then((d) => { setAvail(d); const f = d.days.find((x: any) => x.slots.some((s: any) => s.available)); if (f) setDate(f.date) }) }, [mode, avail])
  const a = data?.appointment
  const copy = async (t: string) => { await navigator.clipboard.writeText(t); onChanged('Link copied') }
  const act = async (body: any, msg: string) => {
    setBusy(true); setErr('')
    try { await api(`/api/admin/appointments/${id}`, { method: 'PATCH', body }); setMode(''); await reload(); onChanged(msg) } catch (e: any) { setErr(e.message) } finally { setBusy(false) }
  }
  const day = avail?.days.find((d: any) => d.date === date)
  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="Appointment details">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 18 }}>
          <div><h2 style={{ fontSize: 24 }}>{a?.name || 'Appointment'}</h2>{a && <div style={{ marginTop: 6 }}><Pill s={a.status} /></div>}</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        {!a && !error && <span className="spinner" />}
        {a && (
          <>
            <dl className="kv">
              <dt>Meeting time</dt><dd>{new Date(a.start_at).toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short' })}</dd>
              <dt>Customer&apos;s time</dt><dd>{new Intl.DateTimeFormat('en-US', { timeZone: a.customer_timezone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(a.start_at))} ({a.customer_timezone})</dd>
              <dt>Booked on</dt><dd>{dt(a.created_at)}</dd>
              <dt>Email</dt><dd><a href={`mailto:${a.email}`}>{a.email}</a></dd>
              <dt>Phone</dt><dd><a href={`tel:${a.phone}`}>{a.phone}</a></dd>
              <dt>Room</dt><dd>{roomLabel(a.room)}</dd>
              <dt>Rug size</dt><dd>{sizeLabel(a.rug_size)}</dd>
              <dt>Color</dt><dd>{colorLabel(a.color)}</dd>
              <dt>Requirements</dt><dd style={{ whiteSpace: 'pre-wrap', fontWeight: 400 }}>{a.requirements || '—'}</dd>
              {a.cancel_reason && <><dt>Cancel reason</dt><dd>{a.cancel_reason}</dd></>}
            </dl>
            <div className="meet-box" style={{ margin: '0 0 18px' }}>
              <div className="label">Meeting link ({a.meeting_provider})</div>
              <a href={a.meeting_url} target="_blank" rel="noreferrer" style={{ color: 'var(--indigo)', fontWeight: 600, fontSize: 14 }}>{a.meeting_url}</a>
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                <a className="btn btn-primary btn-sm" href={a.meeting_url} target="_blank" rel="noreferrer">Join as host ↗</a>
                <button className="btn btn-outline btn-sm" onClick={() => copy(a.meeting_url)}>Copy link</button>
              </div>
              <div className="small muted" style={{ marginTop: 10 }}>On meet.jit.si the host may be asked to sign in with Google, GitHub or Facebook to open the room. The customer then joins without an account.</div>
            </div>
            {a.status === 'scheduled' && (
              <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
                <button className={`btn btn-sm ${mode === 'reschedule' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setMode(mode === 'reschedule' ? '' : 'reschedule')}>Reschedule</button>
                <button className="btn btn-danger btn-sm" onClick={() => setMode(mode === 'cancel' ? '' : 'cancel')}>Cancel appointment</button>
              </div>
            )}
            {mode === 'reschedule' && (
              <div className="box" style={{ marginBottom: 18, background: '#FBF9F6' }}>
                <h3>Pick a new time</h3>
                <label className="check" style={{ marginBottom: 12 }}><input type="checkbox" checked={anyTime} onChange={(e) => setAnyTime(e.target.checked)} /> Use a custom date &amp; time (outside normal slots)</label>
                {anyTime ? (
                  <input type="datetime-local" className="input" value={custom} onChange={(e) => setCustom(e.target.value)} />
                ) : !avail ? <span className="spinner" /> : (
                  <>
                    <select className="select" value={date} onChange={(e) => { setDate(e.target.value); setSlot('') }} style={{ marginBottom: 10 }}>
                      {avail.days.filter((d: any) => d.slots.some((s: any) => s.available)).map((d: any) => <option key={d.date} value={d.date}>{new Date(`${d.date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })}</option>)}
                    </select>
                    <div className="slots">{day?.slots.map((s: any) => <button key={s.start} className={`slot ${slot === s.start ? 'on' : ''}`} disabled={!s.available} onClick={() => setSlot(s.start)}>{new Date(s.start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</button>)}</div>
                  </>
                )}
                <label className="check" style={{ marginTop: 12 }}><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email the customer and admin about the new time</label>
                {err && <div className="alert alert-error" style={{ marginTop: 10 }}>{err}</div>}
                <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} disabled={busy || (anyTime ? !custom : !slot)} onClick={() => act({ action: 'reschedule', start: anyTime ? new Date(custom).toISOString() : slot, notify, anyTime }, 'Appointment rescheduled. Reminders re-armed.')}>{busy ? 'Saving…' : 'Confirm new time'}</button>
              </div>
            )}
            {mode === 'cancel' && (
              <div className="box" style={{ marginBottom: 18, background: '#FFF7F6' }}>
                <h3>Cancel this appointment?</h3>
                <input className="input" placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
                <label className="check" style={{ marginTop: 12 }}><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Send cancellation emails</label>
                {err && <div className="alert alert-error" style={{ marginTop: 10 }}>{err}</div>}
                <button className="btn btn-danger btn-sm" style={{ marginTop: 12 }} disabled={busy} onClick={() => act({ action: 'cancel', reason, notify }, 'Appointment cancelled. Reminders stopped.')}>{busy ? 'Cancelling…' : 'Yes, cancel appointment'}</button>
              </div>
            )}
            <div className="box" style={{ marginBottom: 14 }}>
              <h3>Automatic reminders</h3>
              {data.reminders.length === 0 ? <div className="muted small">No reminders scheduled.</div> : (
                <table className="t"><thead><tr><th>When</th><th>To</th><th>Send at</th><th>Status</th></tr></thead>
                  <tbody>{data.reminders.map((r: any) => <tr key={r.id}><td>{r.offset_minutes} min before</td><td>{r.recipient}</td><td className="small">{dt(r.send_at)}</td><td><Pill s={r.status} />{r.last_error && <div className="small muted">{r.last_error}</div>}</td></tr>)}</tbody></table>
              )}
            </div>
            <div className="box">
              <h3>Emails</h3>
              {data.emails.length === 0 ? <div className="muted small">No emails yet.</div> : data.emails.map((e: any) => (
                <div key={e.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--line)', fontSize: 13 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><strong>{e.subject}</strong><Pill s={e.status} /></div>
                  <div className="muted">{e.kind.replace(/_/g, ' ')} → {e.to_email}{e.intended_to ? ` (meant for ${e.intended_to})` : ''} · {dt(e.created_at)}</div>
                  {e.error && <div style={{ color: 'var(--bad)' }}>{e.error}</div>}
                </div>
              ))}
            </div>
          </>
        )}
      </aside>
    </>
  )
}
