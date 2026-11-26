'use client'
import Link from 'next/link'
import { useApi, Kpi, Columns, Pill, DemoToggle, useDemoPref, dt, ago } from '@/components/admin/ui'
import { roomLabel } from '@/lib/catalog'

export default function Overview() {
  const [demo, setDemo] = useDemoPref()
  const { data, error, loading } = useApi<any>(`/api/admin/overview?demo=${demo ? 1 : 0}`, [demo])
  return (
    <>
      <div className="topbar">
        <div><h1>Overview</h1><div className="muted small">Last 30 days · times in {data?.timezone || 'showroom time'}</div></div>
        <DemoToggle value={demo} onChange={setDemo} />
      </div>
      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}
      {loading && !data && <div className="muted"><span className="spinner" /> Loading…</div>}
      {data && (
        <>
          <div className="kpis">
            <Kpi k="Total visitors" v={data.visitors.uniqueVisitors} d={`${data.visitors.pageViews} page views`} />
            <Kpi k="Total leads" v={data.leads.total} d={`${data.leads.new} new`} />
            <Kpi k="Upcoming appointments" v={data.appointments.upcoming} />
            <Kpi k="Completed appointments" v={data.appointments.completed} />
            <Kpi k="Cancelled appointments" v={data.appointments.cancelled} />
            <Kpi k="Visitor → lead" v={`${data.conversion.visitorToLead}%`} d="tracked visitors who left details" />
            <Kpi k="Lead → booking" v={`${data.conversion.leadToBooking}%`} d="leads who booked a call" />
            <Kpi k="Lead → customer" v={`${data.conversion.leadToCustomer}%`} d={`${data.leads.converted} converted`} />
          </div>
          <div className="grid2">
            <div className="box">
              <h3>Daily unique visitors <Link href="/admin/visitors" className="small" style={{ fontWeight: 500 }}>Details →</Link></h3>
              <Columns series={data.series} valueKey="visitors" unit="visitors" />
            </div>
            <div className="box">
              <h3>Next appointments <Link href="/admin/appointments" className="small" style={{ fontWeight: 500 }}>All →</Link></h3>
              {data.appointments.next.length === 0 ? <div className="empty">No upcoming appointments</div> : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {data.appointments.next.map((a: any) => (
                    <Link key={a.id} href={`/admin/appointments?open=${a.id}`} style={{ textDecoration: 'none', display: 'flex', justifyContent: 'space-between', gap: 10, padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 12 }}>
                      <span><strong>{a.name}</strong><br /><span className="small muted">{roomLabel(a.room)}{a.is_demo ? ' · demo' : ''}</span></span>
                      <span className="small" style={{ textAlign: 'right' }}>{dt(a.start_at, data.timezone)}<br /><a href={a.meeting_url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} style={{ color: 'var(--indigo)' }}>Join ↗</a></span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="grid3">
            <div className="box"><h3>Visitors</h3>
              <div className="kv" style={{ gridTemplateColumns: '1fr auto' }}>
                <dt>Today</dt><dd>{data.visitors.today.visitors}</dd>
                <dt>Last 7 days</dt><dd>{data.visitors.week.visitors}</dd>
                <dt>Last 30 days</dt><dd>{data.visitors.month.visitors}</dd>
                <dt>Returning visitors</dt><dd>{data.visitors.returningVisitors}</dd>
                <dt>Pages per session</dt><dd>{data.visitors.pagesPerSession}</dd>
              </div>
            </div>
            <div className="box"><h3>Lead pipeline</h3>
              <div style={{ display: 'grid', gap: 10 }}>
                {[['new', data.leads.new], ['contacted', data.leads.contacted], ['interested', data.leads.interested], ['converted', data.leads.converted], ['not_interested', data.leads.notInterested]].map(([s, n]) => (
                  <div key={s} style={{ display: 'flex', justifyContent: 'space-between' }}><Pill s={s as string} /><strong>{n}</strong></div>
                ))}
              </div>
            </div>
            <div className="box"><h3>Latest leads <Link href="/admin/leads" className="small" style={{ fontWeight: 500 }}>All →</Link></h3>
              {data.leads.recent.length === 0 ? <div className="empty">No leads yet</div> : data.leads.recent.map((l: any) => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--line)', fontSize: 14 }}>
                  <span>{l.name}<br /><span className="small muted">{l.source.replace('_', ' ')}</span></span>
                  <span className="small muted">{ago(l.created_at)}</span>
                </div>
              ))}
              {data.leads.followUpsDue.length > 0 && <div className="alert alert-warn small" style={{ marginTop: 12 }}>{data.leads.followUpsDue.length} follow-up{data.leads.followUpsDue.length > 1 ? 's' : ''} due today. <Link href="/admin/leads">Open leads</Link></div>}
            </div>
          </div>
          {data.visitors.pageViews === 0 && data.leads.total === 0 && (
            <div className="alert alert-info">No data yet. Visit the website in another tab, or open <Link href="/admin/tools"><strong>Demo &amp; testing</strong></Link> to generate sample visitors, leads and bookings.</div>
          )}
        </>
      )}
    </>
  )
}
