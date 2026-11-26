'use client'
import { useState } from 'react'
import Link from 'next/link'

export default function LoginForm() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('annubts13@gmail.com')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setBusy(true)
    const r = await fetch(`/api/admin/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, name }) }).catch(() => null)
    const d = await r?.json().catch(() => ({}))
    setBusy(false)
    if (!r || !r.ok) {
      setErr(d?.error || 'Something went wrong')
      if (r?.status === 409) setMode('login')
      return
    }
    window.location.href = '/admin'
  }
  return (
    <div className="auth-wrap">
      <div className="card auth-card fade-up">
        <Link href="/" className="brand" style={{ marginBottom: 24 }}><span className="brand-mark">R</span><span><span className="brand-name">Concord Rug Gallery</span><span className="brand-sub" style={{ display: 'block' }}>Admin dashboard</span></span></Link>
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>{mode === 'login' ? 'Welcome back' : 'Create admin account'}</h1>
        <p className="muted small" style={{ marginBottom: 22 }}>{mode === 'login' ? 'Log in to see visitors, leads and appointments.' : 'Only approved admin emails can register. For this demo, that is annubts13@gmail.com.'}</p>
        <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
          {mode === 'register' && <div className="field"><label>Your name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Showroom owner" /></div>}
          <div className="field"><label>Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" /></div>
          <div className="field"><label>Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === 'register' ? 8 : 1} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'register' ? 'At least 8 characters' : ''} /></div>
          {err && <div className="alert alert-error">{err}</div>}
          <button className="btn btn-primary" disabled={busy}>{busy ? <span className="spinner" /> : null}{mode === 'login' ? 'Log in' : 'Create account'}</button>
        </form>
        <p className="small muted" style={{ marginTop: 18, textAlign: 'center' }}>
          {mode === 'login' ? <>First time here? <a href="#" onClick={(e) => { e.preventDefault(); setMode('register'); setErr('') }}>Register as admin</a></> : <>Already registered? <a href="#" onClick={(e) => { e.preventDefault(); setMode('login'); setErr('') }}>Log in</a></>}
        </p>
      </div>
    </div>
  )
}
