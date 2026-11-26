'use client'
import { useCallback, useEffect, useState } from 'react'

export async function api<T = any>(url: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, { method: opts.method || 'GET', headers: opts.body ? { 'Content-Type': 'application/json' } : undefined, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store' })
  if (res.status === 401) { window.location.href = '/admin/login'; throw new Error('Signed out') }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data as T
}

export function useApi<T = any>(url: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const load = useCallback(async () => {
    if (!url) return
    setLoading(true)
    try { setData(await api<T>(url)); setError('') } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }, [url]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [load, ...deps]) // eslint-disable-line react-hooks/exhaustive-deps
  return { data, error, loading, reload: load, setData }
}

export function useToast() {
  const [msg, setMsg] = useState('')
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 3500); return () => clearTimeout(t) }, [msg])
  return { show: setMsg, node: msg ? <div className="toast" role="status">{msg}</div> : null }
}

export const Kpi = ({ k, v, d }: { k: string; v: React.ReactNode; d?: React.ReactNode }) => (
  <div className="kpi"><div className="k">{k}</div><div className="v">{v}</div>{d && <div className="d">{d}</div>}</div>
)

export const Pill = ({ s, label }: { s: string; label?: string }) => <span className={`pill st-${s}`}>{label || s.replace('_', ' ').replace(/^\w/, (c) => c.toUpperCase())}</span>

export function Bars({ items, empty = 'No data yet', labelMap }: { items: { label: string; value: number }[]; empty?: string; labelMap?: (l: string) => string }) {
  if (!items?.length) return <div className="empty">{empty}</div>
  const max = Math.max(...items.map((i) => i.value), 1)
  const total = items.reduce((a, i) => a + i.value, 0)
  return (
    <div className="bars">
      {items.map((i) => (
        <div className="bar-row" key={i.label} title={`${labelMap ? labelMap(i.label) : i.label}: ${i.value} (${Math.round((i.value / total) * 100)}%)`}>
          <span className="lbl">{labelMap ? labelMap(i.label) : i.label}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(i.value / max) * 100}%` }} /></div>
          <span className="num">{i.value}</span>
        </div>
      ))}
    </div>
  )
}

export function Columns({ series, valueKey, unit }: { series: { date: string; [k: string]: any }[]; valueKey: string; unit: string }) {
  if (!series?.length) return <div className="empty">No data yet</div>
  const max = Math.max(...series.map((s) => s[valueKey] as number), 1)
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  return (
    <>
      <div className="cols" role="img" aria-label={`Daily ${unit}`}>
        {series.map((s) => (
          <div key={s.date} className="col" style={{ height: `${Math.max((s[valueKey] / max) * 100, 1.2)}%` }}>
            <span className="tip">{fmt(s.date)}: <b>{s[valueKey]}</b> {unit}</span>
          </div>
        ))}
      </div>
      <div className="axis"><span>{fmt(series[0].date)}</span><span>max {max}</span><span>{fmt(series[series.length - 1].date)}</span></div>
    </>
  )
}

export const SOURCE_LABEL: Record<string, string> = { google: 'Google', search: 'Other search', direct: 'Direct', social: 'Social media', referral: 'Referral', email: 'Email', paid: 'Paid ads' }
export const DEVICE_LABEL: Record<string, string> = { desktop: 'Desktop', mobile: 'Mobile', tablet: 'Tablet' }

export const dt = (iso: string, tz?: string) => new Intl.DateTimeFormat('en-US', { timeZone: tz, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
export const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export function DemoToggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="seg" title="Include sample/demo records in the numbers">
      <button className={value ? 'on' : ''} onClick={() => onChange(true)}>All data</button>
      <button className={!value ? 'on' : ''} onClick={() => onChange(false)}>Real only</button>
    </div>
  )
}

export function useDemoPref() {
  const [v, setV] = useState(true)
  useEffect(() => { const s = localStorage.getItem('rug_demo'); if (s) setV(s === '1') }, [])
  return [v, (x: boolean) => { setV(x); localStorage.setItem('rug_demo', x ? '1' : '0') }] as const
}
