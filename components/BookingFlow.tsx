'use client'
import { useEffect, useMemo, useState } from 'react'
import { ROOMS, SIZES, COLORS, roomLabel, sizeLabel, colorLabel } from '@/lib/catalog'
import { TIMEZONES, formatDate, formatTime, tzLabel } from '@/lib/time'
import { getVisitorId, trackEvent } from './Tracker'

type Day = { date: string; slots: { start: string; label: string; available: boolean }[] }
type Booked = { id: string; start_at: string; timezone: string; meeting_url: string; manage_url: string; name: string; email: string }

export default function BookingFlow({ initial }: { initial: { room?: string; size?: string; color?: string; rug?: string } }) {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: '', email: '', phone: '', room: initial.room || '', size: initial.size || '', color: initial.color || '',
    requirements: initial.rug ? `I'd like to see the ${initial.rug}.` : '', consent: false, website: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [tz, setTz] = useState('America/New_York')
  const [days, setDays] = useState<Day[] | null>(null)
  const [bizTz, setBizTz] = useState('America/New_York')
  const [duration, setDuration] = useState(30)
  const [date, setDate] = useState('')
  const [slot, setSlot] = useState('')
  const [loadErr, setLoadErr] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitErr, setSubmitErr] = useState('')
  const [booked, setBooked] = useState<Booked | null>(null)

  useEffect(() => {
    try { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York') } catch {}
    trackEvent('booking_started')
  }, [])

  const loadAvailability = async () => {
    setLoadErr('')
    const res = await fetch('/api/availability', { cache: 'no-store' }).catch(() => null)
    if (!res || !res.ok) return setLoadErr('Could not load available times. Please refresh the page.')
    const data = await res.json()
    setDays(data.days)
    setBizTz(data.timezone)
    setDuration(data.durationMinutes)
    if (!date) {
      const first = (data.days as Day[]).find((d) => d.slots.some((s) => s.available))
      if (first) setDate(first.date)
    }
  }
  useEffect(() => { if (step === 2) loadAvailability() }, [step]) // eslint-disable-line react-hooks/exhaustive-deps

  const tzOptions = useMemo(() => (TIMEZONES.includes(tz) ? TIMEZONES : [tz, ...TIMEZONES]), [tz])
  const set = (k: keyof typeof form, v: string | boolean) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })) }

  function validateDetails() {
    const e: Record<string, string> = {}
    if (form.name.trim().length < 2) e.name = 'Please enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = 'Please enter a valid email address.'
    if (form.phone.replace(/\D/g, '').length < 7) e.phone = 'Please enter a valid phone number.'
    if (!form.room) e.room = 'Please choose a room.'
    if (!form.size) e.size = 'Please choose a rug size.'
    if (!form.color) e.color = 'Please choose a color.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function confirm() {
    setSubmitting(true)
    setSubmitErr('')
    const res = await fetch('/api/appointments', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, start: slot, timezone: tz, visitorId: getVisitorId() }),
    }).catch(() => null)
    const data = await res?.json().catch(() => ({}))
    setSubmitting(false)
    if (!res || !res.ok) {
      if (res?.status === 409) { setSlot(''); setStep(2); loadAvailability() }
      if (data?.errors) { setErrors(data.errors); setStep(1) }
      setSubmitErr(data?.error || 'Booking failed. Please try again.')
      return
    }
    setBooked(data.appointment)
    setStep(4)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const day = days?.find((d) => d.date === date)
  const stepNames = ['Your details', 'Date & time', 'Confirm']

  if (booked) {
    return (
      <div className="card panel fade-up" style={{ maxWidth: 760, margin: '0 auto' }}>
        <div className="success-icon">✓</div>
        <h2 style={{ fontSize: 32 }}>You&apos;re booked, {booked.name.split(' ')[0]}!</h2>
        <p className="lead" style={{ fontSize: 18, marginTop: 8 }}>
          Your video consultation is on <strong style={{ color: 'var(--ink)' }}>{formatDate(booked.start_at, booked.timezone)}</strong> at <strong style={{ color: 'var(--ink)' }}>{formatTime(booked.start_at, booked.timezone)}</strong>.
          We&apos;ve sent a confirmation to <strong style={{ color: 'var(--ink)' }}>{booked.email}</strong>, and we&apos;ll remind you 10 and 5 minutes before the call.
        </p>
        <div className="meet-box">
          <div className="label" style={{ marginBottom: 6 }}>Your private video meeting link</div>
          <a href={booked.meeting_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--indigo)', fontWeight: 600 }}>{booked.meeting_url}</a>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <a className="btn btn-primary" href={booked.meeting_url} target="_blank" rel="noopener noreferrer">Open meeting room <span className="arrow">→</span></a>
          <a className="btn btn-outline" href={icsHref(booked, duration)} download="rug-consultation.ics">Add to calendar</a>
          <a className="btn btn-ghost" href={booked.manage_url}>Manage booking</a>
        </div>
        <div className="alert alert-info" style={{ marginTop: 24 }}>
          <strong>How to join:</strong> at the scheduled time, open the link in Chrome, Safari, Edge or Firefox (or the free Jitsi Meet app on your phone). Allow camera and microphone, type your name and click <em>Join meeting</em>. If it says you&apos;re waiting for the host, stay on the page and our specialist will let you in.
        </div>
      </div>
    )
  }

  return (
    <div className="book-wrap">
      <div>
        <div className="stepper" aria-label="Booking steps">
          {stepNames.map((n, i) => (
            <div key={n} className={`s ${step === i + 1 ? 'on' : ''} ${step > i + 1 ? 'done' : ''}`}><b>{step > i + 1 ? '✓' : i + 1}</b>{n}</div>
          ))}
        </div>

        {step === 1 && (
          <div className="card panel fade-up">
            <h2>Tell us about you and your space</h2>
            <p className="lead">We&apos;ll use this to prepare a shortlist of rugs before the call.</p>
            <div className="form-grid">
              <Field label="Full name *" error={errors.name}><input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" /></Field>
              <Field label="Phone number *" error={errors.phone}><input className="input" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" /></Field>
              <Field label="Email address *" error={errors.email} full><input className="input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" /></Field>
            </div>
            <div className="opt-group" style={{ marginTop: 24 }}>
              <div className="label"><span className="step-badge" style={{ background: 'var(--red)', width: 24, height: 24, fontSize: 12, marginRight: 8 }}>1</span>Room type *</div>
              <div className="chips">{ROOMS.map((r) => <button type="button" key={r.id} className="chip" aria-pressed={form.room === r.id} onClick={() => set('room', r.id)}>{r.label}</button>)}</div>
              {errors.room && <div className="field"><div className="err">{errors.room}</div></div>}
            </div>
            <div className="opt-group">
              <div className="label"><span className="step-badge" style={{ background: 'var(--orange)', width: 24, height: 24, fontSize: 12, marginRight: 8 }}>2</span>Preferred rug size *</div>
              <div className="chips">{SIZES.map((s) => <button type="button" key={s.id} className="chip" aria-pressed={form.size === s.id} onClick={() => set('size', s.id)}>{s.label}</button>)}</div>
              {errors.size && <div className="field"><div className="err">{errors.size}</div></div>}
            </div>
            <div className="opt-group">
              <div className="label"><span className="step-badge" style={{ background: 'var(--green)', width: 24, height: 24, fontSize: 12, marginRight: 8 }}>3</span>Preferred color *{form.color && <span className="muted" style={{ fontWeight: 400 }}> · {colorLabel(form.color)}</span>}</div>
              <div className="swatches">{COLORS.map((c) => <button type="button" key={c.id} className="swatch" title={c.label} aria-label={c.label} aria-pressed={form.color === c.id} style={{ background: c.hex }} onClick={() => set('color', c.id)} />)}</div>
              {errors.color && <div className="field"><div className="err">{errors.color}</div></div>}
            </div>
            <Field label="Additional requirements" full>
              <textarea className="textarea" value={form.requirements} onChange={(e) => set('requirements', e.target.value)} placeholder="Room dimensions, furniture, pets or kids, styles you love, budget…" />
            </Field>
            <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={(e) => set('website', e.target.value)} />
            <label className="check" style={{ marginTop: 16 }}><input type="checkbox" checked={form.consent} onChange={(e) => set('consent', e.target.checked)} /> Also send me rug ideas and follow-ups by email (optional). You can unsubscribe anytime.</label>
            {submitErr && <div className="alert alert-error" style={{ marginTop: 16 }}>{submitErr}</div>}
            <div style={{ marginTop: 26, display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={() => { if (validateDetails()) { setStep(2); setSubmitErr('') } }}>Choose a date & time <span className="arrow">→</span></button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="card panel fade-up">
            <h2>Pick a date and time</h2>
            <p className="lead">Video consultations last {duration} minutes. Times are shown in your timezone.</p>
            <div className="field" style={{ maxWidth: 420, marginBottom: 22 }}>
              <label htmlFor="tz">Your timezone</label>
              <select id="tz" className="select" value={tz} onChange={(e) => setTz(e.target.value)}>
                {tzOptions.map((t) => <option key={t} value={t}>{tzLabel(t)}</option>)}
              </select>
            </div>
            {loadErr && <div className="alert alert-error">{loadErr}</div>}
            {!days && !loadErr && <div className="muted" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span className="spinner" /> Loading available times…</div>}
            {days && (
              <>
                <div className="label">Available dates</div>
                <div className="dates" style={{ marginBottom: 26 }}>
                  {days.map((d) => {
                    const open = d.slots.some((s) => s.available)
                    const dt = new Date(`${d.date}T12:00:00Z`)
                    return (
                      <button key={d.date} type="button" className={`date-btn ${date === d.date ? 'on' : ''}`} disabled={!open} onClick={() => { setDate(d.date); setSlot('') }}>
                        <div className="dow">{dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })}</div>
                        <div className="dnum">{dt.getUTCDate()}</div>
                        <div className="mon">{dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}</div>
                      </button>
                    )
                  })}
                </div>
                {day && (
                  <>
                    <div className="label">Available times on {formatDate(`${day.date}T12:00:00Z`, 'UTC')}</div>
                    <div className="slots">
                      {day.slots.map((s) => (
                        <button key={s.start} type="button" className={`slot ${slot === s.start ? 'on' : ''}`} disabled={!s.available} onClick={() => setSlot(s.start)} title={s.available ? '' : 'Not available'}>
                          {new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(new Date(s.start))}
                        </button>
                      ))}
                    </div>
                    {tz !== bizTz && <p className="small muted" style={{ marginTop: 12 }}>Showroom time: {tzLabel(bizTz)}. Slots are converted to your timezone automatically.</p>}
                  </>
                )}
              </>
            )}
            {submitErr && <div className="alert alert-error" style={{ marginTop: 16 }}>{submitErr}</div>}
            <div style={{ marginTop: 26, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <button className="btn btn-ghost" onClick={() => setStep(1)}>← Back</button>
              <button className="btn btn-primary" disabled={!slot} onClick={() => { setStep(3); setSubmitErr('') }}>Review booking <span className="arrow">→</span></button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="card panel fade-up">
            <h2>Confirm your video consultation</h2>
            <p className="lead">Check the details below, then confirm. Your meeting link will be emailed to you right away.</p>
            <div className="card" style={{ padding: '6px 20px', boxShadow: 'none', background: '#FBF9F6' }}>
              <Row k="Date" v={formatDate(slot, tz)} />
              <Row k="Time" v={`${formatTime(slot, tz)} (${duration} min)`} />
              <Row k="Timezone" v={tzLabel(tz)} />
              <Row k="Name" v={form.name} />
              <Row k="Email" v={form.email} />
              <Row k="Phone" v={form.phone} />
              <Row k="Room" v={roomLabel(form.room)} />
              <Row k="Rug size" v={sizeLabel(form.size)} />
              <Row k="Color" v={colorLabel(form.color)} />
              {form.requirements && <Row k="Notes" v={form.requirements} />}
            </div>
            {submitErr && <div className="alert alert-error" style={{ marginTop: 16 }}>{submitErr}</div>}
            <div style={{ marginTop: 26, display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <button className="btn btn-ghost" onClick={() => setStep(2)}>← Change time</button>
              <button className="btn btn-primary" disabled={submitting} onClick={confirm}>{submitting ? <><span className="spinner" /> Booking…</> : <>Confirm appointment <span className="arrow">→</span></>}</button>
            </div>
          </div>
        )}
      </div>

      <aside className="card book-summary">
        <div className="eyebrow" style={{ marginBottom: 10 }}>Free video consultation</div>
        <h3 style={{ fontSize: 22, marginBottom: 6 }}>Rug design call</h3>
        <p className="muted small" style={{ marginBottom: 14 }}>{duration} minutes · Jitsi Meet video (no download needed)</p>
        <div className="sum-row"><span>Room</span><span>{form.room ? roomLabel(form.room) : '—'}</span></div>
        <div className="sum-row"><span>Size</span><span>{form.size ? sizeLabel(form.size) : '—'}</span></div>
        <div className="sum-row"><span>Color</span><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{form.color && <i style={{ width: 14, height: 14, borderRadius: '50%', background: COLORS.find((c) => c.id === form.color)?.hex }} />}{form.color ? colorLabel(form.color) : '—'}</span></div>
        <div className="sum-row"><span>When</span><span>{slot ? `${formatDate(slot, tz).replace(/, \d{4}$/, '')}, ${formatTime(slot, tz)}` : '—'}</span></div>
        <div className="small muted" style={{ marginTop: 16, display: 'grid', gap: 8 }}>
          <span>✓ Private video link emailed instantly</span>
          <span>✓ Reminders 10 and 5 minutes before</span>
          <span>✓ Free in-home trial near Charlotte</span>
        </div>
      </aside>
    </div>
  )
}

function Field({ label, error, full, children }: { label: string; error?: string; full?: boolean; children: React.ReactNode }) {
  return (
    <div className={`field ${full ? 'full' : ''} ${error ? 'invalid' : ''}`} style={full ? { gridColumn: '1 / -1', marginTop: 8 } : undefined}>
      <label>{label}</label>
      {children}
      {error && <div className="err">{error}</div>}
    </div>
  )
}

const Row = ({ k, v }: { k: string; v: string }) => <div className="sum-row"><span>{k}</span><span style={{ whiteSpace: 'pre-wrap' }}>{v}</span></div>

function icsHref(b: Booked, duration: number) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const st = new Date(b.start_at)
  const en = new Date(st.getTime() + duration * 60000)
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Concord Rug Gallery//Booking//EN', 'BEGIN:VEVENT', `UID:${b.id}@rug`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(st)}`, `DTEND:${f(en)}`,
    'SUMMARY:Rug design video consultation', `DESCRIPTION:Join the video call: ${b.meeting_url}`, `LOCATION:${b.meeting_url}`, `URL:${b.meeting_url}`,
    'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:Rug consultation starts in 10 minutes', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`
}
