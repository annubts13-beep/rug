'use client'
import { useEffect, useState } from 'react'
import { api, useApi, Pill, DemoToggle, useDemoPref, useToast, dt } from '@/components/admin/ui'
import { roomLabel, sizeLabel, colorLabel } from '@/lib/catalog'

const STATUSES = [['new', 'New'], ['contacted', 'Contacted'], ['interested', 'Interested'], ['converted', 'Converted'], ['not_interested', 'Not interested']]

export default function Leads() {
  const [demo, setDemo] = useDemoPref()
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<any | null>(null)
  const [adding, setAdding] = useState(false)
  const toast = useToast()
  useEffect(() => { const t = setTimeout(() => setQuery(q), 300); return () => clearTimeout(t) }, [q])
  const qs = new URLSearchParams({ demo: demo ? '1' : '0', ...(status ? { status } : {}), ...(query ? { q: query } : {}) }).toString()
  const { data, error, loading, reload, setData } = useApi<{ leads: any[] }>(`/api/admin/leads?${qs}`, [qs])
  const replace = (lead: any) => { setData((d) => d && { leads: d.leads.map((l) => (l.id === lead.id ? lead : l)) }); setOpen(lead) }
  const today = new Date().toISOString().slice(0, 10)

  return (
    <>
      <div className="topbar">
        <div><h1>Leads</h1><div className="muted small">People who shared their details through the contact form or a booking.</div></div>
        <div className="toolbar" style={{ margin: 0 }}>
          <button className="btn btn-outline btn-sm" onClick={() => setAdding(true)}>+ Add lead</button>
          <a className="btn btn-primary btn-sm" href={`/api/admin/leads/export?${qs}`}>Export CSV</a>
        </div>
      </div>
      <div className="toolbar">
        <input className="input" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 240 }} />
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <DemoToggle value={demo} onChange={setDemo} />
        <span className="muted small">{data?.leads.length ?? 0} leads</span>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="table-wrap">
        <table className="t">
          <thead><tr><th>Name</th><th>Contact</th><th>Status</th><th>Interest</th><th>Source</th><th>Follow-up</th><th>Created</th></tr></thead>
          <tbody>
            {loading && !data && <tr><td colSpan={7} className="empty"><span className="spinner" /></td></tr>}
            {data?.leads.length === 0 && <tr><td colSpan={7} className="empty">No leads match. Submit the contact form on the website to create one.</td></tr>}
            {data?.leads.map((l) => (
              <tr key={l.id} className="click" onClick={() => setOpen(l)}>
                <td><strong>{l.name}</strong>{l.is_demo && <span className="pill st-skipped" style={{ marginLeft: 6 }}>Demo</span>}</td>
                <td className="small">{l.email || '—'}<br />{l.phone || ''}{l.email && <div>{l.consent ? <span style={{ color: 'var(--ok)' }}>✓ email consent</span> : <span className="muted">no email consent</span>}</div>}</td>
                <td><Pill s={l.status} label={STATUSES.find((s) => s[0] === l.status)?.[1]} /></td>
                <td className="small">{[l.room && roomLabel(l.room), l.rug_size && sizeLabel(l.rug_size), l.color && colorLabel(l.color)].filter(Boolean).join(' · ') || '—'}</td>
                <td className="small">{l.source.replace('_', ' ')}</td>
                <td className="small" style={{ color: l.follow_up_date && l.follow_up_date <= today ? 'var(--bad)' : undefined, fontWeight: l.follow_up_date && l.follow_up_date <= today ? 600 : 400 }}>{l.follow_up_date || '—'}</td>
                <td className="small" style={{ whiteSpace: 'nowrap' }}>{dt(l.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open && <LeadDrawer lead={open} onClose={() => setOpen(null)} onChange={replace} onDeleted={() => { setOpen(null); reload() }} toast={toast.show} />}
      {adding && <AddLead onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); toast.show('Lead added') }} />}
      {toast.node}
    </>
  )
}

