import Link from 'next/link'
import RugArt from '@/components/RugArt'
import { RUGS, ROOMS, SIZES, COLORS, roomLabel, sizeLabel, colorLabel } from '@/lib/catalog'

export const metadata = { title: 'Shop rugs · Concord Rug Gallery' }

export default async function RugsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { room, size, color } = await searchParams
  const list = RUGS.filter((r) => (!room || r.rooms.includes(room)) && (!size || r.sizes.includes(size)) && (!color || r.colors.includes(color)))
  const filters = [room && roomLabel(room), size && sizeLabel(size), color && colorLabel(color)].filter(Boolean)
  const link = (k: string, v: string) => {
    const q = new URLSearchParams()
    const cur: Record<string, string | undefined> = { room, size, color, [k]: v || undefined }
    for (const [kk, vv] of Object.entries(cur)) if (vv) q.set(kk, vv)
    return `/rugs${q.toString() ? `?${q}` : ''}`
  }
  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="section-head">
          <div>
            <h2>{filters.length ? <>Rugs that fit: <em>{filters.join(' · ')}</em></> : <>All <em>rugs</em></>}</h2>
            <p className="sub">{list.length} {list.length === 1 ? 'rug matches' : 'rugs match'} in this demo catalog. Can&apos;t decide? A specialist can help on a free video call.</p>
          </div>
          <Link href={`/book${room || size || color ? `?${new URLSearchParams(Object.entries({ room, size, color }).filter(([, v]) => v) as [string, string][])}` : ''}`} className="btn btn-primary btn-sm">Get help choosing →</Link>
        </div>
        <div className="card" style={{ padding: 18, marginBottom: 26, display: 'grid', gap: 12 }}>
          <div className="chips" style={{ gap: 8 }}>
            <span className="small muted" style={{ alignSelf: 'center', width: 54 }}>Room</span>
            <Link className={`chip ${!room ? 'on' : ''}`} href={link('room', '')} style={{ padding: '6px 14px', fontSize: 14, textDecoration: 'none' }}>Any</Link>
            {ROOMS.map((r) => <Link key={r.id} className={`chip ${room === r.id ? 'on' : ''}`} href={link('room', r.id)} style={{ padding: '6px 14px', fontSize: 14, textDecoration: 'none' }}>{r.label}</Link>)}
          </div>
          <div className="chips" style={{ gap: 8 }}>
            <span className="small muted" style={{ alignSelf: 'center', width: 54 }}>Size</span>
            <Link className={`chip ${!size ? 'on' : ''}`} href={link('size', '')} style={{ padding: '6px 14px', fontSize: 14, textDecoration: 'none' }}>Any</Link>
            {SIZES.filter((s) => s.id !== 'not-sure').map((s) => <Link key={s.id} className={`chip ${size === s.id ? 'on' : ''}`} href={link('size', s.id)} style={{ padding: '6px 14px', fontSize: 14, textDecoration: 'none' }}>{s.label}</Link>)}
          </div>
          <div className="chips" style={{ gap: 8, alignItems: 'center' }}>
            <span className="small muted" style={{ width: 54 }}>Color</span>
            <Link className={`chip ${!color ? 'on' : ''}`} href={link('color', '')} style={{ padding: '6px 14px', fontSize: 14, textDecoration: 'none' }}>Any</Link>
            {COLORS.map((c) => <Link key={c.id} href={link('color', c.id)} title={c.label} aria-label={c.label} className="swatch" aria-pressed={color === c.id} style={{ background: c.hex, width: 30, height: 30 }} />)}
          </div>
        </div>
        {list.length === 0 ? (
          <div className="card" style={{ padding: 40, textAlign: 'center' }}>
            <h3 style={{ fontSize: 22, marginBottom: 8 }}>No exact match in our online sample</h3>
            <p className="muted">We have thousands more rugs in the showroom. Book a quick video call and we&apos;ll find yours.</p>
            <div style={{ marginTop: 18 }}><Link href="/book" className="btn btn-primary">Book a video consultation</Link></div>
          </div>
        ) : (
          <div className="rug-grid">
            {list.map((r) => (
              <article key={r.id} className="card rug-card">
                <div className="art"><RugArt rug={r} round={r.sizes.includes('round') && r.sizes.length <= 2} /></div>
                <div className="body">
                  <div style={{ fontWeight: 600, fontSize: 18 }}>{r.name}</div>
                  <div className="muted small">{r.style} · {r.sizes.map(sizeLabel).join(', ')}</div>
                  <div className="meta">
                    <span style={{ display: 'flex', gap: 4 }}>{r.colors.map((c) => <i key={c} title={colorLabel(c)} style={{ width: 14, height: 14, borderRadius: '50%', background: COLORS.find((x) => x.id === c)?.hex, border: '1px solid rgba(0,0,0,.1)' }} />)}</span>
                    <strong>from ${r.price.toLocaleString()}</strong>
                  </div>
                  <Link href={`/book?room=${r.rooms[0]}&size=${r.sizes[0]}&color=${r.colors[0]}&rug=${encodeURIComponent(r.name)}`} className="btn btn-outline btn-xs" style={{ marginTop: 14, width: '100%' }}>See it on a video call</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
