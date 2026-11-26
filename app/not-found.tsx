import Link from 'next/link'
export default function NotFound() {
  return (
    <div className="container" style={{ padding: '120px 0', textAlign: 'center' }}>
      <h1 style={{ fontSize: 42 }}>Page not found</h1>
      <p className="muted" style={{ margin: '12px 0 24px' }}>The page or booking you&apos;re looking for doesn&apos;t exist.</p>
      <Link className="btn btn-primary" href="/">Back to the showroom</Link>
    </div>
  )
}
