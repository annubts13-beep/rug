// Video meeting provider layer. Every provider returns the same shape, so the rest
// of the app never knows which video service is in use. Add Zoom / Google Meet /
// Daily / Whereby / 8x8 JaaS by implementing `VideoProvider` and selecting it with
// the VIDEO_PROVIDER environment variable.
import 'server-only'
import { randomBytes } from 'node:crypto'
import { env } from '@/lib/config'

export type Meeting = { provider: string; roomId: string; url: string }

export interface VideoProvider {
  name: string
  createMeeting(input: { appointmentId: string; title: string; startAt: Date }): Promise<Meeting>
}

// Jitsi Meet: free and open source. A meeting exists as soon as someone opens the
// room URL, so a long random room name gives each booking its own private room.
// The same URL is shared with the customer and the admin.
const jitsi: VideoProvider = {
  name: 'jitsi',
  async createMeeting({ startAt }) {
    const base = env('JITSI_BASE_URL', 'https://meet.jit.si').replace(/\/$/, '')
    const d = startAt.toISOString().slice(0, 10).replace(/-/g, '')
    const roomId = `RugConsultation-${d}-${randomBytes(9).toString('hex')}`
    return { provider: 'jitsi', roomId, url: `${base}/${roomId}` }
  },
}

const providers: Record<string, VideoProvider> = { jitsi }

export function videoProvider(): VideoProvider {
  const name = env('VIDEO_PROVIDER', 'jitsi').toLowerCase()
  const p = providers[name]
  if (!p) throw new Error(`Unknown VIDEO_PROVIDER "${name}"`)
  return p
}
