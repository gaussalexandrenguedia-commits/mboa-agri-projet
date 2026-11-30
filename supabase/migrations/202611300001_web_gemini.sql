-- Web-only settings. The existing Android backend does not read this table.
create table if not exists public.web_gemini_settings (
  singleton boolean primary key default true check (singleton),
  api_key text not null,
  model text not null,
  updated_at timestamptz not null default now()
);
alter table public.web_gemini_settings enable row level security;
revoke all on public.web_gemini_settings from public, anon, authenticated;
grant select, insert, update on public.web_gemini_settings to service_role;
