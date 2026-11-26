'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ROOMS, SIZES, COLORS } from '@/lib/catalog'
import { trackEvent } from './Tracker'

export function OptionPickers({ room, size, color, setRoom, setSize, setColor, showNotSure = false }: {
  room: string; size: string; color: string; setRoom: (v: string) => void; setSize: (v: string) => void; setColor: (v: string) => void; showNotSure?: boolean
}) {
  return (
    <div className="finder-grid">
      <div className="finder-col">
        <h3><span className="step-badge" style={{ background: 'var(--red)' }}>1</span>Which room?</h3>
        <div className="chips">
          {ROOMS.map((r) => (
            <button type="button" key={r.id} className="chip" aria-pressed={room === r.id} onClick={() => setRoom(room === r.id ? '' : r.id)}>
              {r.id === 'dining' && !showNotSure ? 'Dining' : r.label}
            </button>
          ))}
        </div>
      </div>
      <div className="finder-col">
        <h3><span className="step-badge" style={{ background: 'var(--orange)' }}>2</span>What size?</h3>
        <div className="chips">
          {SIZES.filter((s) => showNotSure || s.id !== 'not-sure').map((s) => (
            <button type="button" key={s.id} className="chip" aria-pressed={size === s.id} onClick={() => setSize(size === s.id ? '' : s.id)}>{s.label}</button>
          ))}
        </div>
      </div>
      <div className="finder-col">
        <h3><span className="step-badge" style={{ background: 'var(--green)' }}>3</span>Favorite color?</h3>
        <div className="swatches">
          {COLORS.map((c) => (
            <button type="button" key={c.id} className="swatch" title={c.label} aria-label={c.label} aria-pressed={color === c.id} style={{ background: c.hex }} onClick={() => setColor(color === c.id ? '' : c.id)} />
          ))}
        </div>
        {color && <div className="small muted" style={{ marginTop: 12 }}>Selected: <strong style={{ color: 'var(--ink)' }}>{COLORS.find((c) => c.id === color)?.label}</strong></div>}
      </div>
    </div>
  )
}

export default function RugFinder() {
  const router = useRouter()
  const [room, setRoom] = useState('')
  const [size, setSize] = useState('')
  const [color, setColor] = useState('')
  const go = () => {
    const q = new URLSearchParams()
    if (room) q.set('room', room)
    if (size) q.set('size', size)
    if (color) q.set('color', color)
    trackEvent('rug_finder_search', { room, size, color })
    router.push(`/rugs${q.toString() ? `?${q}` : ''}`)
  }
  return (
    <div className="card finder fade-up" id="finder">
      <OptionPickers room={room} size={size} color={color} setRoom={setRoom} setSize={setSize} setColor={setColor} />
      <div className="finder-foot">
        <span className="muted">Pick any or all three</span>
        <button className="btn btn-primary" onClick={go}>Show my rugs <span className="arrow">→</span></button>
      </div>
    </div>
  )
}
