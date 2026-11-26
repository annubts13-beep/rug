// Branded HTML email templates (table layout + inline styles for email clients).
import type { Settings } from '@/lib/config'
import { roomLabel, sizeLabel, colorLabel } from '@/lib/catalog'
import { formatDate, formatTime, tzLabel } from '@/lib/time'

const C = { bg: '#F4F0EA', card: '#FFFFFF', ink: '#24221F', muted: '#6B655D', line: '#E7E0D5', indigo: '#2E2F8F', red: '#C41E2E', orange: '#EE9230', green: '#8CC63F', blue: '#3BA6E0' }

export type Appt = {
  id: string; name: string; email: string; phone: string | null; room: string | null; rug_size: string | null; color: string | null
  requirements: string | null; start_at: string; end_at: string; customer_timezone: string; meeting_url: string; manage_token: string; status: string
}

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function demoBanner(intended: string) {
  return `<tr><td style="background:#FFF4E0;border:1px solid #F3D19A;color:#7A4B00;padding:10px 16px;border-radius:10px;font-size:13px;margin-bottom:12px">
  <strong>Demo mode:</strong> this email was meant for <strong>${esc(intended)}</strong>. It was redirected to the admin inbox so no real customer is emailed.</td></tr><tr><td style="height:12px"></td></tr>`
}

function layout(s: Settings, opts: { preheader: string; title: string; body: string; footerNote?: string }) {
  const b = s.business
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(opts.title)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};font-family:'Jost','Helvetica Neue',Arial,sans-serif;color:${C.ink}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(opts.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<!--DEMO-->
<tr><td style="padding:4px 4px 18px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="width:38px;height:38px;background:${C.indigo};border-radius:10px;text-align:center;color:#fff;font-weight:700;font-size:18px">R</td>
    <td style="padding-left:12px"><div style="font-size:18px;font-weight:700;letter-spacing:.2px">${esc(b.name)}</div>
    <div style="font-size:12px;color:${C.muted}">${esc(b.tagline)}</div></td>
  </tr></table>
</td></tr>
<tr><td style="background:${C.card};border:1px solid ${C.line};border-radius:18px;padding:32px 30px">
  <div style="height:4px;width:64px;border-radius:4px;background:linear-gradient(90deg,${C.red},${C.orange},${C.green},${C.blue});margin-bottom:20px"></div>
  ${opts.body}
</td></tr>
<tr><td style="padding:20px 8px;color:${C.muted};font-size:12px;line-height:1.6;text-align:center">
  ${esc(b.name)} · ${esc(b.address)}<br>${esc(b.phone)} · <a href="mailto:${esc(b.email)}" style="color:${C.muted}">${esc(b.email)}</a>
  ${opts.footerNote ? `<br><br>${opts.footerNote}` : ''}
</td></tr>
</table></td></tr></table></body></html>`
}

const h1 = (t: string) => `<h1 style="margin:0 0 10px;font-size:26px;line-height:1.25;font-weight:700;color:${C.ink}">${t}</h1>`
const p = (t: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${C.ink}">${t}</p>`
const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px"><tr><td style="background:${C.indigo};border-radius:999px">
  <a href="${esc(href)}" style="display:inline-block;padding:15px 30px;color:#fff;font-weight:600;font-size:16px;text-decoration:none">${esc(label)} &rarr;</a></td></tr></table>`

function rows(items: [string, string][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.line};border-radius:14px;margin:6px 0 22px;background:#FBF9F6">
  ${items.map(([k, v], i) => `<tr><td style="padding:11px 16px;font-size:13px;color:${C.muted};width:38%;${i ? `border-top:1px solid ${C.line};` : ''}">${esc(k)}</td>
  <td style="padding:11px 16px;font-size:14px;font-weight:600;${i ? `border-top:1px solid ${C.line};` : ''}">${v}</td></tr>`).join('')}
  </table>`
}

