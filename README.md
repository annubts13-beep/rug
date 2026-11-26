# Concord Rug Gallery: showroom demo with visitor tracking, leads, video consultations and reminders

A working demo for a family-owned rug showroom (Concord, NC). Customers can browse rugs by **room, size and color**, send an inquiry, and **book a free video consultation**. Every booking gets its own **Jitsi Meet** room. Confirmation emails go out **through Resend**, and **automatic reminders** follow 10 and 5 minutes before the call. The owner gets a **secure admin dashboard** with privacy-friendly visitor analytics, lead management, appointments, settings and testing tools.

Live demo: **https://rug-opal.vercel.app** (admin: https://rug-opal.vercel.app/admin)

---

## Features

| Area | What works |
|---|---|
| Website | Hero, room / size / color rug finder (from the reference design), filtered rug catalog, "how it works", contact form, booking CTA. Responsive. |
| Visitor tracking | First-party tracker. It records page views, sessions, traffic source (Google, other search, direct, social, referral, email, paid), device, browser, country (Vercel header) and returning visitors. It stores **no IP addresses and no cookies**, and it respects Do Not Track and Global Privacy Control. Anonymous visitors are never "identified". A visitor is linked to a lead only when they submit a form. |
| Leads | Created from the contact form and from bookings (duplicates are merged by email). Statuses: New, Contacted, Interested, Converted, Not interested. Notes, follow-up dates, consent flag, CSV export, manual entry. Follow-up emails are possible **only when the lead gave an email address and consented**. |
| Booking | 3-step flow: details (name, email, phone, room, size, color, requirements) → date & time (timezone picker, slots converted automatically) → confirm. Works on any device. |
| Double-booking guard | Server-side overlap check plus a partial unique index in Postgres (`one scheduled appointment per start time`). If two people book the same slot at once, the second one gets a "just booked" message and fresh slots. |
| Video | A unique Jitsi Meet room per booking (`https://meet.jit.si/RugConsultation-YYYYMMDD-<random>`), stored in the database and shared with both customer and admin. |
| Emails | Branded HTML + plain-text templates: customer confirmation, admin notification, 10- and 5-minute reminders (customer and admin), reschedule, cancellation, lead follow-up. Every send is logged in `email_log`. |
| Reminders | Stored as rows in `reminders`. **Supabase pg_cron** calls `/api/cron/reminders` every 30 seconds, so nothing depends on a browser being open. Each reminder is claimed atomically before sending, so duplicates are impossible. Cancelled appointments stop their reminders. Rescheduled appointments re-arm them for the new time. Stale reminders (meeting already started) are skipped. Failures retry up to 3 times. |
| Admin dashboard | Overview (visitors, leads, upcoming / completed / cancelled appointments, conversion rates), Visitors, Leads, Appointments (details, link, reminder status, email history, reschedule, cancel), Settings (profile, business info, days, slots, duration, timezone, notification switches), Demo & testing. |
| Demo tools | Generate sample visitors, create sample leads and bookings (@example.com, flagged *Demo*, never emailed), clear demo data, **create a real test booking N minutes from now** to watch the reminders arrive, run the scheduler now, send a test email, view the email log. A "Real only" toggle hides demo data from all reports. |

---

## Integrations and free-tier notes

| Service | Used for | Free tier (checked Nov 2026) | Limits that matter |
|---|---|---|---|
| **Vercel Hobby** | Hosting, serverless API routes | Free | Hobby is for **non-commercial use**. A live client business should move to Pro ($20/month). Vercel Cron on Hobby runs **once a day only**, which is why reminders use Supabase pg_cron instead. |
| **Supabase Free** | Postgres database, pg_cron + pg_net scheduler | Free: 500 MB database, 2 projects | Free projects **pause after 7 days without activity**. The reminder job runs every 30 seconds and touches the database, which keeps the project active. |
| **Resend Free** | Transactional email | 3,000 emails/month, **100/day** | Until you **verify a domain you own**, Resend only sends from `onboarding@resend.dev` and **only to the email address of the Resend account owner**. That's why `EMAIL_REDIRECT_TO` is on for the demo: customer emails are delivered to the admin inbox with a banner saying who they were meant for. |
| **Jitsi Meet (meet.jit.si)** | Video meetings | Free, no API key | Since 2023 the public server asks the **first person (host) to sign in** with Google, GitHub or Facebook to open a room. Guests then join without an account. For branded, no-login rooms with moderator control, use **8x8 JaaS** (free up to 25 monthly active users) or a self-hosted Jitsi server. Only `VIDEO_PROVIDER` and `JITSI_BASE_URL` need to change. |
| **GitHub** | Source code | Free | — |

