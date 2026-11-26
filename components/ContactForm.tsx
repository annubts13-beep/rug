'use client'
import { useState } from 'react'
import { getVisitorId } from './Tracker'

export default function ContactForm({ defaults = {} }: { defaults?: { room?: string; size?: string; color?: string } }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [error, setError] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const f = new FormData(e.currentTarget)
    setState('sending')
    const res = await fetch('/api/leads', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: f.get('name'), email: f.get('email'), phone: f.get('phone'), message: f.get('message'), consent: f.get('consent') === 'on',
        website: f.get('website'), visitorId: getVisitorId(), path: location.pathname, ...defaults,
      }),
    }).catch(() => null)
    const data = await res?.json().catch(() => ({}))
    if (!res || !res.ok) {
      setState('idle')
      setError(data?.error || 'Could not send your message. Please try again.')
      return
    }
    setState('done')
  }
  if (state === 'done')
    return (
      <div className="alert alert-ok" role="status">
        <strong>Thank you! We got your message.</strong> A member of our family will get back to you within one business day. Want to talk sooner? <a href="/book">Book a video consultation</a>.
      </div>
    )
  return (
    <form onSubmit={submit} className="form-grid" noValidate>
      <div className="field"><label htmlFor="c-name">Full name *</label><input id="c-name" name="name" className="input" required autoComplete="name" /></div>
      <div className="field"><label htmlFor="c-phone">Phone</label><input id="c-phone" name="phone" className="input" type="tel" autoComplete="tel" /></div>
      <div className="field full"><label htmlFor="c-email">Email</label><input id="c-email" name="email" className="input" type="email" autoComplete="email" /></div>
      <div className="field full"><label htmlFor="c-msg">How can we help?</label><textarea id="c-msg" name="message" className="textarea" placeholder="Tell us about your room, size, colors you love, or questions about the in-home trial." /></div>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <label className="check full"><input type="checkbox" name="consent" /> Yes, email me rug ideas, new arrivals and follow-ups. You can unsubscribe anytime.</label>
      {error && <div className="alert alert-error full" role="alert">{error}</div>}
      <div className="full"><button className="btn btn-primary" disabled={state === 'sending'}>{state === 'sending' ? <span className="spinner" /> : null} Send message</button></div>
    </form>
  )
}
