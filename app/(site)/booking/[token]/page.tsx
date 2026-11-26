import { notFound } from 'next/navigation'
import { getAppointmentByToken } from '@/lib/services/appointments'
import { roomLabel, sizeLabel, colorLabel } from '@/lib/catalog'
import { formatDate, formatTime, tzLabel } from '@/lib/time'
import CancelBooking from './CancelBooking'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Your booking · Concord Rug Gallery', robots: { index: false } }

export default async function ManageBooking({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const a = await getAppointmentByToken(token)
  if (!a) notFound()
  const tz = a.customer_timezone
  const live = a.status === 'scheduled'
  return (
    <div className="container" style={{ padding: '44px 0 80px', maxWidth: 760 }}>
      <div className="card panel fade-up">
        <span className="tag" style={{ background: live ? '#EAF6EE' : a.status === 'cancelled' ? '#FDECEA' : 'var(--bg)', color: live ? 'var(--ok)' : a.status === 'cancelled' ? 'var(--bad)' : 'var(--ink-2)' }}>
          {a.status === 'scheduled' ? 'Confirmed' : a.status === 'cancelled' ? 'Cancelled' : 'Completed'}
        </span>
        <h2 style={{ fontSize: 30, marginTop: 14 }}>Your rug design video call</h2>
        <p className="lead">Hi {a.name.split(' ')[0]}, here are the details of your consultation.</p>
        <div className="card" style={{ padding: '6px 20px', boxShadow: 'none', background: '#FBF9F6' }}>
          {[['Date', formatDate(a.start_at, tz)], ['Time', formatTime(a.start_at, tz)], ['Timezone', tzLabel(tz)], ['Room', roomLabel(a.room)], ['Rug size', sizeLabel(a.rug_size)], ['Color', colorLabel(a.color)]].map(([k, v]) => (
            <div className="sum-row" key={k}><span>{k}</span><span>{v}</span></div>
          ))}
        </div>
        {live && (
          <>
            <div className="meet-box">
              <div className="label" style={{ marginBottom: 6 }}>Video meeting link</div>
              <a href={a.meeting_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--indigo)', fontWeight: 600 }}>{a.meeting_url}</a>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a className="btn btn-primary" href={a.meeting_url} target="_blank" rel="noopener noreferrer">Join video call <span className="arrow">→</span></a>
              <CancelBooking token={token} />
            </div>
            <p className="small muted" style={{ marginTop: 18 }}>Need a different time? Cancel here and book again, or call us at (704) 555-0142 and we&apos;ll move it for you.</p>
          </>
        )}
        {a.status === 'cancelled' && <div style={{ marginTop: 20 }}><a className="btn btn-primary" href="/book">Book a new time</a></div>}
      </div>
    </div>
  )
}