Nothing in the demo needs a paid plan. Before going live you'd need: a **verified sending domain on Resend** (free, but you need a domain), and optionally **Vercel Pro** for commercial use.

---

## Environment variables

Set them in Vercel → Project → Settings → Environment Variables. See `.env.example`.

| Variable | Required | Description |
|---|---|---|
| `SUPABASE_URL` | yes | `https://<project-ref>.supabase.co` |
| `SUPABASE_SECRET_KEY` | yes | Supabase **secret** key (`sb_secret_…`) or legacy `service_role` key. **Server only.** |
| `RESEND_API_KEY` | yes | Resend API key. Without it, emails are logged to the console only. |
| `EMAIL_FROM` | yes | Sender, e.g. `Concord Rug Gallery <onboarding@resend.dev>`. Change it after you verify a domain. |
| `EMAIL_REDIRECT_TO` | demo | When set, every customer email is redirected to this address. **Remove it to email real customers.** |
| `ADMIN_EMAILS` | yes | Comma-separated emails allowed to register and log in as admin. |
| `AUTH_SECRET` | yes | Long random string that signs admin session cookies. |
| `CRON_SECRET` | yes | Shared secret the scheduler sends as `Authorization: Bearer …`. |
| `VIDEO_PROVIDER` | no | `jitsi` (default). |
| `JITSI_BASE_URL` | no | `https://meet.jit.si` (default), or your JaaS / self-hosted server. |
| `NEXT_PUBLIC_SITE_URL` | no | Public URL used in email links. Defaults to Vercel's production URL. |
| `OUTBOUND_WEBHOOK_URL` | no | Receives `lead.*` and `appointment.*` events as JSON (for a CRM, Zapier, Make, n8n…). |
| `OUTBOUND_WEBHOOK_SECRET` | no | When set, each webhook is signed: `X-Signature: hex(HMAC-SHA256(body))`. |

