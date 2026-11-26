'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function SiteHeader() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <header className={`site-header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container inner">
        <Link href="/" className="brand" aria-label="Concord Rug Gallery home">
          <span className="brand-mark">R</span>
          <span>
            <span className="brand-name">Concord Rug Gallery</span>
            <span className="brand-sub" style={{ display: 'block' }}>Family owned in Concord, NC</span>
          </span>
        </Link>
        <nav className="nav">
          <Link className="link" href="/#finder">Find a rug</Link>
          <Link className="link" href="/rugs">Shop rugs</Link>
          <Link className="link" href="/#how">In-home trial</Link>
          <Link className="link" href="/#contact">Contact</Link>
          <Link className="btn btn-primary btn-sm" href="/book">Book a video call</Link>
        </nav>
      </div>
    </header>
  )
}
