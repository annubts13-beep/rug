-- =====================================================================
-- Background reminder scheduler (Supabase pg_cron + pg_net, free tier)
-- Calls the Vercel endpoint every 30 seconds. The endpoint sends any due
-- 10-minute / 5-minute reminders. Works with no browser open.
--
-- Replace the two placeholders, then run in Supabase -> SQL Editor.
--   YOUR_SITE_URL   e.g. https://rug-xyz.vercel.app
--   YOUR_CRON_SECRET  the CRON_SECRET value set on Vercel
-- =====================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Remove an older copy of the job if it exists (safe to re-run)
select cron.unschedule(jobid) from cron.job where jobname in ('rug-reminders', 'rug-cron-cleanup');

select cron.schedule(
  'rug-reminders',
  '30 seconds',
  $$
  select net.http_get(
    url := 'YOUR_SITE_URL/api/cron/reminders',
    headers := jsonb_build_object('Authorization', 'Bearer YOUR_CRON_SECRET'),
    timeout_milliseconds := 30000
  );
  $$
);

-- Keep the cron history table small (daily at 03:15 UTC)
select cron.schedule(
  'rug-cron-cleanup',
  '15 3 * * *',
  $$ delete from cron.job_run_details where end_time < now() - interval '2 days'; $$
);

-- Check it is running (after a minute you should see rows with status 200):
--   select jobname, schedule, active from cron.job;
--   select status_code, created, content from net._http_response order by created desc limit 5;