const linkBox = (url: string) =>
  `<div style="font-size:12px;color:${C.muted};margin:-10px 0 20px;word-break:break-all">Or copy this link: <a href="${esc(url)}" style="color:${C.indigo}">${esc(url)}</a></div>`

function joinInstructions(isAdmin: boolean) {
  return `<div style="background:#F1F1FA;border-radius:14px;padding:16px 18px;margin:0 0 20px">
  <div style="font-weight:700;font-size:14px;margin-bottom:8px">How to join</div>
  <ol style="margin:0;padding-left:18px;font-size:14px;line-height:1.7;color:${C.ink}">
    <li>A few minutes before the start, click <strong>Join video call</strong>. It opens Jitsi Meet in your browser, with nothing to install. On a phone you can use the free Jitsi Meet app.</li>
    <li>Allow access to your camera and microphone when your browser asks.</li>
    <li>Type your name and click <strong>Join meeting</strong>.</li>
    ${isAdmin
      ? '<li>As the host, join first. Jitsi may ask you to <strong>sign in with Google, GitHub or Facebook</strong> to start the room, and the customer then joins straight in.</li>'
      : '<li>If you see “waiting for the host”, please stay on the page. Our design consultant will open the room and you’ll be connected automatically.</li>'}
    <li>Have your room measurements and a few photos handy. You can share your screen or point your camera at the space.</li>
  </ol></div>`
}

const whenRows = (a: Appt, tz: string) => [
  ['Date', esc(formatDate(a.start_at, tz))],
  ['Time', esc(formatTime(a.start_at, tz))],
  ['Timezone', esc(tzLabel(tz))],
] as [string, string][]

const prefRows = (a: Appt) => [
  ['Room', esc(roomLabel(a.room))],
  ['Rug size', esc(sizeLabel(a.rug_size))],
  ['Color', esc(colorLabel(a.color))],
] as [string, string][]

export function bookingCustomerEmail(s: Settings, a: Appt, manageUrl: string) {
  const tz = a.customer_timezone
  const first = a.name.split(' ')[0]
  const subject = `Confirmed: your rug design video consultation on ${formatDate(a.start_at, tz)}`
  const body = `${h1('Your video consultation is booked')}
  ${p(`Hi ${esc(first)}, thank you for booking a free video consultation with <strong>${esc(s.business.name)}</strong>. One of our rug specialists will walk you through options for your space.`)}
  ${rows([['Name', esc(a.name)], ...whenRows(a, tz), ['Duration', `${s.durationMinutes} minutes`], ...prefRows(a)])}
  ${button(a.meeting_url, 'Join video call')}
  ${linkBox(a.meeting_url)}
  ${joinInstructions(false)}
  ${p(`Need to change plans? <a href="${esc(manageUrl)}" style="color:${C.indigo};font-weight:600">View or cancel your booking</a>, or call us at ${esc(s.business.phone)}.`)}
  ${p(`We'll also email you a reminder 10 minutes and 5 minutes before the call.`)}`
  const text = `Your video consultation is booked\n\nHi ${first},\n\nDate: ${formatDate(a.start_at, tz)}\nTime: ${formatTime(a.start_at, tz)}\nTimezone: ${tz}\nRoom: ${roomLabel(a.room)} | Size: ${sizeLabel(a.rug_size)} | Color: ${colorLabel(a.color)}\n\nJoin the video call: ${a.meeting_url}\n\nHow to join: open the link a few minutes early, allow camera and microphone, enter your name and click Join. If you see "waiting for the host", stay on the page.\n\nManage your booking: ${manageUrl}\n\n${s.business.name} · ${s.business.phone} · ${s.business.address}`
  return { subject, html: layout(s, { preheader: `${formatDate(a.start_at, tz)} at ${formatTime(a.start_at, tz)}: your meeting link is inside.`, title: subject, body }), text }
}

