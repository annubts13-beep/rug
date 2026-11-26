import BookingFlow from '@/components/BookingFlow'

export const metadata = { title: 'Book a video consultation · Concord Rug Gallery' }

export default async function BookPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams
  return (
    <div className="container">
      <div style={{ paddingTop: 40 }}>
        <div className="eyebrow"><span className="dot" style={{ background: 'var(--orange)' }} /> Free · 30 minutes · Online</div>
        <h1 style={{ fontSize: 'clamp(32px,4.4vw,50px)', fontWeight: 700 }}>Book a video consultation</h1>
        <p className="muted" style={{ fontSize: 18, marginTop: 10, maxWidth: 640 }}>Meet a rug specialist face to face, from home. We&apos;ll help with sizing, colors and styles, and set up a free in-home trial if you&apos;re near Charlotte.</p>
      </div>
      <BookingFlow initial={{ room: sp.room, size: sp.size, color: sp.color, rug: sp.rug }} />
    </div>
  )
}
