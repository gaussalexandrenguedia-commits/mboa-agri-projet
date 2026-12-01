create table if not exists public.web_alerts (
  id bigint generated always as identity primary key,
  crop text not null check(char_length(crop) between 1 and 80),
  commune text not null check(char_length(commune) between 1 and 120),
  message text not null check(char_length(message) between 1 and 400),
  created_at timestamptz not null default now()
);
alter table public.web_alerts enable row level security;
revoke all on public.web_alerts from public, anon, authenticated;
grant select, insert on public.web_alerts to service_role;
