'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

const NAV = [
  { href: '/admin', label: 'Overview', ico: '◎' },
  { href: '/admin/visitors', label: 'Visitors', ico: '↗' },
  { href: '/admin/leads', label: 'Leads', ico: '☺' },
  { href: '/admin/appointments', label: 'Appointments', ico: '▣' },
  { href: '/admin/settings', label: 'Settings', ico: '⚙' },
  { href: '/admin/tools', label: 'Demo & testing', ico: '✦' },
]

export default function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const isOn = (h: string) => (h === '/admin' ? path === '/admin' : path.startsWith(h))
  const logout = async () => { await fetch('/api/admin/logout', { method: 'POST' }); router.push('/admin/login'); router.refresh() }
  return (
    <div className="admin">
      <aside className="side">
        <Link href="/admin" className="brand" style={{ padding: '4px 8px 18px' }}>
          <span className="brand-mark" style={{ width: 36, height: 36, fontSize: 20 }}>R</span>
          <span><span className="brand-name">Rug Gallery</span><span className="brand-sub" style={{ display: 'block' }}>Admin dashboard</span></span>
        </Link>
        {NAV.map((n) => <Link key={n.href} href={n.href} className={`nav-i ${isOn(n.href) ? 'on' : ''}`}><span className="ico">{n.ico}</span>{n.label}</Link>)}
        <a href="/" target="_blank" className="nav-i"><span className="ico">⌂</span>View website</a>
        <div className="foot">Signed in as<br /><strong style={{ color: '#fff' }}>{email}</strong><br /><button onClick={logout} className="btn btn-ghost btn-xs" style={{ color: '#C9C8D8', padding: '6px 0', marginTop: 6 }}>Log out</button></div>
      </aside>
      <nav className="mobile-nav">
        {NAV.map((n) => <Link key={n.href} href={n.href} className={isOn(n.href) ? 'on' : ''}>{n.label}</Link>)}
        <a onClick={logout} style={{ cursor: 'pointer' }}>Log out</a>
      </nav>
      <div className="main">{children}</div>
    </div>
  )
}