`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is stored for future use. The app reads and writes the database only from the server, and Row Level Security blocks the public key completely.

---

## Setup from scratch

1. **Database**: In Supabase → SQL Editor, run `supabase/schema.sql`. It's safe to run again.
2. **Scheduler**: Open `supabase/scheduler.sql`, replace `YOUR_SITE_URL` and `YOUR_CRON_SECRET`, then run it. Check it with `select status_code, created from net._http_response order by created desc limit 5;`, which should show 200s.
3. **Vercel**: Import the GitHub repo, add the environment variables, then deploy. Deployment Protection should cover *previews only*, so the production URL is public.
4. **Admin**: Open `/admin/login` → *Register as admin* with an email listed in `ADMIN_EMAILS`.

Local development: `cp .env.example .env.local`, fill it in, then run `npm install && npm run dev`.

---

## Testing checklist (production)

1. **Register and log in**: Open `/admin/login`, register with `annubts13@gmail.com`, log out, then log in again.
2. **Visitor tracking**: Open the website in a private window and click a few pages. In **Admin → Visitors**, those page views appear within seconds (source *Direct*, your device type). Open the site with `?utm_source=facebook` to see *Social media*. Or click **Demo & testing → Generate 40 sample visitors**.
3. **Lead capture**: Submit the contact form on the home page. It appears in **Leads** with status *New*. Change the status, add notes and a follow-up date. Use **Export CSV**. If you ticked consent, send a follow-up email.
4. **Booking**: Go to `/book`, fill in your details, pick a date and time (try changing the timezone), and confirm. You'll see the meeting link on the success page.
5. **Emails**: You receive both the **customer confirmation** (with a *Demo mode* banner when the customer email isn't yours) and the **admin notification**.
6. **Video link**: Open the link from both emails. Both open the **same** Jitsi room. Join first as host (sign in if Jitsi asks), then join from a phone or another browser as the customer.
7. **Double booking**: Try to book the same slot again. It's shown as unavailable, and a forced request returns *"that time was just booked"*.
8. **Reminders**: In **Demo & testing**, choose *Start in 12 minutes* → **Create test booking**. About 2 minutes later the 10-minute reminders arrive (customer and admin), then about 5 minutes after that, the 5-minute reminders. The appointment drawer shows each reminder's status as *Sent*.
9. **No duplicates**: Click **Run reminder check now** several times. The email log shows each reminder exactly once.
10. **Reschedule**: Open an appointment → **Reschedule** → pick a new slot. Both parties get a "new time" email, and the reminders move to the new time.
11. **Cancel**: Open an appointment → **Cancel**. Cancellation emails go out and the reminders show *Cancelled*. Customers can also cancel from the link in their email (`/booking/<token>`).
12. **Persistence**: Refresh the page. All data comes from Postgres.
13. **Mobile**: Open the site and `/admin` on a phone. The admin menu becomes a top tab bar.

Health check: `GET /api/health` shows which environment variables are set, whether the database is reachable and when the last reminder was sent. It never shows any secrets.

---

## Architecture

```
app/
  (site)/            public website: home, /rugs, /book, /booking/[token]
  admin/             login + dashboard (server-side session check in (panel)/layout.tsx)
  api/               route handlers (public + /api/admin/* + /api/cron/reminders)
components/          UI (RugFinder, BookingFlow, ContactForm, Tracker, RugArt, admin/ui)
lib/
  catalog.ts         rooms, sizes, colors and demo rug inventory
  config.ts          default settings + env helpers
  time.ts            timezone math (Intl, no dependencies)
  http.ts            API helpers, validation, rate limiting, admin guard
  services/
    db.ts            database client: the ONLY place that knows about Supabase
    analytics.ts     visitor tracking + reporting
    leads.ts         lead capture / update / export
    appointments.ts  availability, booking, reschedule, cancel
    video.ts         video provider interface (Jitsi implementation)
    email/           provider interface (Resend), sender + log, HTML templates
    reminders.ts     reminder scheduling + processing
    webhooks.ts      outbound events for CRMs
    settings.ts      admin-editable settings (stored as JSON)
    auth.ts          admin auth (bcrypt + signed httpOnly JWT cookie)
    demo.ts          sample data + test helpers
supabase/
  schema.sql         tables, indexes, RLS
  scheduler.sql      pg_cron job
```

### Replacing a provider

* **Email** (SendGrid, Postmark, SES, SMTP…): implement `EmailProvider` in `lib/services/email/provider.ts`, then return it from `emailProvider()`.
* **Video** (Zoom, Google Meet, Daily, Whereby, 8x8 JaaS…): implement `VideoProvider` in `lib/services/video.ts`, register it in `providers`, then set `VIDEO_PROVIDER`.
* **Database** (Neon, RDS, any Postgres): the schema is plain Postgres. Replace `db.ts` and the queries in the service files. The rest of the app only calls service functions.
* **Scheduler**: any service that can call a URL every minute works (Upstash QStash, GitHub Actions, cron-job.org, Vercel Cron on Pro). Call `GET /api/cron/reminders` with `Authorization: Bearer $CRON_SECRET`.
* **CRM**: set `OUTBOUND_WEBHOOK_URL`, or pull data from the admin API (for example `GET /api/admin/leads/export?format=json`). Other websites can post leads to `POST /api/leads`.

### API reference

| Method & path | Auth | Purpose |
|---|---|---|
| `POST /api/track` | public | `{type:"pageview"|"event", visitorId, sessionId, path, referrer?, utm_*?, name?, props?}` |
| `POST /api/leads` | public | `{name, email?, phone?, message?, consent?, room?, size?, color?}` → creates or merges a lead |
| `GET /api/availability` | public | Slots for the booking window (UTC ISO times) |
| `POST /api/appointments` | public | `{name, email, phone, room, size, color, requirements?, start, timezone, consent?}` |
| `POST /api/booking/:token` | token | `{action:"cancel"}` customer self-cancel |
| `GET /api/cron/reminders` | `Bearer CRON_SECRET` | Processes due reminders, marks past meetings completed |
| `GET /api/health` | public | Configuration and database health |
| `/api/admin/*` | admin cookie | overview, analytics, leads (+ export, email), appointments (reschedule/cancel), settings, demo tools |

Webhook payload: `{ "event": "appointment.created", "sentAt": "…", "data": { …record } }`. Events: `lead.created`, `lead.updated`, `appointment.created`, `appointment.rescheduled`, `appointment.cancelled`.

---

## Security notes

* Secrets live only in Vercel environment variables. `.env*` files are git-ignored.
* All database access is server-side with the secret key. RLS is enabled on every table with no public policies.
* Admin registration is limited to `ADMIN_EMAILS`. Passwords are hashed with bcrypt. Sessions use a signed httpOnly, SameSite=Lax cookie.
* Public endpoints validate input, use a honeypot field and are rate limited per instance. For production, also enable the Vercel Firewall.
* CSV export escapes formula characters to prevent spreadsheet injection.

### Automatic migrations on deploy

`npm run build` first runs `scripts/migrate.mjs`. When `SUPABASE_ACCESS_TOKEN` (a Supabase personal access token) is set on Vercel, it applies `supabase/schema.sql` and creates the pg_cron reminder job through the Supabase Management API on each production deploy. Both are idempotent. After the first successful deploy you can delete the token, and later deploys will skip the step.
