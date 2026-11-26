'use client'
import { useState } from 'react'
import { useApi, Kpi, Columns, Bars, DemoToggle, useDemoPref, SOURCE_LABEL, DEVICE_LABEL, dt } from '@/components/admin/ui'

export default function Visitors() {
  const [demo, setDemo] = useDemoPref()
  const [days, setDays] = useState(30)
  const [metric, setMetric] = useState<'visitors' | 'views'>('visitors')
  const { data, error, loading, reload } = useApi<any>(`/api/admin/analytics?days=${days}&demo=${demo ? 1 : 0}`, [days, demo])
  return (
    <>
      <div className="topbar">
        <div><h1>Visitors</h1><div className="muted small">Privacy-friendly analytics: anonymous visitor ids, no IP addresses. Visitors become named leads only when they submit a form.</div></div>
        <div className="toolbar" style={{ margin: 0 }}>
          <div className="seg">{[1, 7, 30, 90].map((d) => <button key={d} className={days === d ? 'on' : ''} onClick={() => setDays(d)}>{d === 1 ? 'Today' : `${d}d`}</button>)}</div>
          <DemoToggle value={demo} onChange={setDemo} />
          <button className="btn btn-ghost btn-sm" onClick={reload}>↻ Refresh</button>
        </div>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {loading && !data && <div className="muted"><span className="spinner" /> Loading…</div>}
      {data && (
        <>
          <div className="kpis">
            <Kpi k="Page views" v={data.totals.pageViews} d={`${data.totals.sessions} visits (sessions)`} />
            <Kpi k="Unique visitors" v={data.totals.uniqueVisitors} />
            <Kpi k="Today" v={data.totals.today.visitors} d={`${data.totals.today.views} views`} />
            <Kpi k="This week" v={data.totals.week.visitors} d={`${data.totals.week.views} views`} />
            <Kpi k="This month" v={data.totals.month.visitors} d={`${data.totals.month.views} views`} />
            <Kpi k="Returning visitors" v={data.totals.returningVisitors} d={`${data.totals.newVisitors} new`} />
            <Kpi k="Became leads" v={data.totals.identifiedLeads} d="submitted a form" />
          </div>
          <div className="box" style={{ marginBottom: 18 }}>
            <h3>Daily {metric === 'visitors' ? 'unique visitors' : 'page views'}
              <span className="seg"><button className={metric === 'visitors' ? 'on' : ''} onClick={() => setMetric('visitors')}>Visitors</button><button className={metric === 'views' ? 'on' : ''} onClick={() => setMetric('views')}>Page views</button></span>
            </h3>
            <Columns series={data.series} valueKey={metric} unit={metric === 'visitors' ? 'visitors' : 'page views'} />
          </div>
          <div className="grid3">
            <div className="box"><h3>Traffic sources</h3><Bars items={data.sources} labelMap={(l) => SOURCE_LABEL[l] || l} /></div>
            <div className="box"><h3>Devices</h3><Bars items={data.devices} labelMap={(l) => DEVICE_LABEL[l] || l} /></div>
            <div className="box"><h3>Browsers</h3><Bars items={data.browsers} /></div>
          </div>
          <div className="grid2">
            <div className="box"><h3>Most visited pages</h3><Bars items={data.topPages} /></div>
            <div className="box"><h3>Countries</h3><Bars items={data.countries} empty="Country is detected on Vercel only" /></div>
          </div>
          <div className="box" style={{ padding: 0 }}>
            <h3 style={{ padding: '18px 20px 0' }}>Visitor activity (latest visits)</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="t">
                <thead><tr><th>Date & time</th><th>Visitor</th><th>Source</th><th>Device</th><th>Pages viewed</th></tr></thead>
                <tbody>
                  {data.activity.length === 0 && <tr><td colSpan={5} className="empty">No visits recorded yet. Open the website in another tab, or generate sample visits under Demo &amp; testing.</td></tr>}
                  {data.activity.map((s: any) => (
                    <tr key={s.sessionId}>
                      <td style={{ whiteSpace: 'nowrap' }}>{dt(s.startedAt)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <code className="small">{s.visitorId.replace('demo-', '').slice(0, 8)}</code>{' '}
                        {s.returning && <span className="pill st-interested">Returning</span>}{' '}
                        {s.isLead && <span className="pill st-converted">Lead</span>}{' '}
                        {s.visitorId.startsWith('demo-') && <span className="pill st-skipped">Demo</span>}
                      </td>
                      <td>{SOURCE_LABEL[s.source] || s.source}</td>
                      <td>{DEVICE_LABEL[s.device] || s.device}{s.browser ? ` · ${s.browser}` : ''}{s.country ? ` · ${s.country}` : ''}</td>
                      <td className="small">{s.pages.slice(0, 6).join(' → ')}{s.pages.length > 6 ? ` … (+${s.pages.length - 6})` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  )
}
