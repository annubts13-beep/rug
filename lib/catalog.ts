// Rug-related options taken from the showroom reference (room / size / color pickers).
// Shared by the browser and the server so validation always matches the UI.

export const ROOMS = [
  { id: 'living-room', label: 'Living room' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'dining', label: 'Dining room' },
  { id: 'hallway', label: 'Hallway' },
  { id: 'entryway', label: 'Entryway' },
  { id: 'outdoor', label: 'Outdoor' },
] as const

export const SIZES = [
  { id: 'small', label: "Small 2'–4'" },
  { id: '3x5', label: "3' x 5'" },
  { id: '5x8', label: "5' x 8'" },
  { id: '8x10', label: "8' x 10'" },
  { id: '9x12', label: "9' x 12'" },
  { id: '10x14', label: "10' x 14'+" },
  { id: 'runner', label: 'Runner' },
  { id: 'round', label: 'Round' },
  { id: 'not-sure', label: 'Not sure yet' },
] as const

export const COLORS = [
  { id: 'navy', label: 'Navy', hex: '#2F5487' },
  { id: 'gray', label: 'Gray', hex: '#8E9399' },
  { id: 'ivory', label: 'Ivory', hex: '#E9E1D1' },
  { id: 'brown', label: 'Brown', hex: '#7A5230' },
  { id: 'red', label: 'Red', hex: '#C41E2E' },
  { id: 'orange', label: 'Orange', hex: '#EE9230' },
  { id: 'sage', label: 'Sage', hex: '#6E9468' },
  { id: 'charcoal', label: 'Charcoal', hex: '#2B2A29' },
  { id: 'multi', label: 'Multi', hex: 'conic-gradient(#e33,#f90,#ee3,#3c3,#39f,#93f,#e33)' },
] as const

export const roomLabel = (id?: string | null) => ROOMS.find((r) => r.id === id)?.label ?? id ?? '—'
export const sizeLabel = (id?: string | null) => SIZES.find((r) => r.id === id)?.label ?? id ?? '—'
export const colorLabel = (id?: string | null) => COLORS.find((r) => r.id === id)?.label ?? id ?? '—'

export const isRoom = (v: unknown) => typeof v === 'string' && ROOMS.some((r) => r.id === v)
export const isSize = (v: unknown) => typeof v === 'string' && SIZES.some((r) => r.id === v)
export const isColor = (v: unknown) => typeof v === 'string' && COLORS.some((r) => r.id === v)

// Demo inventory used by the "Show my rugs" finder. Artwork is generated as SVG.
export type Rug = {
  id: string
  name: string
  style: string
  colors: string[]
  sizes: string[]
  rooms: string[]
  price: number
  palette: [string, string, string, string]
  pattern: 'medallion' | 'geometric' | 'stripe' | 'border' | 'trellis'
}

export const RUGS: Rug[] = [
  { id: 'heriz-navy', name: 'Heriz Heritage', style: 'Traditional Persian', colors: ['navy', 'red', 'multi'], sizes: ['5x8', '8x10', '9x12', '10x14'], rooms: ['living-room', 'dining'], price: 1290, palette: ['#2F4E7A', '#B5452F', '#E9DCC3', '#1E2E48'], pattern: 'medallion' },
  { id: 'kazak-rust', name: 'Kazak Ember', style: 'Tribal hand-knotted', colors: ['red', 'orange', 'brown'], sizes: ['3x5', '5x8', '8x10'], rooms: ['living-room', 'entryway', 'bedroom'], price: 890, palette: ['#A63A24', '#E39B3E', '#F1E4CC', '#3D2618'], pattern: 'geometric' },
  { id: 'oushak-ivory', name: 'Oushak Soft', style: 'Turkish Oushak', colors: ['ivory', 'sage', 'multi'], sizes: ['8x10', '9x12', '10x14'], rooms: ['living-room', 'bedroom', 'dining'], price: 1690, palette: ['#E8DDC8', '#9DB08F', '#C98E6A', '#7D8A70'], pattern: 'trellis' },
  { id: 'loom-charcoal', name: 'Loom Line', style: 'Modern flatweave', colors: ['charcoal', 'gray'], sizes: ['5x8', '8x10', 'runner'], rooms: ['hallway', 'living-room', 'outdoor'], price: 420, palette: ['#2E2D2B', '#8F9397', '#D9D6CF', '#5C5B58'], pattern: 'stripe' },
  { id: 'mahal-sage', name: 'Mahal Garden', style: 'Vintage wash', colors: ['sage', 'ivory'], sizes: ['5x8', '8x10', '9x12'], rooms: ['bedroom', 'living-room'], price: 1150, palette: ['#76946E', '#E6DCC6', '#B9A07A', '#4F6649'], pattern: 'border' },
  { id: 'runner-navy', name: 'Harbor Runner', style: 'Hand-tufted runner', colors: ['navy', 'ivory'], sizes: ['runner'], rooms: ['hallway', 'entryway'], price: 360, palette: ['#2A4A73', '#E9E1D1', '#A9B7C9', '#16263D'], pattern: 'geometric' },
  { id: 'round-orange', name: 'Sunburst Round', style: 'Round wool', colors: ['orange', 'brown', 'multi'], sizes: ['round', 'small'], rooms: ['entryway', 'bedroom', 'outdoor'], price: 310, palette: ['#E98C2E', '#7A5230', '#F3E6CF', '#B3561E'], pattern: 'medallion' },
  { id: 'jute-brown', name: 'Coastal Jute', style: 'Natural fiber', colors: ['brown', 'ivory'], sizes: ['small', '3x5', '5x8', '8x10', '9x12'], rooms: ['outdoor', 'entryway', 'dining'], price: 280, palette: ['#A5814F', '#E7D8B8', '#6F5432', '#C9AC7A'], pattern: 'stripe' },
  { id: 'tabriz-red', name: 'Tabriz Royal', style: 'Fine Persian', colors: ['red', 'navy', 'ivory'], sizes: ['8x10', '9x12', '10x14'], rooms: ['dining', 'living-room'], price: 2450, palette: ['#9E1F2C', '#22385C', '#EADFC9', '#C88B3A'], pattern: 'medallion' },
  { id: 'shag-gray', name: 'Cloud Shag', style: 'Plush shag', colors: ['gray', 'ivory'], sizes: ['5x8', '8x10', 'round'], rooms: ['bedroom', 'living-room'], price: 540, palette: ['#A3A7AB', '#E4E1DA', '#7D8186', '#C8C9C7'], pattern: 'trellis' },
  { id: 'kilim-multi', name: 'Anatolian Kilim', style: 'Vintage kilim', colors: ['multi', 'red', 'orange', 'sage'], sizes: ['small', '3x5', 'runner'], rooms: ['hallway', 'entryway', 'bedroom'], price: 470, palette: ['#C23A2B', '#E8A33B', '#5E8A6B', '#2F3E5E'], pattern: 'geometric' },
  { id: 'patio-sage', name: 'Patio Weave', style: 'Indoor / outdoor', colors: ['sage', 'charcoal', 'ivory'], sizes: ['5x8', '8x10', '9x12', 'round'], rooms: ['outdoor', 'dining'], price: 330, palette: ['#6E9468', '#2B2A29', '#E4DCCB', '#A5BA9C'], pattern: 'border' },
]