export function bookingAdminEmail(s: Settings, a: Appt, adminUrl: string) {
  const tz = s.timezone
  const subject = `New appointment: ${a.name} · ${formatDate(a.start_at, tz)} ${formatTime(a.start_at, tz)}`
  const body = `${h1('New video consultation booked')}
  ${p('A customer just booked a video consultation on the website.')}
  ${rows([
    ['Customer', esc(a.name)],
    ['Email', `<a href="mailto:${esc(a.email)}" style="color:${C.indigo}">${esc(a.email)}</a>`],
    ['Phone', a.phone ? `<a href="tel:${esc(a.phone)}" style="color:${C.indigo}">${esc(a.phone)}</a>` : '—'],
    ...prefRows(a),
    ['Date', esc(formatDate(a.start_at, tz))],
    ['Time', `${esc(formatTime(a.start_at, tz))}${a.customer_timezone !== tz ? `<br><span style="font-weight:400;color:${C.muted};font-size:12px">Customer's time: ${esc(formatTime(a.start_at, a.customer_timezone))}</span>` : ''}`],
    ['Requirements', a.requirements ? esc(a.requirements).replace(/\n/g, '<br>') : '—'],
  ])}
  ${button(a.meeting_url, 'Join video call')}
  ${linkBox(a.meeting_url)}
  ${joinInstructions(true)}
  ${p(`<a href="${esc(adminUrl)}" style="color:${C.indigo};font-weight:600">Open this appointment in the dashboard</a> to reschedule or cancel it.`)}`
  const text = `New video consultation booked\n\nCustomer: ${a.name}\nEmail: ${a.email}\nPhone: ${a.phone || '-'}\nRoom: ${roomLabel(a.room)}\nRug size: ${sizeLabel(a.rug_size)}\nColor: ${colorLabel(a.color)}\nDate: ${formatDate(a.start_at, tz)}\nTime: ${formatTime(a.start_at, tz)}\nRequirements: ${a.requirements || '-'}\n\nMeeting link: ${a.meeting_url}\nDashboard: ${adminUrl}`
  return { subject, html: layout(s, { preheader: `${a.name} · ${roomLabel(a.room)} · ${formatTime(a.start_at, tz)}`, title: subject, body }), text }
}

