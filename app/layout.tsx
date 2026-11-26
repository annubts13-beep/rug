import type { Metadata, Viewport } from 'next'
import './globals.css'
import Tracker from '@/components/Tracker'

export const metadata: Metadata = {
  title: 'Concord Rug Gallery · Find the perfect rug for every room',
  description: 'Family owned rug showroom in Concord, NC. Pick a room, a size and a color. Free in-home trial near Charlotte and free video consultations.',
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#F3EFE9' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Tracker />
        {children}
      </body>
    </html>
  )
}
