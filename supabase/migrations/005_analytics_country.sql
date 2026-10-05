-- Visitor country (ISO 3166-1 alpha-2) from the Vercel x-vercel-ip-country header.
-- No IP address is stored.
alter table public.analytics_events
  add column if not exists country text
  check (country is null or country ~ '^[A-Z]{2}$');

comment on column public.analytics_events.country is 'ISO 3166-1 alpha-2 country of the visitor, from the Vercel x-vercel-ip-country header. No IP is stored.';
