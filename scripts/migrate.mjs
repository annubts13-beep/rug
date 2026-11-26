// Database migration step that runs before `next build` on Vercel.
// Applies supabase/schema.sql and (re)creates the pg_cron reminder job through the
// Supabase Management API. Both are idempotent, so running on every deploy is safe.
// Skipped silently when SUPABASE_ACCESS_TOKEN is not set (e.g. after you delete it).
import { readFileSync } from 'node:fs'

const token = process.env.SUPABASE_ACCESS_TOKEN
const url = process.env.SUPABASE_URL || ''
const ref = process.env.SUPABASE_PROJECT_REF || (url.match(/https:\/\/([a-z0-9]+)\.supabase\.co/) || [])[1]
const site = (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/$/, '')
const cron = process.env.CRON_SECRET

if (!token || !ref) {
  console.log('[migrate] SUPABASE_ACCESS_TOKEN not set, skipping database migration')
  process.exit(0)
}

async function run(label, query) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  const text = await res.text()
  if (!res.ok) {
    console.error(`[migrate] ${label} FAILED (${res.status}): ${text.slice(0, 500)}`)
    process.exit(1)
  }
  console.log(`[migrate] ${label} OK ${text.slice(0, 300)}`)
}

await run('schema', readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8'))

if (site && cron && process.env.VERCEL_ENV === 'production') {
  const sql = readFileSync(new URL('../supabase/scheduler.sql', import.meta.url), 'utf8').replaceAll('YOUR_SITE_URL', site).replaceAll('YOUR_CRON_SECRET', cron)
  await run('scheduler', sql)
  await run('verify', "select jobname, schedule, active from cron.job where jobname like 'rug-%'")
} else {
  console.log('[migrate] scheduler skipped (not production or CRON_SECRET/site URL missing)')
}
