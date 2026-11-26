import Link from 'next/link'
import RugFinder from '@/components/RugFinder'
import RugArt from '@/components/RugArt'
import ContactForm from '@/components/ContactForm'
import { RUGS, roomLabel } from '@/lib/catalog'

export default function Home() {
  const hero = RUGS[0]
  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero-grid">
            <div className="fade-up">
              <div className="eyebrow"><span className="dot" style={{ background: 'var(--indigo)' }} /> Rug showroom · Concord, NC</div>
              <h1>The right rug for <em>every room</em> in your home</h1>
              <p className="lede">Pick a room, a size and a color. We&apos;ll show you the rugs that fit, from thousands in stock.</p>
              <div className="badges">
                <span><i className="dot" style={{ background: 'var(--red)' }} />Family owned in Concord, NC</span>
                <span><i className="dot" style={{ background: 'var(--orange)' }} />Free in-home trial near Charlotte</span>
                <span><i className="dot" style={{ background: 'var(--green)' }} />30-day returns</span>
                <span><i className="dot" style={{ background: 'var(--blue)' }} />5-star Google reviews</span>
              </div>
              <div className="hero-actions">
                <Link href="/book" className="btn btn-primary">Book a free video consultation <span className="arrow">→</span></Link>
                <Link href="#finder" className="btn btn-outline">Find my rug</Link>
              </div>
            </div>
            <div className="hero-art fade-up" style={{ animationDelay: '.1s' }}>
              <RoomScene rug={hero} />
            </div>
          </div>
          <RugFinder />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Customer <em>favorites</em></h2>
              <p className="sub">A few of the rugs our customers love. Every one is in stock and ready for a free trial in your home.</p>
            </div>
            <Link href="/rugs" className="btn btn-outline btn-sm">See all rugs →</Link>
          </div>
          <div className="rug-grid">
            {RUGS.slice(0, 4).map((r) => (
              <article key={r.id} className="card rug-card">
                <div className="art"><RugArt rug={r} round={r.sizes.includes('round') && r.sizes.length <= 2} /></div>
                <div className="body">
                  <div style={{ fontWeight: 600, fontSize: 18 }}>{r.name}</div>
                  <div className="muted small">{r.style}</div>
                  <div className="meta"><span className="tag">{roomLabel(r.rooms[0])}</span><strong>from ${r.price.toLocaleString()}</strong></div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="how" style={{ background: 'var(--bg-2)' }}>
        <div className="container">
          <div className="section-head"><div><h2>Try it at home, <em>risk free</em></h2><p className="sub">Choosing a rug online is hard. See it in your own light, with your own furniture, before you decide.</p></div></div>
          <div className="steps3">
            <div className="card"><div className="num">01</div><h3 style={{ fontSize: 21, marginBottom: 8 }}>Talk to a specialist</h3><p className="muted">Book a free 30-minute video call. Show us your room and we&apos;ll shortlist rugs that fit your size, style and budget.</p></div>
            <div className="card"><div className="num">02</div><h3 style={{ fontSize: 21, marginBottom: 8 }}>Free in-home trial</h3><p className="muted">Near Charlotte? We bring a few favorites to your home so you can see them in place. No pressure and no fees.</p></div>
            <div className="card"><div className="num">03</div><h3 style={{ fontSize: 21, marginBottom: 8 }}>Keep the one you love</h3><p className="muted">Keep the perfect rug, with 30-day returns for complete peace of mind.</p></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2 style={{ fontSize: 'clamp(28px,3.4vw,40px)' }}>Not sure where to start? Let&apos;s <em className="serif" style={{ color: '#fff' }}>talk rugs</em> face to face.</h2>
              <p style={{ marginTop: 14 }}>Book a free video consultation with our design team. Pick a time that suits you, and you&apos;ll get a private video link by email right away. No app to download.</p>
              <div style={{ marginTop: 24 }}><Link href="/book" className="btn btn-light">Schedule a video call <span className="arrow">→</span></Link></div>
            </div>
            <ul>
              <li>30 minutes with a rug specialist</li>
              <li>See rugs on camera in real lighting</li>
              <li>Help with sizing and layout for your room</li>
              <li>Email reminders before the call starts</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section" id="contact" style={{ paddingTop: 20 }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 40, alignItems: 'start' }}>
          <div>
            <h2>Questions? <em>Send us a note</em></h2>
            <p className="sub">Tell us what you&apos;re looking for and we&apos;ll reply within one business day. Prefer to talk? Call <strong>(704) 555-0142</strong>.</p>
            <div className="badges" style={{ marginTop: 24, fontSize: 16, flexDirection: 'column', gap: 12 }}>
              <span><i className="dot" style={{ background: 'var(--red)' }} />Showroom: 123 Union St S, Concord, NC (demo address)</span>
              <span><i className="dot" style={{ background: 'var(--orange)' }} />Mon–Sat, 9am–6pm</span>
            </div>
          </div>
          <div className="card" style={{ padding: 28 }}><ContactForm /></div>
        </div>
      </section>
    </>
  )
}

function RoomScene({ rug }: { rug: (typeof RUGS)[number] }) {
  return (
    <svg viewBox="0 0 800 600" style={{ width: '100%', height: '100%' }} role="img" aria-label="Living room with a traditional rug">
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EEE7DC" /><stop offset="1" stopColor="#E2D8C8" /></linearGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B88A5E" /><stop offset="1" stopColor="#8F6440" /></linearGradient>
        <linearGradient id="light" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="800" height="360" fill="url(#wall)" />
      <rect x="40" y="40" width="190" height="240" rx="6" fill="#F7F3EC" stroke="#D9CDBA" strokeWidth="6" />
      <rect x="50" y="50" width="170" height="220" fill="url(#light)" />
      <rect y="360" width="800" height="240" fill="url(#floor)" />
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1={i * 100} y1="360" x2={i * 100 - 80} y2="600" stroke="#7E5636" strokeOpacity=".35" />)}
      <g transform="translate(400 470) scale(1 .42) rotate(0)">
        <g transform="translate(-330 -230) scale(1.65)"><RugArt rug={rug} /></g>
      </g>
      <rect x="250" y="210" width="420" height="120" rx="26" fill="#EDE7DE" />
      <rect x="230" y="250" width="460" height="110" rx="30" fill="#F4EFE8" />
      <rect x="270" y="190" width="120" height="80" rx="20" fill="#E6DED2" />
      <rect x="400" y="190" width="120" height="80" rx="20" fill="#E6DED2" />
      <rect x="530" y="190" width="120" height="80" rx="20" fill="#E6DED2" />
      <rect x="300" y="232" width="60" height="44" rx="10" fill="#B4532F" />
      <rect x="320" y="420" width="250" height="34" rx="6" fill="#6B4A2E" />
      <rect x="335" y="454" width="16" height="44" fill="#5A3D25" />
      <rect x="540" y="454" width="16" height="44" fill="#5A3D25" />
      <ellipse cx="420" cy="412" rx="34" ry="10" fill="#3D3A36" />
      <path d="M700 360 C690 300 720 250 740 230 C750 280 760 320 745 360 Z" fill="#6E8F62" />
      <rect x="712" y="340" width="40" height="50" rx="6" fill="#C9875A" />
    </svg>
  )
}