export function reminderEmail(s: Settings, a: Appt, minutes: number, forAdmin: boolean, links: { manageUrl: string; adminUrl: string }) {
  const tz = forAdmin ? s.timezone : a.customer_timezone
  const subject = forAdmin
    ? `Starting in ${minutes} min: video call with ${a.name}`
    : `Starting in ${minutes} minutes: your rug consultation`
  const body = `${h1(`Your meeting starts in ${minutes} minutes`)}
  ${p(forAdmin
    ? `Your video consultation with <strong>${esc(a.name)}</strong> is about to start. Join now so the customer isn't kept waiting.`
    : `Hi ${esc(a.name.split(' ')[0])}, your video consultation with <strong>${esc(s.business.name)}</strong> is about to start. Click the button below to join.`)}
  ${button(a.meeting_url, 'Join meeting now')}
  ${linkBox(a.meeting_url)}
  ${rows([
    ...whenRows(a, tz),
    ...(forAdmin
      ? ([['Customer', esc(a.name)], ['Email', esc(a.email)], ['Phone', esc(a.phone || '—')], ...prefRows(a)] as [string, string][])
      : ([['With', esc(s.business.name)], ...prefRows(a)] as [string, string][])),
  ])}
  ${forAdmin ? p(`<a href="${esc(links.adminUrl)}" style="color:${C.indigo}">Open in dashboard</a>`) : p(`Can't make it? <a href="${esc(links.manageUrl)}" style="color:${C.indigo}">Manage your booking</a> or call ${esc(s.business.phone)}.`)}`
  const text = `Your meeting starts in ${minutes} minutes.\n\n${formatDate(a.start_at, tz)} at ${formatTime(a.start_at, tz)}\n${forAdmin ? `Customer: ${a.name} (${a.email}, ${a.phone || '-'})\n` : ''}\nJoin meeting: ${a.meeting_url}`
  return { subject, html: layout(s, { preheader: `Join now: ${a.meeting_url}`, title: subject, body }), text }
}

export function cancelEmail(s: Settings, a: Appt, forAdmin: boolean, bookUrl: string) {
  const tz = forAdmin ? s.timezone : a.customer_timezone
  const subject = forAdmin ? `Cancelled: ${a.name} · ${formatDate(a.start_at, tz)}` : 'Your rug consultation has been cancelled'
  const body = `${h1('Appointment cancelled')}
  ${p(forAdmin ? `The appointment with <strong>${esc(a.name)}</strong> was cancelled. Its reminders were stopped.` : `Hi ${esc(a.name.split(' ')[0])}, your video consultation has been cancelled. You won't receive any reminders for it.`)}
  ${rows(whenRows(a, tz))}
  ${forAdmin ? '' : button(bookUrl, 'Book a new time')}`
  const text = `Appointment cancelled: ${formatDate(a.start_at, tz)} ${formatTime(a.start_at, tz)}.${forAdmin ? '' : `\nBook a new time: ${bookUrl}`}`
  return { subject, html: layout(s, { preheader: 'Appointment cancelled', title: subject, body }), text }
}

export function rescheduleEmail(s: Settings, a: Appt, oldStart: string, forAdmin: boolean, links: { manageUrl: string; adminUrl: string }) {
  const tz = forAdmin ? s.timezone : a.customer_timezone
  const subject = forAdmin ? `Rescheduled: ${a.name} → ${formatDate(a.start_at, tz)} ${formatTime(a.start_at, tz)}` : `New time for your rug consultation: ${formatDate(a.start_at, tz)}`
  const body = `${h1('Your appointment has a new time')}
  ${p(forAdmin ? `The appointment with <strong>${esc(a.name)}</strong> has been moved.` : `Hi ${esc(a.name.split(' ')[0])}, your video consultation has been moved to a new time. Your meeting link stays the same.`)}
  ${rows([['Previous time', `<span style="text-decoration:line-through;color:${C.muted}">${esc(formatDate(oldStart, tz))}, ${esc(formatTime(oldStart, tz))}</span>`], ...whenRows(a, tz)])}
  ${button(a.meeting_url, 'Join video call')}
  ${linkBox(a.meeting_url)}
  ${p(forAdmin ? `<a href="${esc(links.adminUrl)}" style="color:${C.indigo}">Open in dashboard</a>` : `Reminders will arrive 10 and 5 minutes before the new time. <a href="${esc(links.manageUrl)}" style="color:${C.indigo}">Manage booking</a>`)}`
  const text = `New time: ${formatDate(a.start_at, tz)} ${formatTime(a.start_at, tz)} (was ${formatDate(oldStart, tz)} ${formatTime(oldStart, tz)}).\nMeeting link: ${a.meeting_url}`
  return { subject, html: layout(s, { preheader: 'Your appointment has a new time', title: subject, body }), text }
}

export function followUpEmail(s: Settings, name: string, subject: string, message: string) {
  const body = `${p(`Hi ${esc(name.split(' ')[0])},`)}
  ${message.split(/\n{2,}/).map((para) => p(esc(para).replace(/\n/g, '<br>'))).join('')}
  ${p(`Warm regards,<br><strong>${esc(s.adminName)}</strong><br>${esc(s.business.name)}`)}`
  const text = `Hi ${name.split(' ')[0]},\n\n${message}\n\nWarm regards,\n${s.adminName}\n${s.business.name}`
  return {
    subject,
    html: layout(s, { preheader: message.slice(0, 90), title: subject, body, footerNote: 'You are receiving this because you asked us to keep in touch. Reply "unsubscribe" and we will stop emailing you.' }),
    text: `${text}\n\nYou are receiving this because you asked us to keep in touch. Reply "unsubscribe" to stop.`,
  }
}
