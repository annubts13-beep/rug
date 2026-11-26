import Link from 'next/link'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <div className="brand" style={{ marginBottom: 14 }}>
            <span className="brand-mark">R</span>
            <span className="brand-name">Concord Rug Gallery</span>
          </div>
          <p className="muted" style={{ maxWidth: 380 }}>Thousands of rugs in stock. Free in-home trial near Charlotte, 30-day returns, and friendly help from a family that has been doing this for decades.</p>
        </div>
        <div>
          <strong>Visit</strong>
          <p className="muted">123 Union St S, Concord, NC 28025<br />(demo address)<br />Mon–Sat · 9am–6pm</p>
        </div>
        <div>
          <strong>Get help</strong>
          <p className="muted">
            <Link href="/book">Book a video consultation</Link><br />
            <Link href="/#contact">Send us a message</Link><br />
            (704) 555-0142
          </p>
        </div>
      </div>
      <div className="container small muted" style={{ marginTop: 26, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <span>© {new Date().getFullYear()} Concord Rug Gallery. Demo website.</span>
        <span>We use privacy-friendly analytics: no ad trackers, no IP storage. <Link href="/admin">Staff login</Link></span>
      </div>
    </footer>
  )
}