function LeadDrawer({ lead, onClose, onChange, onDeleted, toast }: { lead: any; onClose: () => void; onChange: (l: any) => void; onDeleted: () => void; toast: (m: string) => void }) {
  const [notes, setNotes] = useState(lead.notes || '')
  const [follow, setFollow] = useState(lead.follow_up_date || '')
  const [saving, setSaving] = useState(false)
  const [subject, setSubject] = useState('Following up on your rug search')
  const [message, setMessage] = useState(`Thank you for reaching out to Concord Rug Gallery! I wanted to follow up on your search${lead.room ? ` for a ${roomLabel(lead.room).toLowerCase()} rug` : ''}.\n\nWe have several pieces in stock that I think you'd love. Would you like to set up a quick video call, or a free in-home trial if you're near Charlotte?\n\nJust reply to this email or book a time on our website.`)
  const [sending, setSending] = useState(false)
  useEffect(() => { setNotes(lead.notes || ''); setFollow(lead.follow_up_date || '') }, [lead.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const patch = async (body: any, msg = 'Saved') => {
    setSaving(true)
    try { const r = await api(`/api/admin/leads/${lead.id}`, { method: 'PATCH', body }); onChange(r.lead); toast(msg) } catch (e: any) { toast(e.message) } finally { setSaving(false) }
  }
  const canEmail = !!lead.email && lead.consent
  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="Lead details">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 18 }}>
          <div><h2 style={{ fontSize: 24 }}>{lead.name}</h2><div className="muted small">Lead since {dt(lead.created_at)} · {lead.source.replace('_', ' ')}</div></div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <dl className="kv">
          <dt>Email</dt><dd>{lead.email ? <a href={`mailto:${lead.email}`}>{lead.email}</a> : '—'}</dd>
          <dt>Phone</dt><dd>{lead.phone ? <a href={`tel:${lead.phone}`}>{lead.phone}</a> : '—'}</dd>
          <dt>Room</dt><dd>{roomLabel(lead.room)}</dd>
          <dt>Size</dt><dd>{sizeLabel(lead.rug_size)}</dd>
          <dt>Color</dt><dd>{colorLabel(lead.color)}</dd>
          <dt>Email consent</dt><dd>{lead.consent ? 'Yes, opted in' : 'No'} <button className="btn btn-ghost btn-xs" onClick={() => patch({ consent: !lead.consent }, 'Consent updated')}>{lead.consent ? 'Revoke' : 'Mark as consented'}</button></dd>
          <dt>Last contacted</dt><dd>{lead.last_contacted_at ? dt(lead.last_contacted_at) : '—'}</dd>
          {lead.message && <><dt>Message</dt><dd style={{ whiteSpace: 'pre-wrap', fontWeight: 400 }}>{lead.message}</dd></>}
        </dl>
        <div className="label">Status</div>
        <div className="chips" style={{ gap: 8, marginBottom: 18 }}>
          {STATUSES.map(([v, l]) => <button key={v} className={`chip ${lead.status === v ? 'on' : ''}`} style={{ padding: '7px 14px', fontSize: 14 }} disabled={saving} onClick={() => patch({ status: v }, `Status: ${l}`)}>{l}</button>)}
        </div>
        <div className="field" style={{ marginBottom: 12 }}><label>Notes</label><textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Call notes, preferences, budget…" /></div>
        <div className="field" style={{ marginBottom: 12, maxWidth: 240 }}><label>Follow-up date</label><input type="date" className="input" value={follow} onChange={(e) => setFollow(e.target.value)} /></div>
        <div style={{ display: 'flex', gap: 10, marginBottom: 26 }}>
          <button className="btn btn-primary btn-sm" disabled={saving} onClick={() => patch({ notes, follow_up_date: follow || null })}>Save notes & follow-up</button>
          <button className="btn btn-danger btn-sm" onClick={async () => { if (!confirm(`Delete ${lead.name}? This cannot be undone.`)) return; await api(`/api/admin/leads/${lead.id}`, { method: 'DELETE' }); onDeleted() }}>Delete</button>
        </div>
        <div className="box" style={{ background: '#FBF9F6' }}>
          <h3>Send follow-up email</h3>
          {!canEmail ? (
            <div className="alert alert-warn small">{!lead.email ? 'This lead did not share an email address.' : 'This lead has not consented to receive emails, so follow-up emails are disabled. Call them instead, or mark consent if they agreed by phone.'}</div>
          ) : (
            <>
              <div className="field" style={{ marginBottom: 10 }}><label>Subject</label><input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
              <div className="field" style={{ marginBottom: 10 }}><label>Message</label><textarea className="textarea" style={{ minHeight: 160 }} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
              <button className="btn btn-primary btn-sm" disabled={sending} onClick={async () => {
                setSending(true)
                try { const r = await api(`/api/admin/leads/${lead.id}/email`, { method: 'POST', body: { subject, message } }); onChange(r.lead); toast(r.skipped ? 'Demo lead: email logged but not sent' : 'Follow-up email sent') } catch (e: any) { toast(e.message) } finally { setSending(false) }
              }}>{sending ? 'Sending…' : `Send to ${lead.email}`}</button>
              <p className="small muted" style={{ marginTop: 8 }}>In demo mode, emails meant for customers are redirected to the admin inbox.</p>
            </>
          )}
        </div>
      </aside>
    </>
  )
}

function AddLead({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', message: '', consent: false })
  const [err, setErr] = useState('')
  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer">
        <h2 style={{ fontSize: 24, marginBottom: 16 }}>Add a lead</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          {(['name', 'email', 'phone'] as const).map((k) => <div className="field" key={k}><label>{k[0].toUpperCase() + k.slice(1)}</label><input className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>)}
          <div className="field"><label>Notes / message</label><textarea className="textarea" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></div>
          <label className="check"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /> They agreed to receive emails</label>
          {err && <div className="alert alert-error">{err}</div>}
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary btn-sm" onClick={async () => { try { await api('/api/admin/leads', { method: 'POST', body: f }); onSaved() } catch (e: any) { setErr(e.message) } }}>Save lead</button>
            <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
          </div>
        </div>
      </aside>
    </>
  )
}
