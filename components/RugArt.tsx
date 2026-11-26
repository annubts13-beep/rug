import type { Rug } from '@/lib/catalog'

// Procedurally drawn rug artwork (no external images needed).
export default function RugArt({ rug, round = false }: { rug: Pick<Rug, 'id' | 'palette' | 'pattern'>; round?: boolean }) {
  const [base, accent, light, dark] = rug.palette
  const id = rug.id.replace(/[^a-z0-9]/gi, '')
  const W = 400, H = 280
  const fringe = Array.from({ length: 34 }, (_, i) => 12 + i * ((H - 24) / 33))
  const center = (() => {
    switch (rug.pattern) {
      case 'medallion':
        return (
          <g>
            <rect x="70" y="58" width="260" height="164" fill={base} />
            <path d={`M200 74 L300 140 L200 206 L100 140 Z`} fill={accent} />
            <path d={`M200 92 L272 140 L200 188 L128 140 Z`} fill={light} />
            <path d={`M200 110 L245 140 L200 170 L155 140 Z`} fill={dark} />
            <circle cx="200" cy="140" r="12" fill={accent} />
            {[[86, 72], [314, 72], [86, 208], [314, 208]].map(([x, y], i) => (
              <path key={i} d={`M${x} ${y} l18 0 l-18 18 z`} transform={`rotate(${i === 1 ? 90 : i === 2 ? 270 : i === 3 ? 180 : 0} ${x} ${y})`} fill={accent} />
            ))}
          </g>
        )
      case 'geometric':
        return (
          <g>
            <rect x="70" y="58" width="260" height="164" fill={base} />
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const cx = 103 + c * 65, cy = 85 + r * 55
                return (
                  <g key={`${r}-${c}`}>
                    <path d={`M${cx} ${cy - 22} L${cx + 26} ${cy} L${cx} ${cy + 22} L${cx - 26} ${cy} Z`} fill={(r + c) % 2 ? accent : light} />
                    <path d={`M${cx} ${cy - 10} L${cx + 12} ${cy} L${cx} ${cy + 10} L${cx - 12} ${cy} Z`} fill={dark} />
                  </g>
                )
              }),
            )}
          </g>
        )
      case 'stripe':
        return (
          <g>
            <rect x="70" y="58" width="260" height="164" fill={light} />
            {Array.from({ length: 9 }, (_, i) => (
              <rect key={i} x="70" y={66 + i * 18} width="260" height={i % 3 === 0 ? 8 : 4} fill={i % 2 ? base : dark} opacity={i % 3 === 0 ? 1 : 0.7} />
            ))}
            <rect x="70" y="128" width="260" height="22" fill={accent} opacity=".85" />
          </g>
        )
      case 'trellis':
        return (
          <g>
            <defs>
              <pattern id={`tr${id}`} width="40" height="40" patternUnits="userSpaceOnUse">
                <rect width="40" height="40" fill={base} />
                <path d="M20 2 C30 10 30 30 20 38 C10 30 10 10 20 2 Z" fill="none" stroke={accent} strokeWidth="3" />
                <circle cx="20" cy="20" r="3" fill={dark} />
              </pattern>
            </defs>
            <rect x="70" y="58" width="260" height="164" fill={`url(#tr${id})`} />
          </g>
        )
      default:
        return (
          <g>
            <rect x="70" y="58" width="260" height="164" fill={base} />
            <rect x="96" y="80" width="208" height="120" fill="none" stroke={light} strokeWidth="6" />
            <rect x="120" y="100" width="160" height="80" fill={accent} opacity=".55" />
            {Array.from({ length: 6 }, (_, i) => (
              <circle key={i} cx={140 + i * 24} cy="140" r="6" fill={light} />
            ))}
          </g>
        )
    }
  })()

  if (round) {
    return (
      <svg viewBox="0 0 300 300" role="img" aria-label="Round rug illustration">
        <circle cx="150" cy="150" r="140" fill={dark} />
        <circle cx="150" cy="150" r="124" fill={light} />
        <circle cx="150" cy="150" r="110" fill={base} />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M150 52 L162 90 L150 100 L138 90 Z" fill={accent} transform={`rotate(${i * 30} 150 150)`} />
        ))}
        <circle cx="150" cy="150" r="40" fill={light} />
        <circle cx="150" cy="150" r="20" fill={accent} />
      </svg>
    )
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Rug illustration">
      {fringe.map((y, i) => (
        <g key={i} stroke={light} strokeWidth="2" strokeLinecap="round" opacity=".9">
          <line x1="4" y1={y} x2="22" y2={y} />
          <line x1={W - 22} y1={y} x2={W - 4} y2={y} />
        </g>
      ))}
      <rect x="20" y="10" width={W - 40} height={H - 20} rx="4" fill={dark} />
      <rect x="32" y="22" width={W - 64} height={H - 44} fill={light} />
      <rect x="42" y="32" width={W - 84} height={H - 64} fill={accent} />
      <g fill={light} opacity=".85">
        {Array.from({ length: 15 }, (_, i) => (
          <rect key={`t${i}`} x={56 + i * 20} y="40" width="8" height="8" transform={`rotate(45 ${60 + i * 20} 44)`} />
        ))}
        {Array.from({ length: 15 }, (_, i) => (
          <rect key={`b${i}`} x={56 + i * 20} y={H - 48} width="8" height="8" transform={`rotate(45 ${60 + i * 20} ${H - 44})`} />
        ))}
      </g>
      <rect x="60" y="50" width={W - 120} height={H - 100} fill={dark} />
      {center}
      <rect x="20" y="10" width={W - 40} height={H - 20} rx="4" fill="none" stroke="rgba(0,0,0,.12)" />
    </svg>
  )
}
